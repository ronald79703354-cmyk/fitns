import React, { useState, useEffect } from "react";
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
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { Colors } from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";
import { calculateBMR, calculateTDEE, calculateTargetCalories } from "@/lib/models";
import * as Haptics from "expo-haptics";

type Goal = "lose" | "maintain" | "gain";
type Gender = "male" | "female";

const GOAL_CONFIG = {
  lose: { label: "إنقاص الوزن", sub: "عجز 500 سعرة/يوم", icon: "trending-down" as const, color: Colors.accent },
  maintain: { label: "الحفاظ على الوزن", sub: "طاقة الصيانة", icon: "swap-horizontal" as const, color: Colors.primary },
  gain: { label: "زيادة الكتلة العضلية", sub: "فائض 300 سعرة/يوم", icon: "trending-up" as const, color: Colors.warning },
};

function BMIGauge({ bmi }: { bmi: number }) {
  let label = "", color = "";
  if (bmi < 18.5) { label = "نقص الوزن"; color = Colors.accent; }
  else if (bmi < 25) { label = "وزن مثالي"; color = Colors.success; }
  else if (bmi < 30) { label = "زيادة الوزن"; color = Colors.warning; }
  else { label = "سمنة"; color = Colors.error; }

  const pct = Math.min(Math.max((bmi - 15) / (40 - 15), 0), 1);

  return (
    <View style={styles.bmiCard}>
      <View style={styles.bmiHeader}>
        <Text style={[styles.bmiBig, { color }]}>{bmi.toFixed(1)}</Text>
        <Text style={styles.bmiTitle}>مؤشر كتلة الجسم (BMI)</Text>
      </View>
      <View style={styles.bmiBarBg}>
        <View style={[styles.bmiBarFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
        <View style={[styles.bmiMarker, { left: `${pct * 100}%` as any }]} />
      </View>
      <View style={styles.bmiLabels}>
        <Text style={[styles.bmiLabelText, { color: Colors.accent }]}>نقص</Text>
        <Text style={[styles.bmiLabelText, { color: Colors.success }]}>مثالي</Text>
        <Text style={[styles.bmiLabelText, { color: Colors.warning }]}>زيادة</Text>
        <Text style={[styles.bmiLabelText, { color: Colors.error }]}>سمنة</Text>
      </View>
      <View style={[styles.bmiResultBadge, { backgroundColor: color + "15" }]}>
        <Text style={[styles.bmiResultText, { color }]}>{label}</Text>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile } = useUser();

  const [name, setName] = useState(profile?.name ?? "");
  const [age, setAge] = useState(String(profile?.age ?? ""));
  const [gender, setGender] = useState<Gender>(profile?.gender ?? "male");
  const [height, setHeight] = useState(String(profile?.heightCm ?? ""));
  const [weight, setWeight] = useState(String(profile?.weightKg ?? ""));
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "maintain");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setAge(String(profile.age));
      setGender(profile.gender);
      setHeight(String(profile.heightCm));
      setWeight(String(profile.weightKg));
      setGoal(profile.goal);
    }
  }, [profile]);

  const currentWeight = parseFloat(weight) || (profile?.weightKg ?? 70);
  const currentHeight = parseFloat(height) || (profile?.heightCm ?? 170);
  const currentAge = parseInt(age) || (profile?.age ?? 25);

  const bmr = calculateBMR({ name, gender, weightKg: currentWeight, heightCm: currentHeight, age: currentAge, goal });
  const tdee = calculateTDEE(bmr);
  const targetCal = calculateTargetCalories(tdee, goal);
  const bmi = currentWeight / ((currentHeight / 100) ** 2);

  const handleSave = async () => {
    if (!name.trim() || !age || !height || !weight) {
      Alert.alert("تنبيه", "يرجى ملء جميع الحقول");
      return;
    }
    setSaving(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveProfile({
      name: name.trim(), age: parseInt(age), gender,
      heightCm: parseFloat(height), weightKg: parseFloat(weight),
      goal, targetCalories: targetCal, onboardingComplete: true,
    });
    setSaving(false);
    Alert.alert("تم الحفظ", "تم تحديث بياناتك بنجاح");
  };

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
      <Text style={styles.pageTitle}>الإعدادات</Text>

      {/* BMI Gauge */}
      <Animated.View entering={FadeIn.duration(400)}>
        <BMIGauge bmi={bmi} />
      </Animated.View>

      {/* Calculated Values */}
      <Animated.View entering={FadeIn.delay(100).duration(400)} style={styles.calcCard}>
        <Text style={styles.sectionTitle}>القيم المحسوبة</Text>
        <View style={styles.calcRow}>
          <View style={styles.calcItem}>
            <Text style={styles.calcVal}>{Math.round(bmr)}</Text>
            <Text style={styles.calcLabel}>BMR</Text>
            <Text style={styles.calcSub}>معدل الأيض الأساسي</Text>
          </View>
          <View style={[styles.calcItem, { backgroundColor: Colors.primarySoft }]}>
            <Text style={[styles.calcVal, { color: Colors.primary }]}>{tdee}</Text>
            <Text style={styles.calcLabel}>TDEE</Text>
            <Text style={styles.calcSub}>الطاقة الإجمالية</Text>
          </View>
          <View style={[styles.calcItem, { backgroundColor: GOAL_CONFIG[goal].color + "12" }]}>
            <Text style={[styles.calcVal, { color: GOAL_CONFIG[goal].color }]}>{targetCal}</Text>
            <Text style={styles.calcLabel}>هدفك</Text>
            <Text style={styles.calcSub}>سعرة / يوم</Text>
          </View>
        </View>
      </Animated.View>

      {/* Personal Info */}
      <Animated.View entering={FadeIn.delay(150).duration(400)} style={styles.section}>
        <Text style={styles.sectionTitle}>البيانات الشخصية</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>الاسم</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="اسمك" placeholderTextColor={Colors.textMuted} textAlign="right" />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>الجنس</Text>
          <View style={styles.toggleRow}>
            {(["male", "female"] as Gender[]).map((g) => (
              <Pressable key={g} style={[styles.toggleBtn, gender === g && styles.toggleBtnActive]} onPress={() => setGender(g)}>
                <Ionicons name={g === "male" ? "male" : "female"} size={18} color={gender === g ? "#fff" : Colors.textSecondary} />
                <Text style={[styles.toggleText, gender === g && styles.toggleTextActive]}>{g === "male" ? "ذكر" : "أنثى"}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.rowInputs}>
          {[
            { label: "العمر", value: age, set: setAge, kbType: "number-pad" },
            { label: "الطول (سم)", value: height, set: setHeight, kbType: "decimal-pad" },
            { label: "الوزن (كغ)", value: weight, set: setWeight, kbType: "decimal-pad" },
          ].map((f, i) => (
            <View key={i} style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput style={styles.input} value={f.value} onChangeText={f.set} keyboardType={f.kbType as any} textAlign="right" />
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Goal */}
      <Animated.View entering={FadeIn.delay(200).duration(400)} style={styles.section}>
        <Text style={styles.sectionTitle}>هدفك الصحي</Text>
        {(Object.entries(GOAL_CONFIG) as [Goal, typeof GOAL_CONFIG[Goal]][]).map(([key, cfg]) => (
          <Pressable
            key={key}
            style={[styles.goalCard, goal === key && { borderColor: cfg.color, backgroundColor: cfg.color + "08" }]}
            onPress={async () => {
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setGoal(key);
            }}
          >
            <View style={[styles.goalIcon, { backgroundColor: cfg.color + "18" }]}>
              <Ionicons name={cfg.icon} size={22} color={cfg.color} />
            </View>
            <View style={styles.goalText}>
              <Text style={[styles.goalLabel, goal === key && { color: cfg.color }]}>{cfg.label}</Text>
              <Text style={styles.goalSub}>{cfg.sub}</Text>
            </View>
            {goal === key && <Ionicons name="checkmark-circle" size={22} color={cfg.color} />}
          </Pressable>
        ))}
      </Animated.View>

      {/* Save */}
      <Pressable style={[styles.saveBtn, saving && { opacity: 0.5 }]} onPress={handleSave} disabled={saving}>
        <Ionicons name="checkmark-circle" size={22} color="#fff" />
        <Text style={styles.saveBtnText}>{saving ? "جاري الحفظ..." : "حفظ التغييرات"}</Text>
      </Pressable>

      {/* About */}
      <View style={styles.aboutSection}>
        <View style={styles.aboutLogo}>
          <Ionicons name="leaf" size={28} color="#fff" />
        </View>
        <Text style={styles.aboutTitle}>FitArabi Open</Text>
        <Text style={styles.aboutText}>مبني على بيانات مفتوحة المصدر بالكامل</Text>
        <View style={styles.aboutBadges}>
          <View style={styles.badge}>
            <Ionicons name="globe-outline" size={12} color={Colors.accent} />
            <Text style={styles.badgeText}>OpenFoodFacts</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons name="phone-portrait-outline" size={12} color={Colors.primary} />
            <Text style={styles.badgeText}>قاعدة محلية</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: Colors.primarySoft }]}>
            <Text style={[styles.badgeText, { color: Colors.primary }]}>v1.0.0</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  pageTitle: { fontFamily: "Cairo_700Bold", fontSize: 26, color: Colors.textPrimary, textAlign: "right" },
  bmiCard: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  bmiHeader: { alignItems: "center", gap: 4 },
  bmiBig: { fontFamily: "Cairo_700Bold", fontSize: 48 },
  bmiTitle: { fontFamily: "Cairo_600SemiBold", fontSize: 14, color: Colors.textSecondary },
  bmiBarBg: {
    height: 12,
    backgroundColor: "#E5E7EB",
    borderRadius: 6,
    overflow: "visible",
    position: "relative",
  },
  bmiBarFill: { height: "100%", borderRadius: 6 },
  bmiMarker: {
    position: "absolute",
    top: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: Colors.primary,
    marginLeft: -9,
  },
  bmiLabels: { flexDirection: "row", justifyContent: "space-between" },
  bmiLabelText: { fontFamily: "Cairo_600SemiBold", fontSize: 11 },
  bmiResultBadge: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, alignSelf: "center" },
  bmiResultText: { fontFamily: "Cairo_700Bold", fontSize: 14 },
  calcCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  calcRow: { flexDirection: "row", gap: 8 },
  calcItem: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    gap: 2,
    backgroundColor: Colors.background,
  },
  calcVal: { fontFamily: "Cairo_700Bold", fontSize: 20, color: Colors.textPrimary },
  calcLabel: { fontFamily: "Cairo_700Bold", fontSize: 11, color: Colors.textSecondary },
  calcSub: { fontFamily: "Cairo_400Regular", fontSize: 10, color: Colors.textMuted, textAlign: "center" },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: { fontFamily: "Cairo_700Bold", fontSize: 17, color: Colors.textPrimary, textAlign: "right" },
  inputGroup: { gap: 6 },
  rowInputs: { flexDirection: "row", gap: 10 },
  label: { fontFamily: "Cairo_600SemiBold", fontSize: 13, color: Colors.textSecondary, textAlign: "right" },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  toggleRow: { flexDirection: "row", gap: 10 },
  toggleBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.background,
  },
  toggleBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  toggleText: { fontFamily: "Cairo_600SemiBold", fontSize: 14, color: Colors.textSecondary },
  toggleTextActive: { color: "#fff" },
  goalCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
    borderRadius: 14, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.background,
  },
  goalIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  goalText: { flex: 1 },
  goalLabel: { fontFamily: "Cairo_700Bold", fontSize: 15, color: Colors.textPrimary, textAlign: "right" },
  goalSub: { fontFamily: "Cairo_400Regular", fontSize: 12, color: Colors.textSecondary, textAlign: "right" },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 18, paddingVertical: 16,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  saveBtnText: { fontFamily: "Cairo_700Bold", fontSize: 16, color: "#fff" },
  aboutSection: { alignItems: "center", gap: 8, paddingVertical: 12 },
  aboutLogo: {
    width: 56, height: 56, borderRadius: 16, backgroundColor: Colors.primary,
    alignItems: "center", justifyContent: "center",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  aboutTitle: { fontFamily: "Cairo_700Bold", fontSize: 18, color: Colors.textPrimary },
  aboutText: { fontFamily: "Cairo_400Regular", fontSize: 13, color: Colors.textSecondary, textAlign: "center" },
  aboutBadges: { flexDirection: "row", gap: 8, marginTop: 4 },
  badge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
  },
  badgeText: { fontFamily: "Cairo_600SemiBold", fontSize: 11, color: Colors.textSecondary },
});
