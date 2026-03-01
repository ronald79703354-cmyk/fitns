import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router, useNavigation } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Colors } from "@/constants/colors";
import { FoodItem, MealType, MEAL_LABELS, calculateNutrition } from "@/lib/models";
import { useDailyLog } from "@/contexts/DailyLogContext";
import * as Haptics from "expo-haptics";
import { useLayoutEffect } from "react";

const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
const MEAL_ICONS: Record<MealType, keyof typeof Ionicons.glyphMap> = {
  breakfast: "sunny",
  lunch: "partly-sunny",
  dinner: "moon",
  snack: "cafe",
};
const MEAL_COLORS: Record<MealType, string> = {
  breakfast: "#F59E0B",
  lunch: "#10B981",
  dinner: "#6366F1",
  snack: "#EC4899",
};

function MacroCell({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.macroCell, { borderTopColor: color }]}>
      <Text style={[styles.macroCellValue, { color }]}>{value % 1 === 0 ? value : value.toFixed(1)}</Text>
      <Text style={styles.macroCellLabel}>{label}</Text>
      <Text style={styles.macroCellUnit}>غ</Text>
    </View>
  );
}

export default function FoodDetailsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const { addEntry, isFavorite, toggleFavorite } = useDailyLog();

  const food: FoodItem | null = params.foodData
    ? JSON.parse(params.foodData as string)
    : null;

  const [grams, setGrams] = useState("100");
  const [selectedMeal, setSelectedMeal] = useState<MealType>("lunch");
  const [adding, setAdding] = useState(false);

  const gramsNum = parseFloat(grams) || 0;
  const nutrition = food
    ? calculateNutrition(food, gramsNum)
    : { calories: 0, protein: 0, carbs: 0, fat: 0 };

  const isFav = food ? isFavorite(food.id) : false;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        food ? (
          <Pressable
            onPress={async () => {
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleFavorite(food);
            }}
            style={{ marginLeft: 16 }}
          >
            <Ionicons name={isFav ? "heart" : "heart-outline"} size={24} color={isFav ? Colors.error : Colors.primary} />
          </Pressable>
        ) : null,
    });
  }, [isFav, food]);

  const handleAdd = useCallback(async () => {
    if (!food || gramsNum <= 0) {
      Alert.alert("تنبيه", "أدخل كمية صحيحة");
      return;
    }
    setAdding(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addEntry(food, selectedMeal, gramsNum);
    setAdding(false);
    Alert.alert(
      "تمت الإضافة",
      `تم إضافة ${food.name} (${gramsNum}غ) إلى ${MEAL_LABELS[selectedMeal]}`,
      [{ text: "حسناً", onPress: () => router.back() }]
    );
  }, [food, gramsNum, selectedMeal, addEntry]);

  const adjustGrams = (delta: number) => {
    const current = parseFloat(grams) || 100;
    setGrams(String(Math.max(1, current + delta)));
  };

  if (!food) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
        <Text style={styles.errorText}>لم يتم تحميل بيانات الطعام</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 32) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Food Header */}
      <Animated.View entering={FadeIn.duration(300)} style={styles.foodHeader}>
        <View style={[styles.foodIconBg, { backgroundColor: food.source === "local" ? Colors.primarySoft : "#EEF2FF" }]}>
          <Ionicons
            name={food.source === "local" ? "leaf" : "globe-outline"}
            size={36}
            color={food.source === "local" ? Colors.primary : Colors.accent}
          />
        </View>
        <Text style={styles.foodName}>{food.name}</Text>
        <View style={styles.sourceBadge}>
          <Ionicons
            name={food.source === "local" ? "phone-portrait-outline" : "cloud-outline"}
            size={12}
            color={food.source === "local" ? Colors.primary : Colors.accent}
          />
          <Text style={[styles.sourceText, { color: food.source === "local" ? Colors.primary : Colors.accent }]}>
            {food.source === "local" ? "قاعدة بيانات محلية" : "OpenFoodFacts"}
          </Text>
        </View>
      </Animated.View>

      {/* Per 100g Values */}
      <Animated.View entering={FadeIn.delay(100).duration(300)} style={styles.per100Card}>
        <Text style={styles.cardTitle}>القيم الغذائية لكل 100 غرام</Text>
        <View style={styles.per100Row}>
          <View style={[styles.calorieBox]}>
            <Text style={styles.calVal}>{Math.round(food.caloriesPer100g)}</Text>
            <Text style={styles.calLabel}>سعرة حرارية</Text>
          </View>
          <MacroCell label="بروتين" value={food.proteinPer100g} color={Colors.protein} />
          <MacroCell label="كربوهيدرات" value={food.carbsPer100g} color={Colors.carbs} />
          <MacroCell label="دهون" value={food.fatPer100g} color={Colors.fat} />
        </View>
      </Animated.View>

      {/* Portion Selector */}
      <Animated.View entering={FadeIn.delay(150).duration(300)} style={styles.portionCard}>
        <Text style={styles.cardTitle}>الكمية (غرام)</Text>
        <View style={styles.gramsRow}>
          <Pressable style={styles.adjBtn} onPress={() => adjustGrams(-25)}>
            <Ionicons name="remove" size={22} color={Colors.primary} />
          </Pressable>
          <Pressable style={styles.adjBtn} onPress={() => adjustGrams(-5)}>
            <Text style={styles.adjBtnText}>-5</Text>
          </Pressable>
          <View style={styles.gramsDisplay}>
            <TextInput
              style={styles.gramsInput}
              value={grams}
              onChangeText={setGrams}
              keyboardType="decimal-pad"
              textAlign="center"
            />
            <Text style={styles.gramsUnit}>غ</Text>
          </View>
          <Pressable style={styles.adjBtn} onPress={() => adjustGrams(5)}>
            <Text style={styles.adjBtnText}>+5</Text>
          </Pressable>
          <Pressable style={styles.adjBtn} onPress={() => adjustGrams(25)}>
            <Ionicons name="add" size={22} color={Colors.primary} />
          </Pressable>
        </View>

        <View style={styles.quickRow}>
          {[50, 100, 150, 200, 250, 300].map((g) => (
            <Pressable
              key={g}
              style={[styles.quickChip, grams === String(g) && styles.quickChipActive]}
              onPress={() => setGrams(String(g))}
            >
              <Text style={[styles.quickChipText, grams === String(g) && styles.quickChipTextActive]}>
                {g}غ
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      {/* Calculated Nutrition */}
      {gramsNum > 0 && (
        <Animated.View entering={ZoomIn.duration(300)} style={styles.calcCard}>
          <Text style={styles.cardTitle}>النتيجة لـ {gramsNum}غ</Text>
          <View style={styles.calcRow}>
            <View style={[styles.calcBig, { backgroundColor: Colors.primarySoft }]}>
              <Text style={[styles.calcBigVal, { color: Colors.primary }]}>{nutrition.calories}</Text>
              <Text style={styles.calcBigLabel}>سعرة حرارية</Text>
            </View>
            <View style={styles.calcSmallCol}>
              {[
                { label: "بروتين", val: nutrition.protein, color: Colors.protein },
                { label: "كربوهيدرات", val: nutrition.carbs, color: Colors.carbs },
                { label: "دهون", val: nutrition.fat, color: Colors.fat },
              ].map((m) => (
                <View key={m.label} style={styles.calcSmall}>
                  <Text style={[styles.calcSmallVal, { color: m.color }]}>{m.val}غ</Text>
                  <Text style={styles.calcSmallLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      )}

      {/* Meal Picker */}
      <Animated.View entering={FadeIn.delay(200).duration(300)} style={styles.mealCard}>
        <Text style={styles.cardTitle}>اختر الوجبة</Text>
        <View style={styles.mealGrid}>
          {MEAL_TYPES.map((mt) => {
            const active = selectedMeal === mt;
            const color = MEAL_COLORS[mt];
            return (
              <Pressable
                key={mt}
                style={[styles.mealBtn, active && { backgroundColor: color, borderColor: color }]}
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedMeal(mt);
                }}
              >
                <Ionicons name={MEAL_ICONS[mt]} size={18} color={active ? "#fff" : color} />
                <Text style={[styles.mealBtnText, active && { color: "#fff" }]}>
                  {MEAL_LABELS[mt]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {/* Add Button */}
      <Pressable
        style={[styles.addBtn, { backgroundColor: MEAL_COLORS[selectedMeal] }, (adding || gramsNum <= 0) && styles.addBtnDisabled]}
        onPress={handleAdd}
        disabled={adding || gramsNum <= 0}
      >
        <Ionicons name="add-circle" size={22} color="#fff" />
        <Text style={styles.addBtnText}>
          {adding ? "جاري الإضافة..." : `إضافة إلى ${MEAL_LABELS[selectedMeal]}`}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 14 },
  errorContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorText: { fontFamily: "Cairo_600SemiBold", fontSize: 16, color: Colors.error },
  foodHeader: { alignItems: "center", gap: 10, paddingVertical: 8 },
  foodIconBg: {
    width: 80, height: 80, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
  },
  foodName: { fontFamily: "Cairo_700Bold", fontSize: 22, color: Colors.textPrimary, textAlign: "center" },
  sourceBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: Colors.background,
    borderWidth: 1, borderColor: Colors.border,
  },
  sourceText: { fontFamily: "Cairo_600SemiBold", fontSize: 12 },
  per100Card: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 16, gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardTitle: { fontFamily: "Cairo_700Bold", fontSize: 16, color: Colors.textPrimary, textAlign: "right" },
  per100Row: { flexDirection: "row", gap: 8 },
  calorieBox: {
    flex: 1.2, backgroundColor: Colors.primarySoft, borderRadius: 14, padding: 12, alignItems: "center", justifyContent: "center",
  },
  calVal: { fontFamily: "Cairo_700Bold", fontSize: 24, color: Colors.primary },
  calLabel: { fontFamily: "Cairo_400Regular", fontSize: 11, color: Colors.primary, textAlign: "center" },
  macroCell: {
    flex: 1, backgroundColor: Colors.background, borderRadius: 12, padding: 10, alignItems: "center", borderTopWidth: 3,
  },
  macroCellValue: { fontFamily: "Cairo_700Bold", fontSize: 16 },
  macroCellLabel: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textSecondary, textAlign: "center" },
  macroCellUnit: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted },
  portionCard: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 16, gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  gramsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  adjBtn: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.primarySoft,
    alignItems: "center", justifyContent: "center",
  },
  adjBtnText: { fontFamily: "Cairo_700Bold", fontSize: 13, color: Colors.primary },
  gramsDisplay: { flex: 1, alignItems: "center" },
  gramsInput: { fontFamily: "Cairo_700Bold", fontSize: 38, color: Colors.textPrimary, width: "100%" },
  gramsUnit: { fontFamily: "Cairo_400Regular", fontSize: 13, color: Colors.textMuted },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.background,
  },
  quickChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickChipText: { fontFamily: "Cairo_600SemiBold", fontSize: 13, color: Colors.textSecondary },
  quickChipTextActive: { color: "#fff" },
  calcCard: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 16, gap: 12,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3,
  },
  calcRow: { flexDirection: "row", gap: 10 },
  calcBig: { flex: 1.5, borderRadius: 16, padding: 16, alignItems: "center", justifyContent: "center" },
  calcBigVal: { fontFamily: "Cairo_700Bold", fontSize: 36 },
  calcBigLabel: { fontFamily: "Cairo_400Regular", fontSize: 13, color: Colors.primary },
  calcSmallCol: { flex: 1, gap: 8 },
  calcSmall: {
    flex: 1, backgroundColor: Colors.background, borderRadius: 10, padding: 10, alignItems: "center", justifyContent: "center",
  },
  calcSmallVal: { fontFamily: "Cairo_700Bold", fontSize: 17 },
  calcSmallLabel: { fontFamily: "Cairo_400Regular", fontSize: 11, color: Colors.textSecondary, textAlign: "center" },
  mealCard: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 16, gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  mealGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  mealBtn: {
    width: "47%", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 13, borderRadius: 14, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.background,
  },
  mealBtnText: { fontFamily: "Cairo_700Bold", fontSize: 14, color: Colors.textSecondary },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    borderRadius: 18, paddingVertical: 17,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { fontFamily: "Cairo_700Bold", fontSize: 16, color: "#fff" },
});
