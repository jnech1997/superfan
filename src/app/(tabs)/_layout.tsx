import { router, Tabs } from 'expo-router';
import { Pressable, View, type ColorValue } from 'react-native';

import { I, Icon, TeamBadge, Txt, type IconName } from '@/components/ui';
import { useTeamTheme } from '@/theme/team-theme';

function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={22} color={color} />;
  };
}

export default function TabLayout() {
  const { team, sportConfig, colors: c } = useTeamTheme();
  if (!team) return null; // The root layout shows the team picker first.

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.primary },
        headerTintColor: c.onPrimary,
        headerShadowVisible: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        sceneStyle: { backgroundColor: c.bg },
        headerTitle: ({ children }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TeamBadge abbr={team.abbr} size={26} plate />
            <Txt size={17} weight="800" color={c.onPrimary}>
              {children}
            </Txt>
          </View>
        ),
        headerLeft: () => (
          <Pressable
            onPress={() => router.push('/team-picker')}
            hitSlop={10}
            style={{ paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 4 }}
            accessibilityLabel={`Sport: ${sportConfig.league}. Switch sport or team`}>
            <Txt size={18}>{sportConfig.emoji}</Txt>
            <Icon name={I.swap} size={14} color={c.onPrimary} />
          </Pressable>
        ),
        headerRight: () => (
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} style={{ paddingHorizontal: 14 }} accessibilityLabel="Settings">
            <Icon name={I.palette} size={20} color={c.onPrimary} />
          </Pressable>
        ),
      }}>
      <Tabs.Screen name="index" options={{ title: team.short, tabBarLabel: 'Home', tabBarIcon: tabIcon(I.home) }} />
      <Tabs.Screen name="scores" options={{ title: 'Scores', tabBarIcon: tabIcon(I.scores) }} />
      <Tabs.Screen name="team" options={{ title: 'Team', tabBarIcon: tabIcon(I.team) }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule', tabBarIcon: tabIcon(I.calendar) }} />
      <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: tabIcon(I.news) }} />
    </Tabs>
  );
}
