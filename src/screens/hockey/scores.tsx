import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isLive } from '@/api/nhl';
import { useScores } from '@/api/queries';
import { ScoreCard } from '@/components/game';
import { Empty, ErrorState, I, Icon, LiveDot, Loading, Screen, Txt } from '@/components/ui';
import { dateOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function HockeyScores() {
  const { team } = useTeamTheme();
  const c = useColors();
  const [date, setDate] = useState<string | undefined>(undefined);
  const { data, isLoading, error, refetch, dataUpdatedAt } = useScores(date);

  const games = [...(data?.games ?? [])].sort((a, b) => {
    // My team first, then live games, then by start time.
    const mine = (g: typeof a) => (g.homeTeam.abbrev === team?.abbr || g.awayTeam.abbrev === team?.abbr ? 0 : 1);
    const live = (g: typeof a) => (isLive(g.gameState) ? 0 : 1);
    return mine(a) - mine(b) || live(a) - live(b) || a.startTimeUTC.localeCompare(b.startTimeUTC);
  });
  const liveCount = games.filter((g) => isLive(g.gameState)).length;

  return (
    <Screen onRefresh={refetch}>
      <View style={[styles.nav, { backgroundColor: c.card, borderColor: c.border }]}>
        <Pressable hitSlop={12} onPress={() => data && setDate(data.prevDate)} accessibilityLabel="Previous day">
          <Icon name={I.back} color={c.accent} />
        </Pressable>
        <Pressable onPress={() => setDate(undefined)} style={{ alignItems: 'center' }}>
          <Txt weight="800" size={16}>
            {data ? dateOf(`${data.currentDate}T12:00:00`, { weekday: 'long', month: 'short', day: 'numeric' }) : '…'}
          </Txt>
          {date ? (
            <Txt size={11} accent weight="700">
              TAP FOR TODAY
            </Txt>
          ) : null}
        </Pressable>
        <Pressable hitSlop={12} onPress={() => data && setDate(data.nextDate)} accessibilityLabel="Next day">
          <Icon name={I.chevron} color={c.accent} />
        </Pressable>
      </View>

      {liveCount ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <LiveDot />
          <Txt size={13} weight="700" color={c.live}>
            {liveCount} live · auto-updating
          </Txt>
          <Txt size={12} muted style={{ marginLeft: 'auto' }}>
            Updated {new Date(dataUpdatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
          </Txt>
        </View>
      ) : null}

      {isLoading ? <Loading /> : null}
      {error ? <ErrorState error={error} onRetry={refetch} /> : null}
      {data && !games.length ? <Empty>No NHL games on this day.</Empty> : null}
      {games.map((g) => (
        <ScoreCard key={g.id} game={g} highlight={team?.abbr} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
});
