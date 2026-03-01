import { FoodItem } from "@/lib/models";

const BASE = "https://world.openfoodfacts.org";
const HEADERS = {
  "User-Agent": "FitArabiOpen/1.0 (contact@fitarabi.com)",
};

function parseProduct(product: Record<string, unknown>): FoodItem | null {
  const n = (product.nutriments as Record<string, unknown>) || {};
  const calRaw = n["energy-kcal_100g"] ?? n["energy-kcal"];
  const cal =
    calRaw != null
      ? Number(calRaw)
      : n["energy-kj_100g"] != null
      ? Number(n["energy-kj_100g"]) / 4.184
      : null;

  if (cal == null || isNaN(cal)) return null;

  const name =
    (product.product_name_ar as string) ||
    (product.product_name as string) ||
    "";
  if (!name) return null;

  const barcode = product.code ?? product._id ?? String(Date.now() + Math.random());

  return {
    id: `off_${barcode}`,
    name,
    caloriesPer100g: Math.round(cal),
    proteinPer100g: Number(n["proteins_100g"] ?? n["protein_100g"] ?? 0),
    carbsPer100g: Number(n["carbohydrates_100g"] ?? 0),
    fatPer100g: Number(n["fat_100g"] ?? 0),
    source: "openfoodfacts",
    imageUrl:
      (product.image_url as string) ||
      (product.image_front_url as string) ||
      undefined,
  };
}

export async function searchByText(query: string): Promise<FoodItem[]> {
  try {
    const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&json=1&page_size=20`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return [];
    const data = await res.json();
    const products: Record<string, unknown>[] = data.products ?? [];
    return products.map(parseProduct).filter(Boolean) as FoodItem[];
  } catch {
    return [];
  }
}

export async function searchByBarcode(barcode: string): Promise<FoodItem | null> {
  try {
    const url = `${BASE}/api/v0/product/${barcode}.json`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;
    return parseProduct({ ...data.product, code: barcode });
  } catch {
    return null;
  }
}
