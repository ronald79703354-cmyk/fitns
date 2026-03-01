import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
} from "react-native-reanimated";
import { Colors } from "@/constants/colors";
import { searchFoods, searchFoodByBarcode } from "@/lib/services/food-repository";
import { FoodItem } from "@/lib/models";
import { useDailyLog } from "@/contexts/DailyLogContext";
import * as Haptics from "expo-haptics";

const DEBOUNCE_MS = 600;

function AnimatedFoodItem({ item, isFav, onFav }: { item: FoodItem; isFav: boolean; onFav: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.97, { duration: 80 }), withTiming(1, { duration: 80 }));
    router.push({ pathname: "/food-details", params: { foodData: JSON.stringify(item) } });
  };

  return (
    <Animated.View entering={FadeIn.duration(250)} style={animStyle}>
      <Pressable style={styles.resultItem} onPress={handlePress}>
        <View style={[styles.resultIcon, { backgroundColor: item.source === "local" ? Colors.primarySoft : "#EEF2FF" }]}>
          <Ionicons
            name={item.source === "local" ? "leaf" : "globe-outline"}
            size={20}
            color={item.source === "local" ? Colors.primary : Colors.accent}
          />
        </View>
        <View style={styles.resultInfo}>
          <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
          <View style={styles.resultMeta}>
            <View style={[styles.sourcePill, { backgroundColor: item.source === "local" ? Colors.primarySoft : "#EEF2FF" }]}>
              <Text style={[styles.sourceText, { color: item.source === "local" ? Colors.primary : Colors.accent }]}>
                {item.source === "local" ? "محلي" : "OpenFoodFacts"}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.resultRight}>
          <Text style={styles.resultCal}>{Math.round(item.caloriesPer100g)}</Text>
          <Text style={styles.resultCalUnit}>سعرة</Text>
          <Text style={styles.per100}>/ 100غ</Text>
        </View>
        <Pressable
          onPress={async (e) => {
            e.stopPropagation?.();
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onFav();
          }}
          style={styles.favBtn}
        >
          <Ionicons name={isFav ? "heart" : "heart-outline"} size={20} color={isFav ? Colors.error : Colors.textMuted} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<"search" | "favorites" | "recent">("search");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { favorites, recentFoods, isFavorite, toggleFavorite } = useDailyLog();

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setSearched(false); return; }
    setLoading(true);
    setSearched(true);
    try {
      const res = await searchFoods(q);
      setResults(res);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length >= 2) {
      debounceRef.current = setTimeout(() => doSearch(text), DEBOUNCE_MS);
    } else {
      setResults([]);
      setSearched(false);
    }
  }, [doSearch]);

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const handleBarcodeSearch = useCallback(async (barcode: string) => {
    if (!barcode.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const item = await searchFoodByBarcode(barcode.trim());
      setResults(item ? [item] : []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
    setQuery("");
  }, []);

  const displayList: FoodItem[] =
    activeTab === "favorites" ? favorites :
    activeTab === "recent" ? recentFoods :
    results;

  const renderItem = useCallback(({ item }: { item: FoodItem }) => (
    <AnimatedFoodItem
      item={item}
      isFav={isFavorite(item.id)}
      onFav={() => toggleFavorite(item)}
    />
  ), [isFavorite, toggleFavorite]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>اكتشف الأطعمة</Text>
        <Text style={styles.headerSub}>ابحث بالاسم أو الباركود</Text>
      </View>

      {/* Search Box */}
      <View style={styles.searchBox}>
        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Ionicons name="search" size={20} color={Colors.textMuted} />
        )}
        <TextInput
          style={styles.searchInput}
          placeholder="ابحث عن أي طعام..."
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={handleQueryChange}
          onSubmitEditing={() => doSearch(query)}
          returnKeyType="search"
          textAlign="right"
        />
        {query.length > 0 && (
          <Pressable onPress={() => { setQuery(""); setResults([]); setSearched(false); }}>
            <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
          </Pressable>
        )}
        <View style={styles.searchDivider} />
        <Pressable onPress={() => handleBarcodeSearch(query)} style={styles.barcodeIconBtn}>
          <Ionicons name="barcode-outline" size={22} color={Colors.accent} />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {([
          { key: "search", label: "البحث", icon: "search-outline" },
          { key: "favorites", label: `المفضلة (${favorites.length})`, icon: "heart-outline" },
          { key: "recent", label: "الأخيرة", icon: "time-outline" },
        ] as const).map((tab) => (
          <Pressable
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons
              name={tab.icon}
              size={14}
              color={activeTab === tab.key ? "#fff" : Colors.textSecondary}
            />
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Results */}
      {activeTab === "search" && !loading && !searched && (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="nutrition-outline" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>ابحث عن أي طعام</Text>
          <Text style={styles.emptyText}>
            65+ طعام محلي عربي + ملايين المنتجات عبر OpenFoodFacts
          </Text>
          <View style={styles.tipRow}>
            <Ionicons name="wifi-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.tipText}>البيانات المحلية تعمل بدون إنترنت</Text>
          </View>
        </View>
      )}

      {activeTab === "search" && !loading && searched && results.length === 0 && (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>لا توجد نتائج</Text>
          <Text style={styles.emptyText}>جرب كلمات بحث مختلفة أو تحقق من الاتصال</Text>
        </View>
      )}

      {(activeTab !== "search" && displayList.length === 0) && (
        <View style={styles.emptyContainer}>
          <Ionicons
            name={activeTab === "favorites" ? "heart-outline" : "time-outline"}
            size={48}
            color={Colors.textMuted}
          />
          <Text style={styles.emptyTitle}>
            {activeTab === "favorites" ? "لا توجد مفضلات بعد" : "لا يوجد سجل أخير"}
          </Text>
          <Text style={styles.emptyText}>
            {activeTab === "favorites"
              ? "اضغط على القلب لإضافة طعام للمفضلة"
              : "ابدأ بإضافة أطعمة لتظهر هنا"}
          </Text>
        </View>
      )}

      {displayList.length > 0 && (
        <FlatList
          data={displayList}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          keyboardDismissMode="on-drag"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4 },
  headerTitle: { fontFamily: "Cairo_700Bold", fontSize: 26, color: Colors.textPrimary, textAlign: "right" },
  headerSub: { fontFamily: "Cairo_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "right" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginHorizontal: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  searchDivider: { width: 1, height: 24, backgroundColor: Colors.border },
  barcodeIconBtn: { paddingLeft: 4 },
  tabRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontFamily: "Cairo_600SemiBold", fontSize: 12, color: Colors.textSecondary },
  tabTextActive: { color: "#fff" },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: "Cairo_700Bold", fontSize: 18, color: Colors.textPrimary, textAlign: "center" },
  emptyText: { fontFamily: "Cairo_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
  tipText: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textMuted },
  listContent: { paddingHorizontal: 16, paddingBottom: 120 },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  resultInfo: { flex: 1 },
  resultName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  resultMeta: { flexDirection: "row", justifyContent: "flex-end", marginTop: 4 },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sourceText: { fontFamily: "Cairo_400Regular", fontSize: 11 },
  resultRight: { alignItems: "center" },
  resultCal: { fontFamily: "Cairo_700Bold", fontSize: 18, color: Colors.primary },
  resultCalUnit: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted },
  per100: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted },
  favBtn: { padding: 4 },
});
