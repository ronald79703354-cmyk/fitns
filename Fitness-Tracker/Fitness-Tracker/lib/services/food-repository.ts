import { FoodItem } from "@/lib/models";
import { searchLocalFoods } from "./local-food-database";
import { searchByText, searchByBarcode } from "./open-food-facts";

export async function searchFoods(query: string): Promise<FoodItem[]> {
  const [localResults, offResults] = await Promise.allSettled([
    searchLocalFoods(query),
    query.trim().length >= 2 ? searchByText(query) : Promise.resolve([]),
  ]);

  const local = localResults.status === "fulfilled" ? localResults.value : [];
  const off = offResults.status === "fulfilled" ? offResults.value : [];

  const combined: FoodItem[] = [...local];
  const existingIds = new Set(local.map((f) => f.id));

  for (const item of off) {
    if (!existingIds.has(item.id)) {
      combined.push(item);
    }
  }

  return combined;
}

export async function searchFoodByBarcode(barcode: string): Promise<FoodItem | null> {
  return searchByBarcode(barcode);
}
