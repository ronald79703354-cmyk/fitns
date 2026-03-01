import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { Colors } from "@/constants/colors";
import { useDailyLog } from "@/contexts/DailyLogContext";
import { MealType, MEAL_LABELS, DailyEntry } from "@/lib/models";
import * as Haptics from "expo-haptics";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const MEAL_ICONS: Record<MealType, keyof typeof Ionicons.glyphMap> = {
  breakfast: "sunny-outline",
  lunch: "partly-sunny-outline",
  dinner: "moon-outline",
  snack: "cafe-outline",
};
const MEAL_COLORS: Record<MealType, string> = {
  breakfast: "#F59E0B",
  lunch: "#10B981",
  dinner: "#6366F1",
  snack: "#EC4899",
};

function EntryRow({ entry, onDelete }: { entry: DailyEntry; onDelete: () => void }) {
  const opacity = useSharedValue(1);

  const handleDelete = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("حذف العنصر", `هل تريد حذف "${entry.food.name}"؟`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          opacity.value = withTiming(0, { duration: 250 });
          setTimeout(onDelete, 250);
        },
      },
    ]);
  };

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      layout={Platform.OS !== "web" ? Layout.springify() : undefined}
      style={animStyle}
    >
      <View style={styles.entryRow}>
        <Pressable style={styles.deleteBtnCircle} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={15} color={Colors.error} />
        </Pressable>
        <View style={styles.entryInfo}>
          <Text style={styles.entryName} numberOfLines={1}>{entry.food.name}</Text>
          <View style={styles.entryMeta}>
            <View style={styles.entryMacro}>
              <Text style={[styles.entryMacroVal, { color: Colors.protein }]}>{Math.round(entry.protein)}</Text>
              <Text style={styles.entryMacroLabel}>بروتين</Text>
            </View>
            <View style={styles.entryMacro}>
              <Text style={[styles.entryMacroVal, { color: Colors.carbs }]}>{Math.round(entry.carbs)}</Text>
              <Text style={styles.entryMacroLabel}>كارب</Text>
            </View>
            <View style={styles.entryMacro}>
              <Text style={[styles.entryMacroVal, { color: Colors.fat }]}>{Math.round(entry.fat)}</Text>
              <Text style={styles.entryMacroLabel}>دهون</Text>
            </View>
            <View style={styles.gramsTag}>
              <Text style={styles.gramsTagText}>{entry.grams}غ</Text>
            </View>
          </View>
        </View>
        <View style={styles.entryCalBox}>
          <Text style={styles.entryCal}>{entry.calories}</Text>
          <Text style={styles.entryCalUnit}>سعرة</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function MealSection({ mealType, entries, onDelete }: {
  mealType: MealType;
  entries: DailyEntry[];
  onDelete: (id: string) => void;
}) {
  const color = MEAL_COLORS[mealType];
  const mealCal = entries.reduce((s, e) => s + e.calories, 0);

  return (
    <View style={styles.mealSection}>
      <View style={[styles.mealHeader, { borderLeftColor: color }]}>
        <Pressable
          style={[styles.addMealBtn, { backgroundColor: color + "18", borderColor: color + "40" }]}
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/(tabs)/search");
          }}
        >
          <Ionicons name="add" size={18} color={color} />
        </Pressable>
        <View style={styles.mealHeaderCenter}>
          <View style={styles.mealTitleRow}>
            <Ionicons name={MEAL_ICONS[mealType]} size={16} color={color} />
            <Text style={[styles.mealTitle, { color }]}>{MEAL_LABELS[mealType]}</Text>
          </View>
          {mealCal > 0 && (
            <Text style={[styles.mealCalTotal, { color }]}>{mealCal} سعرة حرارية</Text>
          )}
        </View>
      </View>

      {entries.length === 0 ? (
        <Pressable
          style={styles.emptyMeal}
          onPress={() => router.push("/(tabs)/search")}
        >
          <Ionicons name="add-circle-outline" size={18} color={Colors.textMuted} />
          <Text style={styles.emptyMealText}>اضغط لإضافة طعام</Text>
        </Pressable>
      ) : (
        <View style={styles.entriesList}>
          {entries.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              onDelete={() => onDelete(entry.id)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const { getDayEntries, getDayTotals, removeEntry } = useDailyLog();
  const today = todayStr();
  const entries = getDayEntries(today);
  const totals = getDayTotals(today);

  const mealEntries = useMemo(() => {
    return MEAL_TYPES.reduce((acc, mt) => {
      acc[mt] = entries.filter((e) => e.mealType === mt);
      return acc;
    }, {} as Record<MealType, DailyEntry[]>);
  }, [entries]);

  const handleDelete = useCallback(
    async (id: string) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      removeEntry(id);
    },
    [removeEntry]
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 100),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>سجل اليوم</Text>

      {/* Daily Totals Banner */}
      <Animated.View entering={FadeIn.duration(400)} style={styles.totalBanner}>
        <View style={styles.totalItem}>
          <Text style={styles.totalNum}>{totals.calories}</Text>
          <Text style={styles.totalLabel}>سعرة</Text>
        </View>
        <View style={styles.totalSep} />
        <View style={styles.totalItem}>
          <Text style={[styles.totalNum, { color: "#93C5FD" }]}>{Math.round(totals.protein)}</Text>
          <Text style={styles.totalLabel}>بروتين غ</Text>
        </View>
        <View style={styles.totalSep} />
        <View style={styles.totalItem}>
          <Text style={[styles.totalNum, { color: "#FCD34D" }]}>{Math.round(totals.carbs)}</Text>
          <Text style={styles.totalLabel}>كارب غ</Text>
        </View>
        <View style={styles.totalSep} />
        <View style={styles.totalItem}>
          <Text style={[styles.totalNum, { color: "#FCA5A5" }]}>{Math.round(totals.fat)}</Text>
          <Text style={styles.totalLabel}>دهون غ</Text>
        </View>
      </Animated.View>

      {/* Meal Sections */}
      {MEAL_TYPES.map((mt) => (
        <MealSection
          key={mt}
          mealType={mt}
          entries={mealEntries[mt]}
          onDelete={handleDelete}
        />
      ))}

      <Pressable
        style={styles.addFoodBtn}
        onPress={async () => {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push("/(tabs)/search");
        }}
      >
        <Ionicons name="add-circle" size={20} color="#fff" />
        <Text style={styles.addFoodBtnText}>أضف طعاماً جديداً</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 14 },
  pageTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 26,
    color: Colors.textPrimary,
    textAlign: "right",
    marginBottom: 4,
  },
  totalBanner: {
    flexDirection: "row",
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  totalItem: { flex: 1, alignItems: "center" },
  totalNum: { fontFamily: "Cairo_700Bold", fontSize: 19, color: "#fff" },
  totalLabel: { fontFamily: "Cairo_400Regular", fontSize: 10, color: "rgba(255,255,255,0.7)", marginTop: 2 },
  totalSep: { width: 1, backgroundColor: "rgba(255,255,255,0.2)", marginVertical: 4 },
  mealSection: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  mealHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderLeftWidth: 0,
  },
  mealHeaderCenter: { flex: 1, alignItems: "flex-end" },
  mealTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  mealTitle: { fontFamily: "Cairo_700Bold", fontSize: 15 },
  mealCalTotal: { fontFamily: "Cairo_600SemiBold", fontSize: 13, marginTop: 2 },
  addMealBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyMeal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border + "60",
  },
  emptyMealText: { fontFamily: "Cairo_400Regular", fontSize: 14, color: Colors.textMuted },
  entriesList: { borderTopWidth: 1, borderTopColor: Colors.border + "60" },
  entryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border + "40",
  },
  deleteBtnCircle: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.error + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  entryInfo: { flex: 1, alignItems: "flex-end" },
  entryName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  entryMeta: { flexDirection: "row", gap: 8, marginTop: 4, alignItems: "center" },
  entryMacro: { alignItems: "center" },
  entryMacroVal: { fontFamily: "Cairo_700Bold", fontSize: 13 },
  entryMacroLabel: { fontFamily: "Cairo_400Regular", fontSize: 9, color: Colors.textMuted },
  gramsTag: {
    backgroundColor: Colors.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  gramsTagText: { fontFamily: "Cairo_600SemiBold", fontSize: 11, color: Colors.textSecondary },
  entryCalBox: { alignItems: "center" },
  entryCal: { fontFamily: "Cairo_700Bold", fontSize: 18, color: Colors.primary },
  entryCalUnit: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted },
  addFoodBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 18,
    paddingVertical: 15,
    marginTop: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addFoodBtnText: { fontFamily: "Cairo_700Bold", fontSize: 15, color: "#fff" },
});
