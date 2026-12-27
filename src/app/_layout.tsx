import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TeamPicker } from '@/components/team-picker';
import { Txt } from '@/components/ui';
import { isSport, type Sport } from '@/constants/sports';
import { TeamThemeProvider, useTeamTheme } from '@/theme/team-theme';

SplashScreen.preventAutoHideAsync();

// Keep the tabs under modal screens (such as the team picker) in the stack.
export const unstable_settings = { anchor: '(tabs)' };

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 15_000, refetchOnWindowFocus: true },
  },
});

// Tell React Query when the app comes to the foreground. It then refreshes stale data
// and pauses polling while the app is in the background.
function useAppFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);
}

// Open the game screen when the user taps a game reminder.
// Switch to the reminder's sport first, so the game screen reads the right league.
function useNotificationTaps(ready: boolean, setSport: (s: Sport) => boolean) {
  useEffect(() => {
    if (Platform.OS === 'web' || !ready) return;
    const open = (n: Notifications.Notification) => {
      const { url, sport } = n.request.content.data ?? {};
      // Reminders from v1 (hockey only) have no sport.
      setSport(isSport(sport) ? sport : 'nhl');
      if (typeof url === 'string') setTimeout(() => router.push(url as never), 0);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => sub.remove();
    // Run once when settings are loaded. `setSport` changes on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
}

function FirstRun() {
  const { colors: c } = useTeamTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ backgroundColor: c.primary, paddingTop: insets.top + 12, paddingBottom: 14, paddingHorizontal: 16 }}>
        <Txt size={26} weight="900" color={c.onPrimary}>
          Welcome, superfan 🏒🏈🏀⚾
        </Txt>
        <Txt size={15} color={c.onPrimary} style={{ opacity: 0.85 }}>
          Pick a sport and your team to get started.
        </Txt>
      </View>
      <TeamPicker />
    </View>
  );
}

function RootNavigator() {
  const { ready, team, colors: c, setSport } = useTeamTheme();
  useNotificationTaps(ready, setSport);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  if (!team) return <FirstRun />;

  const base = c.dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.card, text: c.text, border: c.border },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={c.onPrimary === '#ffffff' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.primary },
          headerTintColor: c.onPrimary,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: c.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="game/[id]" options={{ title: 'Game Center' }} />
        <Stack.Screen name="player/[id]" options={{ title: 'Player' }} />
        <Stack.Screen name="standings" options={{ title: 'Standings' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="team-picker" options={{ title: 'Sport & team', presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useAppFocus();
  return (
    <QueryClientProvider client={queryClient}>
      <TeamThemeProvider>
        <RootNavigator />
      </TeamThemeProvider>
    </QueryClientProvider>
  );
}
