/**
 * Shared UI for the ESPN-based sports (NFL, NBA, MLB).
 * Shows only facts: scores, stats, standings, odds numbers. No article text.
 */
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { isFinalE, isLiveE, isUpcomingE, type EGame, type PickOdds, type StandingRow } from '@/api/espn';
import { SPORTS, type Sport, type StandingsCol } from '@/constants/sports';
import { getTeam } from '@/constants/teams';
import { dateOf, timeOf } from '@/lib/format';
import { fmtAmerican, impliedProb } from '@/lib/odds';
import type { ReminderGame } from '@/lib/reminders';
import { useColors } from '@/theme/team-theme';

import { ReminderToggle } from './game';
import { Card, I, LiveDot, TeamBadge, Txt } from './ui';

// ---------- Helpers ----------
export const espnReminder = (g: EGame): ReminderGame => ({
  id: Number(g.id),
  sport: g.sport,
  startTimeUTC: g.date,
  label: `${g.away.short} @ ${g.home.short}`,
});

export function statusText(g: EGame): string {
  if (/postponed|canceled|cancelled|suspended|delayed/i.test(g.statusName)) return g.detail || g.statusName.replace('STATUS_', '');
  if (isUpcomingE(g)) {
    const today = new Date(g.date).toDateString() === new Date().toDateString();
    return today ? timeOf(g.date) : `${dateOf(g.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${timeOf(g.date)}`;
  }
  return g.detail;
}

export function opponentOfE(g: EGame, abbr: string) {
  const home = g.home.abbr === abbr;
  return { opp: home ? g.away : g.home, us: home ? g.home : g.away, home };
}

export type ResultE = 'W' | 'L' | 'T' | 'OTL';

export function resultForE(g: EGame, abbr: string): ResultE | undefined {
  if (!isFinalE(g)) return undefined;
  const { us, opp } = opponentOfE(g, abbr);
  if (us.winner || (us.score ?? 0) > (opp.score ?? 0)) return 'W';
  if ((us.score ?? 0) === (opp.score ?? 0)) return 'T';
  return 'L';
}

export const isMine = (g: EGame, abbr?: string) => !!abbr && (g.home.abbr === abbr || g.away.abbr === abbr);

export const espnGameUrl = (sport: Sport, id: string) => `https://www.espn.com/${sport}/game/_/gameId/${id}`;

export const SEASON_TYPE: Record<number, string> = { 1: 'Preseason', 2: '', 3: 'Postseason' };

