# FitArabi Open

Arabic-first fitness and nutrition tracking app (similar to MyFitnessPal), built with Expo React Native. Uses entirely open/free data sources.

## Architecture

- **Frontend**: Expo React Native (TypeScript) on port 8081
- **Backend**: Express + TypeScript on port 5000

## Key Features

1. **5-Tab Navigation**: Home, Log, Search, Progress, Settings (+ Onboarding flow)
2. **Animated Calorie Ring**: Smooth Reanimated SVG with deficit/surplus display
3. **Animated Macro Bars**: Staggered animations for protein/carbs/fat tracking
4. **Water Tracker**: Cup-based tracking with animated bar (250ml per cup)
5. **Streak Tracking**: Consecutive days with animated badge
6. **Live Food Search**: 600ms debounced search across local DB + OpenFoodFacts
7. **Favorites & Recents**: Quick access to saved and recently logged foods
8. **Food Details**: Portion selector, quick gram chips, meal-type selector, real-time nutrition calculation
9. **Progress Charts**: SVG bar chart (7-day calories) + SVG line chart (weight history)
10. **BMI Gauge**: Visual gauge in settings with category labels
11. **Settings**: Profile management, goal selection, live BMR/TDEE/target calculation

## Data Sources

- **Local food DB** (`assets/data/foods.json`): 69 Arabic foods (works offline)
- **OpenFoodFacts API**: Millions of global products (requires internet)

## Tech Stack

- **Routing**: expo-router (file-based)
- **State**: React Context + AsyncStorage persistence
- **Animations**: react-native-reanimated
- **Charts**: react-native-svg
- **Icons**: @expo/vector-icons (Ionicons)
- **Font**: Cairo (Arabic-optimized) — Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold

## Design System

- Primary: `#2E7D32` (forest green)
- primaryLight: `#4CAF50`
- primarySoft: `#E8F5E9`
- accent: `#1565C0`
- Macro colors: protein `#1565C0`, carbs `#F59E0B`, fat `#EF4444`
- Card radius: 16-28px, shadow/elevation on all cards
- Arabic RTL layout throughout

## Key Files

- `app/_layout.tsx` — Root layout with providers and NativeTabs
- `app/(tabs)/index.tsx` — Home screen (ring + water + macros + meals)
- `app/(tabs)/search.tsx` — Food search with debounce + favorites + recents
- `app/(tabs)/log.tsx` — Daily food log with meal sections
- `app/(tabs)/progress.tsx` — Progress charts and weight tracking
- `app/(tabs)/settings.tsx` — Profile, BMI, goal selection
- `app/food-details.tsx` — Food detail with portion calculator
- `contexts/DailyLogContext.tsx` — All state: entries, water, favorites, recents, streak
- `contexts/UserContext.tsx` — Profile and onboarding state
- `lib/models.ts` — Types, BMR/TDEE/calorie calculations
- `lib/services/food-repository.ts` — Combines local + OpenFoodFacts
- `lib/services/local-food-database.ts` — Local JSON search
- `assets/data/foods.json` — 69 Arabic food items

## AsyncStorage Keys

- `@fitarabi_log_v2` — Daily log entries
- `@fitarabi_weights_v2` — Weight history
- `@fitarabi_water_v2` — Water intake history
- `@fitarabi_favorites_v2` — Favorite foods
- `@fitarabi_recent_v2` — Recent foods
- `@fitarabi_profile` — User profile

## BMR/TDEE

- Formula: Mifflin-St Jeor
- TDEE multiplier: 1.55 (moderately active)
- Goal adjustments: lose -500 kcal, maintain 0, gain +300 kcal
