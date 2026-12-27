import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { isFinal, isLive, isUpcoming, t, type Game, type PartnerOdds } from '@/api/nhl';
import { useOdds } from '@/api/queries';
import { getTeam } from '@/constants/teams';
import { gameStatus } from '@/lib/format';
import { fmtAmerican, parseOdds } from '@/lib/odds';
import * as reminders from '@/lib/reminders';
import { useColors, useTeamTheme } from '@/theme/team-theme';

import { Card, I, Icon, LiveDot, Txt, TeamBadge } from './ui';

// ---------- Score card (one game, both teams) ----------
export function ScoreCard({ game, highlight }: { game: Game; highlight?: string }) {
  const c = useColors();
  const live = isLive(game.gameState);
  const done = isFinal(game.gameState);
  const showScore = live || done;
  const mine = highlight && (game.homeTeam.abbrev === highlight || game.awayTeam.abbrev === highlight);

  const line = (side: 'awayTeam' | 'homeTeam') => {
    const tm = game[side];
    const other = game[side === 'awayTeam' ? 'homeTeam' : 'awayTeam'];
    const winning = showScore && (tm.score ?? 0) > (other.score ?? 0);
    return (
      <View style={styles.teamLine}>
        <TeamBadge abbr={tm.abbrev} size={28} />
        <Txt size={16} weight={winning ? '800' : '600'} style={{ flex: 1 }} numberOfLines={1}>
          {getTeam('nhl', tm.abbrev)?.short ?? (t(tm.commonName ?? tm.name) || tm.abbrev)}
        </Txt>
        {showScore && tm.sog != null ? (
          <Txt size={12} muted mono>
            {tm.sog} SOG
          </Txt>
        ) : null}
        {showScore ? (
          <Txt size={22} weight="800" mono style={{ minWidth: 28, textAlign: 'right' }} muted={done && !winning}>
            {tm.score ?? 0}
          </Txt>
        ) : null}
      </View>
    );
  };

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        router.push(`/game/${game.id}`);
      }}
      style={({ pressed }) => [
        styles.scoreCard,
        { backgroundColor: c.card, borderColor: mine ? c.accent : c.border, borderWidth: mine ? 1.5 : StyleSheet.hairlineWidth, opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={styles.statusRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {live ? <LiveDot /> : null}
          <Txt size={12} weight="800" color={live ? c.live : c.muted}>
            {gameStatus(game).toUpperCase()}
          </Txt>
        </View>
        <Txt size={12} muted numberOfLines={1} style={{ flexShrink: 1 }}>
          {broadcasts(game)}
        </Txt>
      </View>
      {line('awayTeam')}
      {line('homeTeam')}
    </Pressable>
  );
}

export function broadcasts(g: Game, country?: string) {
  return (g.tvBroadcasts ?? [])
    .filter((b) => !country || b.countryCode === country)
    .map((b) => b.network)
    .slice(0, 3)
    .join(' · ');
}

// ---------- Countdown ----------
export function Countdown({ to }: { to: string }) {
  const c = useColors();
  const target = new Date(to).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const parts: [number, string][] = d > 0 ? [[d, 'days'], [h, 'hrs'], [m, 'min']] : [[h, 'hrs'], [m, 'min'], [s, 'sec']];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {parts.map(([v, l]) => (
        <View key={l} style={[styles.cdBox, { backgroundColor: c.cardAlt }]}>
          <Txt size={22} weight="800" mono>
            {String(v).padStart(2, '0')}
          </Txt>
          <Txt size={10} muted weight="700">
            {l.toUpperCase()}
          </Txt>
        </View>
      ))}
    </View>
  );
}

// ---------- Odds ----------
export function findOdds(odds: PartnerOdds | undefined, gameId: number) {
  const g = odds?.games.find((x) => x.gameId === gameId);
  return g ? parseOdds(g) : undefined;
}

export function OddsCard({ game }: { game: Game }) {
  const c = useColors();
  const { data } = useOdds();
  const odds = findOdds(data, game.id);
  const away = game.awayTeam.abbrev;
  const home = game.homeTeam.abbrev;

  // Lines post on game day. Show nothing until there are numbers to show.
  if (!data || !odds || (odds.home.moneyline == null && !odds.home.puckLine && !odds.total)) return null;

  return (
    <Card title="Betting odds" icon={I.trophy} right={<Txt size={11} muted>{data.bettingPartner.name}</Txt>}>
      <View style={{ gap: 10 }}>
        {odds.away.implied != null && odds.home.implied != null ? (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={13} weight="700">
                {away} {(odds.away.implied * 100).toFixed(0)}%
              </Txt>
              <Txt size={12} muted>
                Implied win chance
              </Txt>
              <Txt size={13} weight="700">
                {(odds.home.implied * 100).toFixed(0)}% {home}
              </Txt>
            </View>
            <View style={[styles.bar, { backgroundColor: getTeam('nhl', home)?.primary ?? c.muted }]}>
              <View style={{ width: `${odds.away.implied * 100}%`, backgroundColor: getTeam('nhl', away)?.primary ?? c.text, height: '100%' }} />
            </View>
          </View>
        ) : null}
        <View style={styles.oddsGrid}>
          <View style={{ flex: 1.2 }} />
          {['Money', 'Puck line'].map((h) => (
            <Txt key={h} size={11} muted weight="700" style={{ flex: 1 }} center>
              {h.toUpperCase()}
            </Txt>
          ))}
        </View>
        {(
          [
            [away, odds.away],
            [home, odds.home],
          ] as const
        ).map(([abbr, s]) => (
          <View key={abbr} style={styles.oddsGrid}>
            <View style={{ flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TeamBadge abbr={abbr} size={20} />
              <Txt weight="700">{abbr}</Txt>
            </View>
            <Txt mono center style={{ flex: 1 }} weight="700">
              {fmtAmerican(s.moneyline)}
            </Txt>
            <Txt mono center style={{ flex: 1 }}>
              {s.puckLine ? `${s.puckLine.line} (${fmtAmerican(s.puckLine.price)})` : '–'}
            </Txt>
          </View>
        ))}
        {odds.total ? (
          <Txt size={13} muted>
            Total {odds.total.line}: Over {fmtAmerican(odds.total.over)} · Under {fmtAmerican(odds.total.under)}
          </Txt>
        ) : null}
        <Txt size={11} muted>
          For information only. Implied chances have the bookmaker margin removed.
        </Txt>
      </View>
    </Card>
  );
}

// ---------- Reminders ----------
export function useReminders() {
  return useQuery({ queryKey: ['reminders'], queryFn: reminders.scheduledGameIds, staleTime: Infinity });
}

/** NHL game wrapper. */
export function ReminderBell({ game }: { game: Game }) {
  if (!isUpcoming(game.gameState)) return null;
  return <ReminderToggle game={reminders.nhlReminder(game)} />;
}

/** Bell for any sport's upcoming game. */
export function ReminderToggle({ game }: { game: reminders.ReminderGame }) {
  const c = useColors();
  const qc = useQueryClient();
  const { data: ids } = useReminders();
  const on = ids?.has(game.id) ?? false;

  const toggle = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (on) {
        await reminders.cancelReminder(game.id);
      } else {
        if (!(await reminders.ensurePermission())) {
          Alert.alert('Notifications are off', 'Turn on notifications for this app in Settings to get game reminders.');
          return;
        }
        if (!(await reminders.scheduleReminder(game))) {
          Alert.alert('Too late', `This game starts in less than ${reminders.REMINDER_MINUTES} minutes.`);
          return;
        }
      }
    } finally {
      qc.invalidateQueries({ queryKey: ['reminders'] });
    }
  };

  return (
    <Pressable onPress={toggle} hitSlop={10} accessibilityLabel={on ? 'Cancel reminder' : 'Remind me'}>
      <Icon name={on ? I.bellOn : I.bell} size={20} color={on ? c.accent : c.muted} />
    </Pressable>
  );
}

export function useMyTeam() {
  const { team } = useTeamTheme();
  return team;
}

const styles = StyleSheet.create({
  scoreCard: { borderRadius: 16, padding: 12, gap: 8 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  teamLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cdBox: { borderRadius: 10, paddingVertical: 8, minWidth: 58, alignItems: 'center' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row' },
  oddsGrid: { flexDirection: 'row', alignItems: 'center' },
});
