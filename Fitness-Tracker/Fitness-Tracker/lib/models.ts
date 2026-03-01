export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface FoodItem {
  id: string;
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  source: "local" | "openfoodfacts";
  imageUrl?: string;
}

export interface DailyEntry {
  id: string;
  date: string;
  mealType: MealType;
  food: FoodItem;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  name: string;
  age: number;
  gender: "male" | "female";
  heightCm: number;
  weightKg: number;
  goal: "lose" | "maintain" | "gain";
  targetCalories: number;
  onboardingComplete: boolean;
}

export interface WeightEntry {
  date: string;
  weight: number;
}

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "الإفطار",
  lunch: "الغداء",
  dinner: "العشاء",
  snack: "الوجبات الخفيفة",
};

export function calculateNutrition(food: FoodItem, grams: number) {
  return {
    calories: Math.round((food.caloriesPer100g * grams) / 100),
    protein: Math.round(((food.proteinPer100g * grams) / 100) * 10) / 10,
    carbs: Math.round(((food.carbsPer100g * grams) / 100) * 10) / 10,
    fat: Math.round(((food.fatPer100g * grams) / 100) * 10) / 10,
  };
}

export function calculateBMR(profile: Omit<UserProfile, "targetCalories" | "onboardingComplete">): number {
  const { gender, weightKg, heightCm, age } = profile;
  if (gender === "male") {
    return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  }
  return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
}

export function calculateTDEE(bmr: number): number {
  return Math.round(bmr * 1.55);
}

export function calculateTargetCalories(tdee: number, goal: "lose" | "maintain" | "gain"): number {
  if (goal === "lose") return Math.round(tdee - 500);
  if (goal === "gain") return Math.round(tdee + 300);
  return tdee;
}
