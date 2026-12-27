import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { isFinalE, isLiveE, isUpcomingE, type EGame } from '@/api/espn';
import { useEspnSchedule } from '@/api/queries';
import { useReminders } from '@/components/game';
import { espnReminder, LeagueReminderBell, opponentOfE, resultForE, SEASON_TYPE, statusText } from '@/components/league';
import { Card, Empty, ErrorState, LiveDot, Loading, PressRow, ResultBadge, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { getTeam, type Team } from '@/constants/teams';
import { dateOf, timeOf } from '@/lib/format';
import * as reminders from '@/lib/reminders';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function LeagueSchedule() {
  const { team } = useTeamTheme();
  const c = useColors();
  const qc = useQueryClient();
  const [view, setView] = useState<'upcoming' | 'results'>('upcoming');
  const { data, isLoading, error, refetch } = useEspnSchedule(team?.sport ?? 'nfl', team?.espnId);
  const { data: reminderIds } = useReminders();
  if (!team) return null;
  const cfg = SPORTS[team.sport];

  const games = data ?? [];
  const upcoming = games.filter((g) => isUpcomingE(g) || isLiveE(g));
  const results = games.filter(isFinalE).reverse();
  const list = view === 'upcoming' ? upcoming : results;
  const future = upcoming.filter(isUpcomingE);
  const allOn = future.length > 0 && future.every((g) => reminderIds?.has(Number(g.id)));

  const toggleAll = async () => {
    if (allOn) {
      await reminders.cancelAll();
    } else {
      if (!(await reminders.ensurePermission())) {
        Alert.alert('Notifications are off', 'Turn on notifications for this app in Settings to get game reminders.');
        return;
      }
      const n = await reminders.scheduleAll(future.map(espnReminder));
      Alert.alert(
        'Reminders set',
        `You get a notification ${reminders.REMINDER_MINUTES} minutes before ${cfg.start.toLowerCase()} for ${n} more game${n === 1 ? '' : 's'}.`,
      );
    }
    qc.invalidateQueries({ queryKey: ['reminders'] });
  };

  // Group by month.
  const groups = new Map<string, EGame[]>();
  for (const g of list) {
    const k = dateOf(g.date, { month: 'long', year: 'numeric' });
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
      {view === 'upcoming' && future.length ? (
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
            <ScheduleRow key={g.id} game={g} team={team} />
          ))}
        </Card>
      ))}
    </Screen>
  );
}

function ScheduleRow({ game, team }: { game: EGame; team: Team }) {
  const c = useColors();
  const { opp, us, home } = opponentOfE(game, team.abbr);
  const r = resultForE(game, team.abbr);
  const live = isLiveE(game);
  const type = game.seasonType ? SEASON_TYPE[game.seasonType] : '';
  const week = team.sport === 'nfl' && game.week ? `Wk ${game.week}` : '';
  return (
    <PressRow onPress={() => router.push(`/game/${game.id}`)} chevron={false}>
      <View style={{ width: 44, alignItems: 'center' }}>
        <Txt size={11} muted weight="700">
          {dateOf(game.date, { weekday: 'short' }).toUpperCase()}
        </Txt>
        <Txt size={18} weight="800" mono>
          {new Date(game.date).getDate()}
        </Txt>
      </View>
      <Txt muted weight="700" style={{ width: 20 }}>
        {home ? 'vs' : '@'}
      </Txt>
      <TeamBadge abbr={opp.abbr} size={30} />
      <View style={{ flex: 1 }}>
        <Txt weight="700" numberOfLines={1}>
          {getTeam(team.sport, opp.abbr)?.short ?? opp.short}
          {type || week ? <Txt size={12} muted> · {[week, type].filter(Boolean).join(' · ')}</Txt> : null}
        </Txt>
        <Txt size={12} muted numberOfLines={1}>
          {isUpcomingE(game) ? `${timeOf(game.date)} · ${game.broadcasts.slice(0, 2).join(' · ') || 'TBD'}` : statusText(game)}
        </Txt>
      </View>
      {live ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <LiveDot />
          <Txt weight="800" mono color={c.live}>
            {us.score ?? 0}-{opp.score ?? 0}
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
        <LeagueReminderBell game={game} />
      )}
    </PressRow>
  );
}

const styles = StyleSheet.create({
  allBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});
