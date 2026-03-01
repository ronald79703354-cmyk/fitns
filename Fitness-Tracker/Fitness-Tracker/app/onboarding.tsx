import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";
import { UserProfile } from "@/lib/models";
import * as Haptics from "expo-haptics";

type Goal = "lose" | "maintain" | "gain";
type Gender = "male" | "female";

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { saveProfile } = useUser();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState<Goal>("maintain");
  const [saving, setSaving] = useState(false);

  const steps = ["مرحباً", "بياناتك", "هدفك"];
  const totalSteps = steps.length;

  const canNext = () => {
    if (step === 0) return name.trim().length > 0;
    if (step === 1)
      return (
        age.trim().length > 0 &&
        height.trim().length > 0 &&
        weight.trim().length > 0
      );
    return true;
  };

  const handleNext = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    } else {
      setSaving(true);
      const profile: UserProfile = {
        name: name.trim(),
        age: parseInt(age),
        gender,
        heightCm: parseFloat(height),
        weightKg: parseFloat(weight),
        goal,
        targetCalories: 0,
        onboardingComplete: true,
      };
      await saveProfile(profile);
      router.replace("/(tabs)");
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.progressRow}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                i <= step && styles.progressDotActive,
                i < step && styles.progressDotDone,
              ]}
            />
          ))}
        </View>
        <Text style={styles.stepText}>
          {step + 1} من {totalSteps}
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <View style={styles.stepContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="leaf" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.stepTitle}>مرحباً بك في FitArabi</Text>
            <Text style={styles.stepSubtitle}>
              تتبع وجباتك وحقق أهدافك الصحية بسهولة
            </Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>ما اسمك؟</Text>
              <TextInput
                style={styles.input}
                placeholder="أدخل اسمك"
                placeholderTextColor={Colors.textMuted}
                value={name}
                onChangeText={setName}
                textAlign="right"
              />
            </View>
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>بياناتك الجسدية</Text>
            <Text style={styles.stepSubtitle}>
              نحتاجها لحساب احتياجاتك من السعرات
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>الجنس</Text>
              <View style={styles.toggleRow}>
                <Pressable
                  style={[
                    styles.toggleBtn,
                    gender === "male" && styles.toggleBtnActive,
                  ]}
                  onPress={() => setGender("male")}
                >
                  <Ionicons
                    name="male"
                    size={20}
                    color={gender === "male" ? "#fff" : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      gender === "male" && styles.toggleTextActive,
                    ]}
                  >
                    ذكر
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.toggleBtn,
                    gender === "female" && styles.toggleBtnActive,
                  ]}
                  onPress={() => setGender("female")}
                >
                  <Ionicons
                    name="female"
                    size={20}
                    color={gender === "female" ? "#fff" : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      gender === "female" && styles.toggleTextActive,
                    ]}
                  >
                    أنثى
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>العمر (سنة)</Text>
              <TextInput
                style={styles.input}
                placeholder="مثال: 25"
                placeholderTextColor={Colors.textMuted}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                textAlign="right"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.label}>الطول (سم)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="175"
                  placeholderTextColor={Colors.textMuted}
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="decimal-pad"
                  textAlign="right"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>الوزن (كغ)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="70"
                  placeholderTextColor={Colors.textMuted}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  textAlign="right"
                />
              </View>
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>ما هو هدفك؟</Text>
            <Text style={styles.stepSubtitle}>
              سنضبط هدف السعرات اليومي تلقائياً
            </Text>

            {(
              [
                {
                  key: "lose" as Goal,
                  label: "إنقاص الوزن",
                  sub: "عجز 500 سعرة يومياً",
                  icon: "trending-down",
                  color: Colors.accent,
                },
                {
                  key: "maintain" as Goal,
                  label: "الحفاظ على الوزن",
                  sub: "السعرات الحرارية للصيانة",
                  icon: "swap-horizontal",
                  color: Colors.primary,
                },
                {
                  key: "gain" as Goal,
                  label: "زيادة الكتلة العضلية",
                  sub: "فائض 300 سعرة يومياً",
                  icon: "trending-up",
                  color: Colors.warning,
                },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.key}
                style={[
                  styles.goalCard,
                  goal === opt.key && {
                    borderColor: opt.color,
                    backgroundColor: opt.color + "10",
                  },
                ]}
                onPress={() => setGoal(opt.key)}
              >
                <View
                  style={[
                    styles.goalIcon,
                    { backgroundColor: opt.color + "20" },
                  ]}
                >
                  <Ionicons name={opt.icon as any} size={24} color={opt.color} />
                </View>
                <View style={styles.goalText}>
                  <Text style={styles.goalLabel}>{opt.label}</Text>
                  <Text style={styles.goalSub}>{opt.sub}</Text>
                </View>
                {goal === opt.key && (
                  <Ionicons
                    name="checkmark-circle"
                    size={24}
                    color={opt.color}
                  />
                )}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step > 0 && (
          <Pressable
            style={styles.backBtn}
            onPress={() => setStep((s) => s - 1)}
          >
            <Ionicons name="chevron-back" size={24} color={Colors.primary} />
          </Pressable>
        )}
        <Pressable
          style={[
            styles.nextBtn,
            !canNext() && styles.nextBtnDisabled,
            step > 0 && { flex: 1 },
          ]}
          onPress={handleNext}
          disabled={!canNext() || saving}
        >
          <Text style={styles.nextBtnText}>
            {step === totalSteps - 1 ? "ابدأ رحلتك" : "التالي"}
          </Text>
          <Ionicons
            name={step === totalSteps - 1 ? "checkmark" : "chevron-forward"}
            size={20}
            color="#fff"
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: "center",
  },
  progressRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  progressDotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  progressDotDone: {
    backgroundColor: Colors.primaryLight,
    width: 8,
  },
  stepText: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textMuted,
  },
  content: {
    flex: 1,
  },
  stepContainer: {
    padding: 24,
    gap: 20,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 8,
  },
  stepTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 28,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  stepSubtitle: {
    fontFamily: "Cairo_400Regular",
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  inputGroup: {
    gap: 8,
  },
  inputRow: {
    flexDirection: "row",
    gap: 0,
  },
  label: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: "Cairo_400Regular",
    fontSize: 16,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  toggleRow: {
    flexDirection: "row",
    gap: 12,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  toggleText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.textSecondary,
  },
  toggleTextActive: {
    color: "#fff",
  },
  goalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  goalIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  goalText: {
    flex: 1,
  },
  goalLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    color: Colors.textPrimary,
    textAlign: "right",
  },
  goalSub: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "right",
  },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  backBtn: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  nextBtnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: "#fff",
  },
});
