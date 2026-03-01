import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { UserProvider, useUser } from "@/contexts/UserContext";
import { DailyLogProvider } from "@/contexts/DailyLogContext";
import {
  useFonts,
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import { I18nManager } from "react-native";

I18nManager.forceRTL(false);

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { profile, isLoading } = useUser();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
      if (!profile?.onboardingComplete) {
        router.replace("/onboarding");
      }
    }
  }, [isLoading, profile]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="food-details"
        options={{
          headerShown: true,
          headerTitle: "تفاصيل الطعام",
          headerTitleAlign: "center",
          presentation: "modal",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#2E7D32",
          headerTitleStyle: { fontFamily: "Cairo_700Bold", fontSize: 18 },
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <DailyLogProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </DailyLogProvider>
        </UserProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
