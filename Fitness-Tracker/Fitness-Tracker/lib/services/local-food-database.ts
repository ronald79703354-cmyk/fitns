import { FoodItem } from "@/lib/models";

interface RawFood {
  id: string;
  name_en: string;
  name_ar: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

let cached: FoodItem[] | null = null;

function loadDatabase(): FoodItem[] {
  if (cached) return cached;
  try {
    const raw: RawFood[] = require("@/assets/data/foods.json");
    cached = raw.map((item) => ({
      id: item.id,
      name: item.name_ar,
      caloriesPer100g: item.calories,
      proteinPer100g: item.protein,
      carbsPer100g: item.carbs,
      fatPer100g: item.fat,
      source: "local" as const,
    }));
    return cached;
  } catch {
    cached = [];
    return cached;
  }
}

export async function searchLocalFoods(query: string): Promise<FoodItem[]> {
  const db = loadDatabase();
  if (!query.trim()) return db.slice(0, 20);
  const lower = query.toLowerCase();
  return db.filter(
    (item) =>
      item.name.toLowerCase().includes(lower) ||
      item.id.toLowerCase().includes(lower)
  );
}

export async function getLocalFoodById(id: string): Promise<FoodItem | null> {
  const db = loadDatabase();
  return db.find((item) => item.id === id) ?? null;
}

export async function getAllLocalFoods(): Promise<FoodItem[]> {
  return loadDatabase();
}
