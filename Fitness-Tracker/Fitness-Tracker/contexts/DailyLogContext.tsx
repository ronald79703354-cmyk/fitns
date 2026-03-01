import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DailyEntry,
  MealType,
  FoodItem,
  calculateNutrition,
  WeightEntry,
} from "@/lib/models";

const LOG_KEY = "@fitarabi_log_v2";
const WEIGHT_KEY = "@fitarabi_weights_v2";
const WATER_KEY = "@fitarabi_water_v2";
const FAVORITES_KEY = "@fitarabi_favorites_v2";
const RECENT_KEY = "@fitarabi_recent_v2";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

interface WaterEntry {
  date: string;
  ml: number;
}

interface DailyLogContextValue {
  entries: DailyEntry[];
  weightHistory: WeightEntry[];
  waterHistory: WaterEntry[];
  favorites: FoodItem[];
  recentFoods: FoodItem[];
  addEntry: (food: FoodItem, mealType: MealType, grams: number) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;
  getDayEntries: (date: string) => DailyEntry[];
  getDayTotals: (date: string) => { calories: number; protein: number; carbs: number; fat: number };
  addWeightEntry: (weight: number) => Promise<void>;
  getTodayWater: () => number;
  addWater: (ml: number) => Promise<void>;
  removeWater: (ml: number) => Promise<void>;
  toggleFavorite: (food: FoodItem) => Promise<void>;
  isFavorite: (id: string) => boolean;
  getStreak: () => number;
  isLoading: boolean;
}

const DailyLogContext = createContext<DailyLogContextValue | null>(null);

export function DailyLogProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [waterHistory, setWaterHistory] = useState<WaterEntry[]>([]);
  const [favorites, setFavorites] = useState<FoodItem[]>([]);
  const [recentFoods, setRecentFoods] = useState<FoodItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(LOG_KEY),
      AsyncStorage.getItem(WEIGHT_KEY),
      AsyncStorage.getItem(WATER_KEY),
      AsyncStorage.getItem(FAVORITES_KEY),
      AsyncStorage.getItem(RECENT_KEY),
    ]).then(([logRaw, weightRaw, waterRaw, favRaw, recentRaw]) => {
      if (logRaw) { try { setEntries(JSON.parse(logRaw)); } catch {} }
      if (weightRaw) { try { setWeightHistory(JSON.parse(weightRaw)); } catch {} }
      if (waterRaw) { try { setWaterHistory(JSON.parse(waterRaw)); } catch {} }
      if (favRaw) { try { setFavorites(JSON.parse(favRaw)); } catch {} }
      if (recentRaw) { try { setRecentFoods(JSON.parse(recentRaw)); } catch {} }
      setIsLoading(false);
    });
  }, []);

  const saveEntries = async (updated: DailyEntry[]) => {
    setEntries(updated);
    await AsyncStorage.setItem(LOG_KEY, JSON.stringify(updated));
  };

  const addEntry = useCallback(
    async (food: FoodItem, mealType: MealType, grams: number) => {
      const nutrition = calculateNutrition(food, grams);
      const entry: DailyEntry = {
        id: genId(),
        date: todayStr(),
        mealType,
        food,
        grams,
        ...nutrition,
      };
      const updated = [...entries, entry];
      await saveEntries(updated);

      // Update recents
      const updatedRecent = [food, ...recentFoods.filter((f) => f.id !== food.id)].slice(0, 10);
      setRecentFoods(updatedRecent);
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updatedRecent));
    },
    [entries, recentFoods]
  );

  const removeEntry = useCallback(
    async (id: string) => {
      const updated = entries.filter((e) => e.id !== id);
      await saveEntries(updated);
    },
    [entries]
  );

  const getDayEntries = useCallback(
    (date: string) => entries.filter((e) => e.date === date),
    [entries]
  );

  const getDayTotals = useCallback(
    (date: string) => {
      const dayEntries = entries.filter((e) => e.date === date);
      return dayEntries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          carbs: acc.carbs + e.carbs,
          fat: acc.fat + e.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
    },
    [entries]
  );

  const addWeightEntry = useCallback(
    async (weight: number) => {
      const entry: WeightEntry = { date: todayStr(), weight };
      const updated = [...weightHistory.filter((w) => w.date !== todayStr()), entry];
      setWeightHistory(updated);
      await AsyncStorage.setItem(WEIGHT_KEY, JSON.stringify(updated));
    },
    [weightHistory]
  );

  const getTodayWater = useCallback(() => {
    const today = waterHistory.find((w) => w.date === todayStr());
    return today?.ml ?? 0;
  }, [waterHistory]);

  const addWater = useCallback(
    async (ml: number) => {
      const today = todayStr();
      const existing = waterHistory.find((w) => w.date === today);
      const updated = existing
        ? waterHistory.map((w) => w.date === today ? { ...w, ml: w.ml + ml } : w)
        : [...waterHistory, { date: today, ml }];
      setWaterHistory(updated);
      await AsyncStorage.setItem(WATER_KEY, JSON.stringify(updated));
    },
    [waterHistory]
  );

  const removeWater = useCallback(
    async (ml: number) => {
      const today = todayStr();
      const updated = waterHistory.map((w) =>
        w.date === today ? { ...w, ml: Math.max(0, w.ml - ml) } : w
      );
      setWaterHistory(updated);
      await AsyncStorage.setItem(WATER_KEY, JSON.stringify(updated));
    },
    [waterHistory]
  );

  const toggleFavorite = useCallback(
    async (food: FoodItem) => {
      const isFav = favorites.some((f) => f.id === food.id);
      const updated = isFav ? favorites.filter((f) => f.id !== food.id) : [food, ...favorites];
      setFavorites(updated);
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
    },
    [favorites]
  );

  const isFavorite = useCallback(
    (id: string) => favorites.some((f) => f.id === id),
    [favorites]
  );

  const getStreak = useCallback(() => {
    const loggedDates = new Set(entries.map((e) => e.date));
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      if (loggedDates.has(dateStr)) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  }, [entries]);

  const value = useMemo(
    () => ({
      entries,
      weightHistory,
      waterHistory,
      favorites,
      recentFoods,
      addEntry,
      removeEntry,
      getDayEntries,
      getDayTotals,
      addWeightEntry,
      getTodayWater,
      addWater,
      removeWater,
      toggleFavorite,
      isFavorite,
      getStreak,
      isLoading,
    }),
    [
      entries, weightHistory, waterHistory, favorites, recentFoods,
      addEntry, removeEntry, getDayEntries, getDayTotals, addWeightEntry,
      getTodayWater, addWater, removeWater, toggleFavorite, isFavorite, getStreak, isLoading,
    ]
  );

  return <DailyLogContext.Provider value={value}>{children}</DailyLogContext.Provider>;
}

export function useDailyLog() {
  const ctx = useContext(DailyLogContext);
  if (!ctx) throw new Error("useDailyLog must be used within DailyLogProvider");
  return ctx;
}
