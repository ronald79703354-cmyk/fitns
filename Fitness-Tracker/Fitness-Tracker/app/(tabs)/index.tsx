import React, { useMemo, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withRepeat,
  withDelay,
  withSequence,
  useAnimatedStyle,
  interpolate,
  Easing,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { Colors } from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";
import { useDailyLog } from "@/contexts/DailyLogContext";
import { MealType, MEAL_LABELS } from "@/lib/models";
import * as Haptics from "expo-haptics";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function formatArabicDate() {
  return new Date().toLocaleDateString("ar-EG", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function AnimatedCalorieRing({
  consumed,
  target,
}: {
  consumed: number;
  target: number;
}) {
  const size = 210;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);
  const overLimit = consumed > target;

  useEffect(() => {
    progress.value = withTiming(Math.min(consumed / Math.max(target, 1), 1), {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [consumed, target]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <View style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E8F5E9"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={overLimit ? Colors.error : Colors.primaryLight}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          strokeLinecap="round"
        />
      </Svg>
      <View style={StyleSheet.absoluteFill as any}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={styles.ringCalories}>{consumed}</Text>
          <Text style={styles.ringLabel}>سعرة حرارية</Text>
          <Text style={styles.ringRemaining}>
            {consumed > target ? "تجاوزت الهدف" : `${target - consumed} متبق`}
          </Text>
        </View>
      </View>
    </View>
  );
}

function WaterTracker() {
  const { getTodayWater, addWater, removeWater } = useDailyLog();
  const water = getTodayWater();
  const target = 2500;
  const pct = Math.min(water / target, 1);
  const cups = Math.round(water / 250);

  const handleAdd = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await addWater(250);
  }, [addWater]);

  const handleRemove = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await removeWater(250);
  }, [removeWater]);

  return (
    <View style={styles.waterCard}>
      <View style={styles.waterHeader}>
        <Text style={styles.waterCups}>{cups} كوب</Text>
        <View style={styles.waterTitleRow}>
          <Ionicons name="water" size={18} color="#1E90FF" />
          <Text style={styles.waterTitle}>المياه</Text>
        </View>
      </View>
      <View style={styles.waterBarBg}>
        <Animated.View
          style={[styles.waterBarFill, { width: `${pct * 100}%` as any }]}
        />
      </View>
      <View style={styles.waterControls}>
        <Text style={styles.waterTarget}>{water} / {target} مل</Text>
        <View style={styles.waterBtns}>
          <Pressable style={styles.waterBtn} onPress={handleRemove}>
            <Ionicons name="remove" size={16} color="#1E90FF" />
          </Pressable>
          <Pressable style={[styles.waterBtn, styles.waterBtnAdd]} onPress={handleAdd}>
            <Ionicons name="add" size={16} color="#fff" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function AnimatedMacroBar({
  label,
  value,
  max,
  color,
  unit,
  delay,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  unit: string;
  delay: number;
}) {
  const pct = useSharedValue(0);

  useEffect(() => {
    pct.value = withDelay(
      delay,
      withTiming(Math.min(value / Math.max(max, 1), 1), {
        duration: 800,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [value, max]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${pct.value * 100}%` as any,
  }));

  return (
    <View style={styles.macroItem}>
      <View style={styles.macroHeader}>
        <Text style={[styles.macroValue, { color }]}>
          {Math.round(value)}<Text style={styles.macroUnit}> {unit}</Text>
        </Text>
        <Text style={styles.macroLabel}>{label}</Text>
      </View>
      <View style={styles.macroBarBg}>
        <Animated.View style={[styles.macroBarFill, { backgroundColor: color }, barStyle]} />
      </View>
    </View>
  );
}

function StreakBadge({ streak }: { streak: number }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (streak > 0) {
      scale.value = withSequence(
        withTiming(1.15, { duration: 200 }),
        withTiming(1, { duration: 200 })
      );
    }
  }, [streak]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[styles.streakBadge, animStyle]}>
      <Ionicons name="flame" size={16} color={Colors.warning} />
      <Text style={styles.streakText}>{streak > 0 ? `${streak} يوم` : "اليوم"}</Text>
    </Animated.View>
  );
}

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

function AnimatedCard({ children, delay, style }: any) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(24);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 500 }));
    translateY.value = withDelay(delay, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[animStyle, style]}>{children}</Animated.View>;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useUser();
  const { getDayTotals, getDayEntries, getStreak } = useDailyLog();
  const today = todayStr();
  const totals = getDayTotals(today);
  const target = profile?.targetCalories ?? 2000;
  const streak = getStreak();

  const mealTotals = useMemo(() => {
    return MEAL_TYPES.reduce((acc, mt) => {
      const entries = getDayEntries(today).filter((e) => e.mealType === mt);
      acc[mt] = entries.reduce((s, e) => s + e.calories, 0);
      return acc;
    }, {} as Record<MealType, number>);
  }, [getDayEntries, today]);

  const bmi = useMemo(() => {
    if (!profile) return null;
    const h = profile.heightCm / 100;
    const bmiVal = profile.weightKg / (h * h);
    let label = "";
    let color = "";
    if (bmiVal < 18.5) { label = "نقص الوزن"; color = Colors.accent; }
    else if (bmiVal < 25) { label = "وزن طبيعي"; color = Colors.success; }
    else if (bmiVal < 30) { label = "زيادة وزن"; color = Colors.warning; }
    else { label = "سمنة"; color = Colors.error; }
    return { value: bmiVal.toFixed(1), label, color };
  }, [profile]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 12),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 100),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <AnimatedCard delay={0}>
        <View style={styles.headerRow}>
          <StreakBadge streak={streak} />
          <View>
            <Text style={styles.greeting}>مرحباً، {profile?.name ?? ""}</Text>
            <Text style={styles.dateText}>{formatArabicDate()}</Text>
          </View>
        </View>
      </AnimatedCard>

      {/* Calorie Ring Card */}
      <AnimatedCard delay={100} style={styles.ringCard}>
        <AnimatedCalorieRing consumed={totals.calories} target={target} />
        <View style={styles.remainingRow}>
          <View style={styles.remainingItem}>
            <Text style={styles.remainingNum}>{target}</Text>
            <Text style={styles.remainingLabel}>الهدف</Text>
          </View>
          <View style={styles.remainingDivider} />
          <View style={styles.remainingItem}>
            <Text style={[styles.remainingNum, { color: Colors.primaryLight }]}>
              {totals.calories}
            </Text>
            <Text style={styles.remainingLabel}>مستهلك</Text>
          </View>
          <View style={styles.remainingDivider} />
          <View style={styles.remainingItem}>
            <Text style={[styles.remainingNum, { color: Colors.accent }]}>
              {Math.max(target - totals.calories, 0)}
            </Text>
            <Text style={styles.remainingLabel}>متبقي</Text>
          </View>
          {bmi && (
            <>
              <View style={styles.remainingDivider} />
              <View style={styles.remainingItem}>
                <Text style={[styles.remainingNum, { color: bmi.color }]}>{bmi.value}</Text>
                <Text style={styles.remainingLabel}>{bmi.label}</Text>
              </View>
            </>
          )}
        </View>
      </AnimatedCard>

      {/* Macros */}
      <AnimatedCard delay={200} style={styles.macrosCard}>
        <Text style={styles.sectionTitle}>المغذيات الكبرى</Text>
        <AnimatedMacroBar label="بروتين" value={totals.protein} max={(target * 0.3) / 4} color={Colors.protein} unit="غ" delay={300} />
        <AnimatedMacroBar label="كربوهيدرات" value={totals.carbs} max={(target * 0.45) / 4} color={Colors.carbs} unit="غ" delay={400} />
        <AnimatedMacroBar label="دهون" value={totals.fat} max={(target * 0.25) / 9} color={Colors.fat} unit="غ" delay={500} />
      </AnimatedCard>

      {/* Water */}
      <AnimatedCard delay={300}>
        <WaterTracker />
      </AnimatedCard>

      {/* Meals */}
      <AnimatedCard delay={400}>
        <Text style={styles.sectionTitle}>وجبات اليوم</Text>
        <View style={styles.mealsGrid}>
          {MEAL_TYPES.map((mt, i) => (
            <AnimatedCard key={mt} delay={450 + i * 60} style={{ width: "47%" }}>
              <Pressable
                style={styles.mealCard}
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push("/(tabs)/log");
                }}
              >
                <View style={[styles.mealIconWrap, { backgroundColor: MEAL_COLORS[mt] + "18" }]}>
                  <Ionicons name={MEAL_ICONS[mt]} size={22} color={MEAL_COLORS[mt]} />
                </View>
                <Text style={styles.mealName}>{MEAL_LABELS[mt]}</Text>
                <Text style={[styles.mealCal, mealTotals[mt] > 0 && { color: MEAL_COLORS[mt] }]}>
                  {mealTotals[mt] > 0 ? `${mealTotals[mt]} سعرة` : "لم تضف بعد"}
                </Text>
              </Pressable>
            </AnimatedCard>
          ))}
        </View>
      </AnimatedCard>

      {/* Add Food CTA */}
      <AnimatedCard delay={600}>
        <Pressable
          style={styles.addBtn}
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/(tabs)/search");
          }}
        >
          <Ionicons name="add-circle" size={22} color="#fff" />
          <Text style={styles.addBtnText}>ابحث عن طعام وأضفه</Text>
        </Pressable>
      </AnimatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, gap: 16 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greeting: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  dateText: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: "right",
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.warning + "22",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.warning + "44",
  },
  streakText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 13,
    color: Colors.warning,
  },
  ringCard: {
    backgroundColor: Colors.card,
    borderRadius: 28,
    padding: 20,
    alignItems: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  ringCalories: {
    fontFamily: "Cairo_700Bold",
    fontSize: 42,
    color: Colors.textPrimary,
    lineHeight: 50,
  },
  ringLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  ringRemaining: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  remainingRow: {
    flexDirection: "row",
    marginTop: 20,
    width: "100%",
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 12,
  },
  remainingItem: { flex: 1, alignItems: "center" },
  remainingNum: { fontFamily: "Cairo_700Bold", fontSize: 18, color: Colors.textPrimary },
  remainingLabel: { fontFamily: "Cairo_400Regular", fontSize: 11, color: Colors.textSecondary, textAlign: "center" },
  remainingDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 4 },
  macrosCard: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  macroItem: { gap: 8 },
  macroHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  macroLabel: { fontFamily: "Cairo_600SemiBold", fontSize: 14, color: Colors.textSecondary },
  macroValue: { fontFamily: "Cairo_700Bold", fontSize: 16 },
  macroUnit: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textMuted },
  macroBarBg: { height: 10, backgroundColor: Colors.border, borderRadius: 5, overflow: "hidden" },
  macroBarFill: { height: "100%", borderRadius: 5 },
  waterCard: {
    backgroundColor: "#EFF8FF",
    borderRadius: 20,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  waterHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  waterTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  waterTitle: { fontFamily: "Cairo_700Bold", fontSize: 16, color: "#1E40AF" },
  waterCups: { fontFamily: "Cairo_700Bold", fontSize: 22, color: "#1E90FF" },
  waterBarBg: {
    height: 10,
    backgroundColor: "#BFDBFE",
    borderRadius: 5,
    overflow: "hidden",
  },
  waterBarFill: {
    height: "100%",
    backgroundColor: "#1E90FF",
    borderRadius: 5,
  },
  waterControls: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  waterTarget: { fontFamily: "Cairo_400Regular", fontSize: 13, color: "#3B82F6" },
  waterBtns: { flexDirection: "row", gap: 8 },
  waterBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#1E90FF",
    alignItems: "center",
    justifyContent: "center",
  },
  waterBtnAdd: { backgroundColor: "#1E90FF", borderColor: "#1E90FF" },
  mealsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
  mealCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  mealIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  mealName: { fontFamily: "Cairo_700Bold", fontSize: 14, color: Colors.textPrimary, textAlign: "center" },
  mealCal: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textMuted, textAlign: "center" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 18,
    paddingVertical: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  addBtnText: { fontFamily: "Cairo_700Bold", fontSize: 16, color: "#fff" },
});
