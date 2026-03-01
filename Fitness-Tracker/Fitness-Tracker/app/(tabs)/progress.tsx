import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import Svg, { Rect, Line, Text as SvgText, Circle, Path, G } from "react-native-svg";
import { Colors } from "@/constants/colors";
import { useDailyLog } from "@/contexts/DailyLogContext";
import { useUser } from "@/contexts/UserContext";
import * as Haptics from "expo-haptics";

function getLast7Days(): string[] {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

function dayLabel(dateStr: string): string {
  const day = new Date(dateStr).toLocaleDateString("ar-EG", { weekday: "short" });
  return day.replace("،", "");
}

function CalorieBarChart({
  days,
  calPerDay,
  target,
}: {
  days: string[];
  calPerDay: Record<string, number>;
  target: number;
}) {
  const width = 320;
  const height = 180;
  const padL = 8, padR = 8, padT = 16, padB = 36;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(target * 1.3, ...Object.values(calPerDay), 500);
  const barW = chartW / days.length - 8;
  const targetY = padT + chartH - (target / maxVal) * chartH;

  return (
    <Svg width={width} height={height}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
        <Line
          key={frac}
          x1={padL} y1={padT + chartH * (1 - frac)}
          x2={width - padR} y2={padT + chartH * (1 - frac)}
          stroke="#E5E7EB" strokeWidth={1}
        />
      ))}

      {/* Target line */}
      <Line
        x1={padL} y1={targetY}
        x2={width - padR} y2={targetY}
        stroke={Colors.accent} strokeWidth={1.5}
        strokeDasharray="5,4"
        opacity={0.8}
      />

      {/* Bars */}
      {days.map((day, i) => {
        const cal = calPerDay[day] ?? 0;
        const barH = Math.max((cal / maxVal) * chartH, 2);
        const x = padL + i * (chartW / days.length) + 4;
        const y = padT + chartH - barH;
        const over = cal > target;
        const isEmpty = cal === 0;
        return (
          <G key={day}>
            <Rect
              x={x} y={y}
              width={barW} height={barH}
              rx={6}
              fill={isEmpty ? "#E5E7EB" : over ? Colors.error : Colors.primaryLight}
              opacity={isEmpty ? 0.5 : 1}
            />
            {cal > 0 && (
              <SvgText
                x={x + barW / 2} y={y - 4}
                textAnchor="middle"
                fontSize="9" fill={over ? Colors.error : Colors.primary}
                fontFamily="Cairo_600SemiBold"
              >
                {cal}
              </SvgText>
            )}
            <SvgText
              x={x + barW / 2} y={height - 8}
              textAnchor="middle"
              fontSize="10" fill={Colors.textSecondary}
            >
              {dayLabel(day)}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function WeightLineChart({ entries }: { entries: { date: string; weight: number }[] }) {
  if (entries.length < 2) return null;
  const width = 320;
  const height = 130;
  const padL = 36, padR = 12, padT = 16, padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const weights = entries.map((e) => e.weight);
  const minW = Math.min(...weights) - 1;
  const maxW = Math.max(...weights) + 1;

  const points = entries.map((e, i) => ({
    x: padL + (i / (entries.length - 1)) * chartW,
    y: padT + chartH - ((e.weight - minW) / (maxW - minW)) * chartH,
  }));

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${points[points.length - 1].x} ${padT + chartH} L ${points[0].x} ${padT + chartH} Z`;

  return (
    <Svg width={width} height={height}>
      {/* Grid */}
      {[0, 0.5, 1].map((f) => (
        <Line key={f} x1={padL} y1={padT + chartH * (1 - f)} x2={width - padR} y2={padT + chartH * (1 - f)} stroke="#E5E7EB" strokeWidth={1} />
      ))}
      {/* Area fill */}
      <Path d={areaD} fill={Colors.primary} opacity={0.08} />
      {/* Line */}
      <Path d={pathD} stroke={Colors.primary} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Points */}
      {points.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={4} fill={Colors.primary} stroke="#fff" strokeWidth={1.5} />
      ))}
      {/* Y labels */}
      {[minW + 0.5, (minW + maxW) / 2, maxW - 0.5].map((v) => (
        <SvgText key={v} x={padL - 4} y={padT + chartH - ((v - minW) / (maxW - minW)) * chartH + 4} textAnchor="end" fontSize="9" fill={Colors.textMuted}>
          {v.toFixed(0)}
        </SvgText>
      ))}
      {/* X labels */}
      {entries.map((e, i) => {
        if (i % Math.ceil(entries.length / 4) !== 0 && i !== entries.length - 1) return null;
        return (
          <SvgText key={e.date} x={points[i].x} y={height - 6} textAnchor="middle" fontSize="9" fill={Colors.textMuted}>
            {dayLabel(e.date)}
          </SvgText>
        );
      })}
    </Svg>
  );
}

function InsightCard({ icon, label, value, color, sub }: any) {
  return (
    <View style={[styles.insightCard, { borderTopColor: color }]}>
      <Text style={[styles.insightVal, { color }]}>{value}</Text>
      <Text style={styles.insightLabel}>{label}</Text>
      {sub && <Text style={styles.insightSub}>{sub}</Text>}
    </View>
  );
}

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { getDayTotals, weightHistory, addWeightEntry, getStreak } = useDailyLog();
  const { profile } = useUser();
  const [newWeight, setNewWeight] = useState("");

  const days = useMemo(() => getLast7Days(), []);
  const calPerDay = useMemo(
    () => days.reduce((acc, day) => { acc[day] = getDayTotals(day).calories; return acc; }, {} as Record<string, number>),
    [days, getDayTotals]
  );

  const activeDays = Object.values(calPerDay).filter((v) => v > 0).length;
  const avgCal = useMemo(() => {
    const vals = Object.values(calPerDay).filter((v) => v > 0);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  }, [calPerDay]);

  const target = profile?.targetCalories ?? 2000;
  const streak = getStreak();

  const handleAddWeight = async () => {
    const w = parseFloat(newWeight);
    if (isNaN(w) || w < 20 || w > 300) {
      Alert.alert("خطأ", "أدخل وزناً صحيحاً بين 20 و300 كغ");
      return;
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await addWeightEntry(w);
    setNewWeight("");
  };

  const recentWeights = useMemo(
    () => [...weightHistory].sort((a, b) => a.date.localeCompare(b.date)).slice(-14),
    [weightHistory]
  );

  const weightChange = useMemo(() => {
    if (recentWeights.length < 2) return null;
    const diff = recentWeights[recentWeights.length - 1].weight - recentWeights[0].weight;
    return diff;
  }, [recentWeights]);

  const bmi = useMemo(() => {
    if (!profile) return null;
    const h = profile.heightCm / 100;
    return (profile.weightKg / (h * h)).toFixed(1);
  }, [profile]);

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
      <Text style={styles.pageTitle}>التقدم والإحصائيات</Text>

      {/* Insights Row */}
      <Animated.View entering={FadeIn.duration(400)} style={styles.insightsRow}>
        <InsightCard icon="flame" label="أيام متتالية" value={streak} color={Colors.warning} sub="Streak" />
        <InsightCard icon="flame" label="متوسط السعرات" value={avgCal} color={Colors.primary} sub="آخر 7 أيام" />
        <InsightCard icon="activity" label="BMI" value={bmi ?? "—"} color={Colors.accent} sub="مؤشر الجسم" />
        <InsightCard icon="trending-up" label="أيام نشطة" value={activeDays} color={Colors.success} sub="هذا الأسبوع" />
      </Animated.View>

      {/* Calorie Chart */}
      <Animated.View entering={FadeIn.delay(100).duration(400)} style={styles.chartCard}>
        <View style={styles.chartCardHeader}>
          <View style={styles.chartLegend}>
            <View style={[styles.legendDot, { backgroundColor: Colors.primaryLight }]} />
            <Text style={styles.legendText}>السعرات</Text>
            <View style={[styles.legendDot, { backgroundColor: Colors.accent }]} />
            <Text style={styles.legendText}>الهدف ({target})</Text>
          </View>
          <Text style={styles.chartTitle}>السعرات اليومية</Text>
        </View>
        <View style={styles.chartWrap}>
          <CalorieBarChart days={days} calPerDay={calPerDay} target={target} />
        </View>

        {/* Deficit/Surplus */}
        {avgCal > 0 && (
          <View style={[styles.deficitRow, { backgroundColor: avgCal > target ? Colors.error + "10" : Colors.primarySoft }]}>
            <Text style={[styles.deficitText, { color: avgCal > target ? Colors.error : Colors.primary }]}>
              {avgCal > target
                ? `فائض متوسط ${avgCal - target} سعرة`
                : `عجز متوسط ${target - avgCal} سعرة`}
            </Text>
            <Text style={styles.deficitSub}>مقارنة بهدفك اليومي</Text>
          </View>
        )}
      </Animated.View>

      {/* Weight Tracking */}
      <Animated.View entering={FadeIn.delay(200).duration(400)} style={styles.chartCard}>
        <Text style={styles.chartTitle}>تتبع الوزن</Text>

        {weightChange != null && (
          <View style={[styles.weightChangePill, { backgroundColor: weightChange < 0 ? Colors.primarySoft : Colors.error + "10" }]}>
            <Text style={[styles.weightChangeTxt, { color: weightChange < 0 ? Colors.primary : Colors.error }]}>
              {weightChange > 0 ? "+" : ""}{weightChange.toFixed(1)} كغ منذ أول تسجيل
            </Text>
          </View>
        )}

        <View style={styles.weightInputRow}>
          <Pressable style={styles.weightSaveBtn} onPress={handleAddWeight}>
            <Text style={styles.weightSaveBtnText}>حفظ</Text>
          </Pressable>
          <TextInput
            style={styles.weightInput}
            placeholder="أدخل وزنك اليوم (كغ)"
            placeholderTextColor={Colors.textMuted}
            value={newWeight}
            onChangeText={setNewWeight}
            keyboardType="decimal-pad"
            textAlign="right"
          />
        </View>

        {recentWeights.length >= 2 ? (
          <View style={styles.chartWrap}>
            <WeightLineChart entries={recentWeights} />
          </View>
        ) : (
          <View style={styles.emptyChart}>
            <Text style={styles.emptyChartText}>أضف سجلين على الأقل لرؤية الرسم البياني</Text>
          </View>
        )}

        {recentWeights.slice().reverse().slice(0, 5).map((entry) => (
          <View key={entry.date} style={styles.weightRow}>
            <Text style={styles.weightVal}>{entry.weight} كغ</Text>
            <Text style={styles.weightDate}>
              {new Date(entry.date).toLocaleDateString("ar-EG", { weekday: "long", month: "short", day: "numeric" })}
            </Text>
          </View>
        ))}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  pageTitle: { fontFamily: "Cairo_700Bold", fontSize: 26, color: Colors.textPrimary, textAlign: "right" },
  insightsRow: { flexDirection: "row", gap: 8 },
  insightCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    borderTopWidth: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  insightVal: { fontFamily: "Cairo_700Bold", fontSize: 20, color: Colors.textPrimary },
  insightLabel: { fontFamily: "Cairo_600SemiBold", fontSize: 11, color: Colors.textSecondary, textAlign: "center", marginTop: 2 },
  insightSub: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted, textAlign: "center" },
  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  chartCardHeader: { gap: 6 },
  chartTitle: { fontFamily: "Cairo_700Bold", fontSize: 17, color: Colors.textPrimary, textAlign: "right" },
  chartLegend: { flexDirection: "row", gap: 8, justifyContent: "flex-end", alignItems: "center" },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textSecondary },
  chartWrap: { alignItems: "center", overflow: "hidden" },
  deficitRow: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center",
    gap: 2,
  },
  deficitText: { fontFamily: "Cairo_700Bold", fontSize: 14 },
  deficitSub: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textSecondary },
  weightChangePill: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignSelf: "flex-end",
  },
  weightChangeTxt: { fontFamily: "Cairo_700Bold", fontSize: 13 },
  weightInputRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  weightInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  weightSaveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  weightSaveBtnText: { fontFamily: "Cairo_700Bold", fontSize: 14, color: "#fff" },
  emptyChart: { alignItems: "center", paddingVertical: 20 },
  emptyChartText: { fontFamily: "Cairo_400Regular", fontSize: 13, color: Colors.textMuted, textAlign: "center" },
  weightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border + "60",
  },
  weightVal: { fontFamily: "Cairo_700Bold", fontSize: 15, color: Colors.textPrimary },
  weightDate: { fontFamily: "Cairo_400Regular", fontSize: 13, color: Colors.textSecondary },
});
