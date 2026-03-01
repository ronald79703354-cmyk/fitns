import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  UserProfile,
  calculateBMR,
  calculateTDEE,
  calculateTargetCalories,
} from "@/lib/models";

const STORAGE_KEY = "@fitarabi_user";

interface UserContextValue {
  profile: UserProfile | null;
  isLoading: boolean;
  saveProfile: (profile: UserProfile) => Promise<void>;
  updateWeight: (weight: number) => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setProfile(JSON.parse(raw));
        } catch {}
      }
      setIsLoading(false);
    });
  }, []);

  const saveProfile = async (p: UserProfile) => {
    const bmr = calculateBMR(p);
    const tdee = calculateTDEE(bmr);
    const targetCalories = calculateTargetCalories(tdee, p.goal);
    const saved: UserProfile = { ...p, targetCalories, onboardingComplete: true };
    setProfile(saved);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  };

  const updateWeight = async (weight: number) => {
    if (!profile) return;
    const updated = { ...profile, weightKg: weight };
    const bmr = calculateBMR(updated);
    const tdee = calculateTDEE(bmr);
    updated.targetCalories = calculateTargetCalories(tdee, updated.goal);
    setProfile(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const value = useMemo(
    () => ({ profile, isLoading, saveProfile, updateWeight }),
    [profile, isLoading]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}
