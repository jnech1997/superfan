import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isLiveE, type CalendarEntry, type ScoreQuery } from '@/api/espn';
import { useEspnScores } from '@/api/queries';
import { isMine, LeagueScoreCard } from '@/components/league';
import { Empty, ErrorState, I, Icon, LiveDot, Loading, Screen, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { dateOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

const toDate = (yyyymmdd: string) => new Date(+yyyymmdd.slice(0, 4), +yyyymmdd.slice(4, 6) - 1, +yyyymmdd.slice(6, 8), 12);
const fromDate = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const addDays = (yyyymmdd: string, n: number) => {
  const d = toDate(yyyymmdd);
  d.setDate(d.getDate() + n);
  return fromDate(d);
};

export function LeagueScores() {
  const { team, sport } = useTeamTheme();
  const c = useColors();
  const cfg = SPORTS[sport];
  const [q, setQ] = useState<ScoreQuery | undefined>(undefined);
  const { data, isLoading, error, refetch, dataUpdatedAt } = useEspnScores(sport, q ?? {});

  const games = [...(data?.games ?? [])].sort((a, b) => {
    // My team first, then live games, then by start time.
    const mine = (g: typeof a) => (isMine(g, team?.abbr) ? 0 : 1);
    const live = (g: typeof a) => (isLiveE(g) ? 0 : 1);
    return mine(a) - mine(b) || live(a) - live(b) || a.date.localeCompare(b.date);
  });
  const liveCount = games.filter(isLiveE).length;

  // NFL: step through the weeks in the league calendar. Others: step by day.
  let title = '…';
  let prev: ScoreQuery | undefined;
  let next: ScoreQuery | undefined;
  if (data && cfg.scoresBy === 'week' && data.week) {
    const cal: CalendarEntry[] = data.calendar;
    const i = cal.findIndex((e) => e.seasonType === data.week!.seasonType && e.week === data.week!.number);
    const cur = cal[i];
    title = cur ? cur.label : `Week ${data.week.number}`;
    const to = (e?: CalendarEntry) => (e ? { week: e.week, seasonType: e.seasonType } : undefined);
    prev = to(cal[i - 1]);
    next = to(cal[i + 1]);
  } else if (data) {
    const day = data.day ?? q?.date ?? fromDate(new Date());
    title = dateOf(toDate(day).toISOString(), { weekday: 'long', month: 'short', day: 'numeric' });
    prev = { date: addDays(day, -1) };
    next = { date: addDays(day, 1) };
  }

  return (
    <Screen onRefresh={refetch}>
      <View style={[styles.nav, { backgroundColor: c.card, borderColor: c.border }]}>
        <Pressable hitSlop={12} disabled={!prev} onPress={() => prev && setQ(prev)} accessibilityLabel={cfg.scoresBy === 'week' ? 'Previous week' : 'Previous day'}>
          <Icon name={I.back} color={prev ? c.accent : c.border} />
        </Pressable>
        <Pressable onPress={() => setQ(undefined)} style={{ alignItems: 'center' }}>
          <Txt weight="800" size={16}>
            {title}
          </Txt>
          {q ? (
            <Txt size={11} accent weight="700">
              {cfg.scoresBy === 'week' ? 'TAP FOR THIS WEEK' : 'TAP FOR TODAY'}
            </Txt>
          ) : null}
        </Pressable>
        <Pressable hitSlop={12} disabled={!next} onPress={() => next && setQ(next)} accessibilityLabel={cfg.scoresBy === 'week' ? 'Next week' : 'Next day'}>
          <Icon name={I.chevron} color={next ? c.accent : c.border} />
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
      {data && !games.length ? <Empty>No {cfg.league} games {cfg.scoresBy === 'week' ? 'this week' : 'on this day'}.</Empty> : null}
      {games.map((g) => (
        <LeagueScoreCard key={g.id} game={g} highlight={team?.abbr} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
});