// ---------- Score card ----------
export function LeagueScoreCard({ game, highlight }: { game: EGame; highlight?: string }) {
  const c = useColors();
  const live = isLiveE(game);
  const done = isFinalE(game);
  const showScore = live || done;
  const mine = isMine(game, highlight);

  const line = (s: 'away' | 'home') => {
    const tm = game[s];
    const other = game[s === 'away' ? 'home' : 'away'];
    const winning = showScore && (tm.score ?? 0) > (other.score ?? 0);
    return (
      <View style={styles.teamLine}>
        <TeamBadge abbr={tm.abbr} size={28} />
        <Txt size={16} weight={winning ? '800' : '600'} style={{ flex: 1 }} numberOfLines={1}>
          {getTeam(game.sport, tm.abbr)?.short ?? tm.short}
        </Txt>
        {!showScore && tm.record ? (
          <Txt size={12} muted mono>
            {tm.record}
          </Txt>
        ) : null}
        {showScore ? (
          <Txt size={22} weight="800" mono style={{ minWidth: 34, textAlign: 'right' }} muted={done && !winning}>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          {live ? <LiveDot /> : null}
          <Txt size={12} weight="800" color={live ? c.live : c.muted} numberOfLines={1}>
            {statusText(game).toUpperCase()}
          </Txt>
        </View>
        <Txt size={12} muted numberOfLines={1} style={{ flexShrink: 1 }}>
          {game.broadcasts.slice(0, 3).join(' · ')}
        </Txt>
      </View>
      {line('away')}
      {line('home')}
    </Pressable>
  );
}

export function LeagueReminderBell({ game }: { game: EGame }) {
  if (!isUpcomingE(game)) return null;
  return <ReminderToggle game={espnReminder(game)} />;
}

// ---------- Odds ----------
export function LeagueOddsCard({ game, odds }: { game: EGame; odds?: PickOdds }) {
  const c = useColors();
  const away = game.away.abbr;
  const home = game.home.abbr;
  // Show nothing until there are numbers to show.
  if (!odds || (odds.home.moneyLine == null && odds.spread == null && odds.overUnder == null)) return null;

  const spreadName = game.sport === 'mlb' ? 'Run line' : 'Spread';
  const ml = odds.home.moneyLine != null && odds.away.moneyLine != null ? odds : undefined;
  let pAway: number | undefined;
  if (ml) {
    const a = impliedProb(ml.away.moneyLine!);
    const h = impliedProb(ml.home.moneyLine!);
    pAway = a / (a + h);
  }
  // ESPN gives the spread from the home team's side.
  const homeSpread = odds.spread;
  const fmtSpread = (v?: number) => (v == null ? '–' : v > 0 ? `+${v}` : `${v}`);

  return (
    <Card title="Betting odds" icon={I.trophy} right={<Txt size={11} muted>{odds.provider}</Txt>}>
      <View style={{ gap: 10 }}>
        {pAway != null ? (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={13} weight="700">
                {away} {(pAway * 100).toFixed(0)}%
              </Txt>
              <Txt size={12} muted>
                Implied win chance
              </Txt>
              <Txt size={13} weight="700">
                {((1 - pAway) * 100).toFixed(0)}% {home}
              </Txt>
            </View>
            <View style={[styles.bar, { backgroundColor: getTeam(game.sport, home)?.primary ?? c.muted }]}>
              <View style={{ width: `${pAway * 100}%`, backgroundColor: getTeam(game.sport, away)?.primary ?? c.text, height: '100%' }} />
            </View>
          </View>
        ) : null}
        <View style={styles.oddsGrid}>
          <View style={{ flex: 1.2 }} />
          {['Money', spreadName].map((h) => (
            <Txt key={h} size={11} muted weight="700" style={{ flex: 1 }} center>
              {h.toUpperCase()}
            </Txt>
          ))}
        </View>
        {(
          [
            [away, odds.away, homeSpread != null ? -homeSpread : undefined],
            [home, odds.home, homeSpread],
          ] as const
        ).map(([abbr, s, sp]) => (
          <View key={abbr} style={styles.oddsGrid}>
            <View style={{ flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TeamBadge abbr={abbr} size={20} />
              <Txt weight="700">{abbr}</Txt>
            </View>
            <Txt mono center style={{ flex: 1 }} weight="700">
              {fmtAmerican(s.moneyLine)}
            </Txt>
            <Txt mono center style={{ flex: 1 }}>
              {sp != null ? `${fmtSpread(sp)}${s.spreadOdds != null ? ` (${fmtAmerican(s.spreadOdds)})` : ''}` : '–'}
            </Txt>
          </View>
        ))}
        {odds.overUnder != null ? (
          <Txt size={13} muted>
            Total {odds.overUnder}: Over {fmtAmerican(odds.overOdds)} · Under {fmtAmerican(odds.underOdds)}
          </Txt>
        ) : null}
        <Txt size={11} muted>
          For information only. Implied chances have the bookmaker margin removed.
        </Txt>
      </View>
    </Card>
  );
}

// ---------- Standings ----------
export function LeagueStandingsTable({
  sport,
  rows,
  highlight,
  cutAfter,
  rank,
}: {
  sport: Sport;
  rows: StandingRow[];
  highlight?: string;
  /** Draw a playoff cut line after this row index. */
  cutAfter?: number;
  /** Rank shown in the first column. Defaults to the row position. */
  rank?: (r: StandingRow, i: number) => string | number;
}) {
  const c = useColors();
  const cols: StandingsCol[] = SPORTS[sport].standingsCols;
  return (
    <View>
      <View style={styles.row}>
        <Txt size={11} muted weight="700" style={{ flex: 1 }}>
          TEAM
        </Txt>
        {cols.map((col) => (
          <Txt key={col.label} size={11} muted weight="700" style={{ width: col.w }} center>
            {col.label}
          </Txt>
        ))}
      </View>
      {rows.map((r, i) => {
        const mine = r.abbr === highlight;
        const clinch = r.stats.clincher?.display;
        return (
          <View key={r.teamId}>
            <View style={[styles.row, mine && { backgroundColor: c.cardAlt, borderRadius: 8 }]}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Txt size={12} muted mono style={{ width: 18 }}>
                  {rank ? rank(r, i) : i + 1}
                </Txt>
                <TeamBadge abbr={r.abbr} size={20} />
                <Txt size={14} weight={mine ? '800' : '600'} accent={mine}>
                  {r.abbr}
                </Txt>
                {clinch ? (
                  <Txt size={10} muted weight="700">
                    {clinch}
                  </Txt>
                ) : null}
              </View>
              {cols.map((col) => (
                <Txt key={col.label} size={13} mono center style={{ width: col.w }} weight={col.bold ? '800' : '400'}>
                  {r.stats[col.stat]?.display ?? '–'}
                </Txt>
              ))}
            </View>
            {cutAfter === i ? <View style={[styles.cut, { borderColor: c.accent }]} /> : null}
          </View>
        );
      })}
    </View>
  );
}

/** Sort key: win percentage, then wins. */
export const byWinPct = (a: StandingRow, b: StandingRow) =>
  (b.stats.winPercent?.value ?? 0) - (a.stats.winPercent?.value ?? 0) || (b.stats.wins?.value ?? 0) - (a.stats.wins?.value ?? 0);

export const bySeed = (a: StandingRow, b: StandingRow) => {
  const sa = a.stats.playoffSeed?.value || 99;
  const sb = b.stats.playoffSeed?.value || 99;
  return sa - sb || byWinPct(a, b);
};

// ---------- Generic stat table ----------
/**
 * A table of labeled stat columns. Scrolls sideways when there are many columns.
 * Rows can be tapped (for example, to open a player).
 */
export function StatTableView({
  labels,
  rows,
  nameWidth = 130,
  colWidth = 44,
  bold,
}: {
  labels: string[];
  rows: { key: string; name: string; sub?: string; stats: string[]; onPress?: () => void; strong?: boolean }[];
  nameWidth?: number;
  colWidth?: number;
  /** Column label to show in bold. */
  bold?: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View>
        <View style={styles.tRow}>
          <Txt size={11} muted weight="700" style={{ width: nameWidth }}>
            {' '}
          </Txt>
          {labels.map((l, i) => (
            <Txt key={`${l}-${i}`} size={11} muted weight="800" center style={{ width: colWidth }}>
              {l}
            </Txt>
          ))}
        </View>
        {rows.map((r) => (
          <Pressable key={r.key} disabled={!r.onPress} onPress={r.onPress} style={({ pressed }) => [styles.tRow, { opacity: pressed ? 0.6 : 1 }]}>
            <View style={{ width: nameWidth }}>
              <Txt size={13} weight={r.strong ? '700' : '600'} numberOfLines={1}>
                {r.name}
              </Txt>
              {r.sub ? (
                <Txt size={10} muted numberOfLines={1}>
                  {r.sub}
                </Txt>
              ) : null}
            </View>
            {r.stats.map((v, i) => (
              <Txt key={i} size={13} mono center style={{ width: colWidth }} weight={labels[i] === bold ? '800' : '400'}>
                {v}
              </Txt>
            ))}
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scoreCard: { borderRadius: 16, padding: 12, gap: 8 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  teamLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row' },
  oddsGrid: { flexDirection: 'row', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4 },
  cut: { borderTopWidth: 1.5, borderStyle: 'dashed', marginVertical: 2 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
});
