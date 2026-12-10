/**
 * Root layout: opens the database (running migrations first), loads app data,
 * applies the theme, and gates the app behind onboarding.
 */
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DATABASE_NAME, migrateDatabase } from '@/db';
import { AppDataProvider, useAppData } from '@/state/AppDataProvider';
import { AppThemeProvider, useTheme } from '@/theme/ThemeProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      {/* onInit finishes before children render, so screens can assume the schema exists. */}
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
        <AppDataProvider>
          <ThemedRoot />
        </AppDataProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

function ThemedRoot() {
  const { settings } = useAppData();
  return (
    <AppThemeProvider preference={settings.theme}>
      <RootNavigator />
    </AppThemeProvider>
  );
}

function RootNavigator() {
  const { ready, profile } = useAppData();
  const { colors, isDark } = useTheme();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const onboarded = profile !== null;
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Main app – only reachable once a profile exists. */}
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="profile-edit" options={{ title: 'Edit profile' }} />
          <Stack.Screen name="plan/[dayId]" options={{ title: 'Edit day' }} />
          <Stack.Screen name="exercise-picker" options={{ presentation: 'modal', title: 'Choose exercise' }} />
          <Stack.Screen name="workout/[dayId]" options={{ title: 'Workout', gestureEnabled: false }} />
          <Stack.Screen name="history/[id]" options={{ title: 'Workout' }} />
        </Stack.Protected>
        {/* First-launch flow – only reachable while there is no profile. */}
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
