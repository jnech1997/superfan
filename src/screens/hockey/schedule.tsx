import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { isFinal, isLive, isUpcoming, type Game } from '@/api/nhl';
import { useSchedule } from '@/api/queries';
import { broadcasts, ReminderBell, useReminders } from '@/components/game';
import { Card, Empty, ErrorState, LiveDot, Loading, PressRow, ResultBadge, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { getTeam } from '@/constants/teams';
import { dateOf, gameStatus, opponentOf, resultFor, timeOf } from '@/lib/format';
import * as reminders from '@/lib/reminders';
import { useColors, useTeamTheme } from '@/theme/team-theme';

const GAME_TYPE: Record<number, string> = { 1: 'Preseason', 2: '', 3: 'Playoffs' };

export function HockeySchedule() {
  const { team } = useTeamTheme();
  const c = useColors();
  const qc = useQueryClient();
  const [view, setView] = useState<'upcoming' | 'results'>('upcoming');
  const { data, isLoading, error, refetch } = useSchedule(team?.abbr);
  const { data: reminderIds } = useReminders();
  if (!team) return null;

  const games = data?.games ?? [];
  const upcoming = games.filter((g) => isUpcoming(g.gameState) || isLive(g.gameState));
  const results = games.filter((g) => isFinal(g.gameState)).reverse();
  const list = view === 'upcoming' ? upcoming : results;
  const allOn = upcoming.length > 0 && upcoming.filter((g) => isUpcoming(g.gameState)).every((g) => reminderIds?.has(g.id));

  const toggleAll = async () => {
    if (allOn) {
      await reminders.cancelAll();
    } else {
      if (!(await reminders.ensurePermission())) {
        Alert.alert('Notifications are off', 'Turn on notifications for this app in Settings to get game reminders.');
        return;
      }
      const n = await reminders.scheduleAll(upcoming.filter((g) => isUpcoming(g.gameState)).map(reminders.nhlReminder));
      Alert.alert('Reminders set', `You get a notification 30 minutes before puck drop for ${n} more game${n === 1 ? '' : 's'}.`);
    }
    qc.invalidateQueries({ queryKey: ['reminders'] });
  };

  // Group by month.
  const groups = new Map<string, Game[]>();
  for (const g of list) {
    const k = dateOf(g.startTimeUTC, { month: 'long', year: 'numeric' });
    groups.set(k, [...(groups.get(k) ?? []), g]);
  }

  return (
    <Screen onRefresh={refetch}>
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { value: 'results', label: `Results (${results.length})` },
        ]}
      />
      {view === 'upcoming' && upcoming.length ? (
        <Pressable onPress={toggleAll} style={[styles.allBtn, { backgroundColor: allOn ? c.cardAlt : c.primary }]}>
          <Txt weight="700" color={allOn ? c.text : c.onPrimary}>
            {allOn ? 'Turn off all game reminders' : '🔔 Remind me before every game'}
          </Txt>
        </Pressable>
      ) : null}
      {isLoading ? <Loading /> : null}
      {error ? <ErrorState error={error} onRetry={refetch} /> : null}
      {data && !list.length ? <Empty>{view === 'upcoming' ? 'No upcoming games.' : 'No results yet this season.'}</Empty> : null}

      {[...groups.entries()].map(([month, gs]) => (
        <Card key={month} title={month}>
          {gs.map((g) => (
            <ScheduleRow key={g.id} game={g} abbr={team.abbr} />
          ))}
        </Card>
      ))}
    </Screen>
  );
}

function ScheduleRow({ game, abbr }: { game: Game; abbr: string }) {
  const c = useColors();
  const { opp, us, home } = opponentOf(game, abbr);
  const r = resultFor(game, abbr);
  const live = isLive(game.gameState);
  const type = GAME_TYPE[game.gameType];
  return (
    <PressRow onPress={() => router.push(`/game/${game.id}`)} chevron={false}>
      <View style={{ width: 44, alignItems: 'center' }}>
        <Txt size={11} muted weight="700">
          {dateOf(game.startTimeUTC, { weekday: 'short' }).toUpperCase()}
        </Txt>
        <Txt size={18} weight="800" mono>
          {new Date(game.startTimeUTC).getDate()}
        </Txt>
      </View>
      <Txt muted weight="700" style={{ width: 20 }}>
        {home ? 'vs' : '@'}
      </Txt>
      <TeamBadge abbr={opp.abbrev} size={30} />
      <View style={{ flex: 1 }}>
        <Txt weight="700" numberOfLines={1}>
          {getTeam('nhl', opp.abbrev)?.short ?? opp.abbrev}
          {type ? <Txt size={12} muted> · {type}</Txt> : null}
        </Txt>
        <Txt size={12} muted numberOfLines={1}>
          {isUpcoming(game.gameState) ? `${timeOf(game.startTimeUTC)} · ${broadcasts(game) || 'TBD'}` : gameStatus(game)}
        </Txt>
      </View>
      {live ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <LiveDot />
          <Txt weight="800" mono color={c.live}>
            {us.score}-{opp.score}
          </Txt>
        </View>
      ) : r ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt weight="800" mono>
            {us.score}-{opp.score}
          </Txt>
          <ResultBadge r={r} />
        </View>
      ) : (
        <ReminderBell game={game} />
      )}
    </PressRow>
  );
}

const styles = StyleSheet.create({
  allBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});
