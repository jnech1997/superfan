import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isFinal, isLive, isUpcoming, t, type BoxSkater, type GameLanding, type RightRail } from '@/api/nhl';
import { useBoxscore, useGameLanding, useRightRail } from '@/api/queries';
import { broadcasts, Countdown, OddsCard, ReminderBell } from '@/components/game';
import { Card, Divider, Empty, ErrorState, I, Icon, LinkButton, LiveDot, Loading, openLink, PlayerAvatar, PressRow, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { getTeam } from '@/constants/teams';
import { dateOf, gameStatus, periodLabel, timeOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function HockeyGameCenter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: g, isLoading, error, refetch } = useGameLanding(id);
  const live = isLive(g?.gameState);
  const rail = useRightRail(id, live);
  const started = !!g && !isUpcoming(g.gameState);

  if (isLoading) return <Loading label="Loading game" />;
  if (error || !g) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <Screen onRefresh={() => Promise.all([refetch(), rail.refetch()])}>
      <Stack.Screen options={{ title: `${g.awayTeam.abbrev} @ ${g.homeTeam.abbrev}` }} />
      <Scoreboard g={g} />
      {isUpcoming(g.gameState) ? <Pregame g={g} /> : null}
      {started ? (
        <>
          <Linescore g={g} rail={rail.data} />
          <Goals g={g} />
          <ThreeStars g={g} />
          <TeamStats g={g} rail={rail.data} />
          <BoxScore id={id} g={g} live={live} />
          <Penalties g={g} />
        </>
      ) : null}
      {live ? <OddsCard game={g} /> : null}
      <SeasonSeries g={g} rail={rail.data} />
      <LinkButton label="Open on NHL.com" url={`https://www.nhl.com/gamecenter/${g.id}`} icon={I.link} />
    </Screen>
  );
}

function Scoreboard({ g }: { g: GameLanding }) {
  const c = useColors();
  const live = isLive(g.gameState);
  const showScore = !isUpcoming(g.gameState);
  const side = (tm: GameLanding['awayTeam']) => (
    <View style={{ alignItems: 'center', flex: 1, gap: 4 }}>
      <TeamBadge abbr={tm.abbrev} size={64} />
      <Txt weight="800">{getTeam('nhl', tm.abbrev)?.short ?? tm.abbrev}</Txt>
      {showScore && tm.sog != null ? (
        <Txt size={12} muted>
          {tm.sog} shots
        </Txt>
      ) : null}
    </View>
  );
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {side(g.awayTeam)}
        <View style={{ alignItems: 'center', minWidth: 120, gap: 4 }}>
          {showScore ? (
            <Txt size={44} weight="900" mono>
              {g.awayTeam.score ?? 0} – {g.homeTeam.score ?? 0}
            </Txt>
          ) : (
            <Txt size={22} weight="800">
              {timeOf(g.startTimeUTC)}
            </Txt>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {live ? <LiveDot /> : null}
            <Txt size={13} weight="800" color={live ? c.live : c.muted}>
              {gameStatus(g).toUpperCase()}
            </Txt>
          </View>
        </View>
        {side(g.homeTeam)}
      </View>
      <Divider />
      <Txt size={12} muted center>
        {dateOf(g.startTimeUTC, { weekday: 'long', month: 'long', day: 'numeric' })} · {t(g.venue)}
      </Txt>
      {broadcasts(g) ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <Icon name={I.tv} size={14} color={c.muted} />
          <Txt size={12} muted>
            {broadcasts(g)}
          </Txt>
        </View>
      ) : null}
      {live ? (
        <Txt size={11} muted center>
          Live · updates every 15 seconds
        </Txt>
      ) : null}
    </Card>
  );
}

function Pregame({ g }: { g: GameLanding }) {
  return (
    <>
      <Card title="Puck drop in" right={<ReminderBell game={g} />}>
        <Countdown to={g.startTimeUTC} />
      </Card>
      <OddsCard game={g} />
      {g.ticketsLink ? <LinkButton label="Buy tickets" url={g.ticketsLink} icon={I.ticket} /> : null}
    </>
  );
}

function Linescore({ g, rail }: { g: GameLanding; rail?: RightRail }) {
  const ls = rail?.linescore;
  if (!ls?.byPeriod?.length) return null;
  return (
    <Card title="By period">
      <View style={styles.lsRow}>
        <View style={{ flex: 1 }} />
        {ls.byPeriod.map((p) => (
          <Txt key={p.periodDescriptor.number} size={12} muted weight="700" style={styles.lsCol} center>
            {periodLabel(p.periodDescriptor)}
          </Txt>
        ))}
        <Txt size={12} muted weight="800" style={styles.lsCol} center>
          T
        </Txt>
      </View>
      {(['away', 'home'] as const).map((s) => (
        <View key={s} style={styles.lsRow}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TeamBadge abbr={g[`${s}Team`].abbrev} size={20} />
            <Txt weight="700">{g[`${s}Team`].abbrev}</Txt>
          </View>
          {ls.byPeriod.map((p) => (
            <Txt key={p.periodDescriptor.number} mono style={styles.lsCol} center>
              {p[s]}
            </Txt>
          ))}
          <Txt mono weight="800" style={styles.lsCol} center>
            {ls.totals[s]}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

function Goals({ g }: { g: GameLanding }) {
  const c = useColors();
  const periods = g.summary?.scoring ?? [];
  const any = periods.some((p) => p.goals.length);
  return (
    <Card title="Scoring" icon={I.scores}>
      {!any ? <Empty>No goals yet.</Empty> : null}
      {periods
        .filter((p) => p.goals.length)
        .map((p) => (
          <View key={p.periodDescriptor.number} style={{ gap: 6 }}>
            <Txt size={12} weight="800" muted>
              {periodLabel(p.periodDescriptor)} PERIOD
            </Txt>
            {p.goals.map((goal) => (
              <PressRow
                key={goal.eventId}
                chevron={false}
                onPress={() => (goal.highlightClipSharingUrl ? openLink(goal.highlightClipSharingUrl) : router.push(`/player/${goal.playerId}`))}>
                <PlayerAvatar id={goal.playerId} name={`${t(goal.firstName)} ${t(goal.lastName)}`.trim() || t(goal.name)} teamAbbr={t(goal.teamAbbrev)} size={36} />
                <View style={{ flex: 1 }}>
                  <Txt weight="700">
                    {t(goal.name)} ({goal.goalsToDate}){' '}
                    {goal.strength !== 'ev' ? <Txt size={11} weight="800" accent>{goal.strength.toUpperCase()}</Txt> : null}
                    {goal.goalModifier === 'empty-net' ? <Txt size={11} weight="800" muted> EN</Txt> : null}
                  </Txt>
                  <Txt size={12} muted numberOfLines={2}>
                    {goal.assists.length ? goal.assists.map((a) => `${t(a.name)} (${a.assistsToDate})`).join(', ') : 'Unassisted'}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt mono weight="800">
                    {goal.awayScore}-{goal.homeScore}
                  </Txt>
                  <Txt size={11} muted mono>
                    {goal.timeInPeriod}
                  </Txt>
                </View>
                {goal.highlightClipSharingUrl ? <Icon name={I.play} size={20} color={c.accent} /> : null}
              </PressRow>
            ))}
          </View>
        ))}
      {any ? (
        <Txt size={11} muted>
          Tap a goal with ▶ to watch the highlight.
        </Txt>
      ) : null}
    </Card>
  );
}

function ThreeStars({ g }: { g: GameLanding }) {
  const stars = g.summary?.threeStars ?? [];
  if (!stars.length) return null;
  return (
    <Card title="Three stars">
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {stars.map((s) => (
          <Pressable key={s.star} onPress={() => router.push(`/player/${s.playerId}`)} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
            <Txt size={16}>{'★'.repeat(s.star)}</Txt>
            <PlayerAvatar id={s.playerId} name={t(s.name)} number={s.sweaterNo} teamAbbr={s.teamAbbrev} size={52} />
            <Txt size={13} weight="700" center numberOfLines={1}>
              {t(s.name)}
            </Txt>
            <Txt size={11} muted>
              {s.teamAbbrev} ·{' '}
              {s.position === 'G' ? `${s.savePctg?.toFixed(3).replace(/^0/, '') ?? ''} SV%` : `${s.goals ?? 0}G ${s.assists ?? 0}A`}
            </Txt>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const STAT_LABEL: Record<string, string> = {
  sog: 'Shots',
  faceoffWinningPctg: 'Faceoff %',
  powerPlay: 'Power play',
  pim: 'Penalty min',
  hits: 'Hits',
  blockedShots: 'Blocked shots',
  giveaways: 'Giveaways',
  takeaways: 'Takeaways',
};

function TeamStats({ g, rail }: { g: GameLanding; rail?: RightRail }) {
  const c = useColors();
  const stats = (rail?.teamGameStats ?? []).filter((s) => STAT_LABEL[s.category]);
  if (!stats.length) return null;
  const awayColor = getTeam('nhl', g.awayTeam.abbrev)?.primary ?? c.muted;
  const homeColor = getTeam('nhl', g.homeTeam.abbrev)?.primary ?? c.text;
  const show = (v: number | string, cat: string) => (cat === 'faceoffWinningPctg' && typeof v === 'number' ? `${Math.round(v * 100)}%` : String(v));
  const num = (v: number | string) => (typeof v === 'number' ? v : parseFloat(String(v).split('/')[0]) || 0);
  return (
    <Card title="Team stats">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <TeamBadge abbr={g.awayTeam.abbrev} size={22} />
        <TeamBadge abbr={g.homeTeam.abbrev} size={22} />
      </View>
      {stats.map((s) => {
        const a = num(s.awayValue);
        const h = num(s.homeValue);
        const share = a + h > 0 ? a / (a + h) : 0.5;
        return (
          <View key={s.category} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt mono weight="700">
                {show(s.awayValue, s.category)}
              </Txt>
              <Txt size={12} muted>
                {STAT_LABEL[s.category]}
              </Txt>
              <Txt mono weight="700">
                {show(s.homeValue, s.category)}
              </Txt>
            </View>
            <View style={[styles.bar, { backgroundColor: homeColor }]}>
              <View style={{ width: `${share * 100}%`, backgroundColor: awayColor }} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function BoxScore({ id, g, live }: { id: string; g: GameLanding; live: boolean }) {
  const { team } = useTeamTheme();
  const { data } = useBoxscore(id, live);
  const [side, setSide] = useState<'awayTeam' | 'homeTeam'>(g.homeTeam.abbrev === team?.abbr ? 'homeTeam' : 'awayTeam');
  const box = data?.playerByGameStats?.[side];
  if (!box) return null;
  const skaters: BoxSkater[] = [...box.forwards, ...box.defense].sort((a, b) => b.points - a.points || b.sog - a.sog);
  const cols: [string, (p: BoxSkater) => string | number][] = [
    ['G', (p) => p.goals],
    ['A', (p) => p.assists],
    ['+/-', (p) => (p.plusMinus > 0 ? `+${p.plusMinus}` : p.plusMinus)],
    ['SOG', (p) => p.sog],
    ['HIT', (p) => p.hits],
    ['TOI', (p) => p.toi],
  ];
  return (
    <Card title="Box score">
      <Segmented
        value={side}
        onChange={setSide}
        options={[
          { value: 'awayTeam', label: g.awayTeam.abbrev },
          { value: 'homeTeam', label: g.homeTeam.abbrev },
        ]}
      />
      <View style={styles.bxRow}>
        <Txt size={11} muted weight="700" style={{ flex: 1 }}>
          SKATER
        </Txt>
        {cols.map(([h]) => (
          <Txt key={h} size={11} muted weight="700" center style={h === 'TOI' ? styles.bxWide : styles.bxCol}>
            {h}
          </Txt>
        ))}
      </View>
      {skaters.map((p) => (
        <Pressable key={p.playerId} onPress={() => router.push(`/player/${p.playerId}`)} style={styles.bxRow}>
          <Txt size={13} style={{ flex: 1 }} numberOfLines={1} weight={p.points ? '700' : '400'}>
            <Txt size={11} muted>
              {p.sweaterNumber}{' '}
            </Txt>
            {t(p.name)}
          </Txt>
          {cols.map(([h, f]) => (
            <Txt key={h} size={13} mono center style={h === 'TOI' ? styles.bxWide : styles.bxCol}>
              {f(p)}
            </Txt>
          ))}
        </Pressable>
      ))}
      <Divider />
      {box.goalies.map((gl) => (
        <Pressable key={gl.playerId} onPress={() => router.push(`/player/${gl.playerId}`)} style={styles.bxRow}>
          <Txt size={13} style={{ flex: 1 }} weight="700">
            🥅 {t(gl.name)} {gl.decision ? `(${gl.decision})` : ''}
          </Txt>
          <Txt size={13} mono>
            {gl.saveShotsAgainst ?? '–'} · {gl.savePctg != null ? gl.savePctg.toFixed(3).replace(/^0/, '') : '–'} · {gl.toi}
          </Txt>
        </Pressable>
      ))}
    </Card>
  );
}

function Penalties({ g }: { g: GameLanding }) {
  const periods = (g.summary?.penalties ?? []).filter((p) => p.penalties.length);
  if (!periods.length) return null;
  return (
    <Card title="Penalties">
      {periods.map((p) => (
        <View key={p.periodDescriptor.number} style={{ gap: 4 }}>
          <Txt size={12} weight="800" muted>
            {periodLabel(p.periodDescriptor)}
          </Txt>
          {p.penalties.map((pen, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TeamBadge abbr={t(pen.teamAbbrev)} size={18} />
              <Txt size={13} style={{ flex: 1 }} numberOfLines={1}>
                {pen.committedByPlayer ? `${t(pen.committedByPlayer.firstName)[0]}. ${t(pen.committedByPlayer.lastName)}` : 'Bench'} ·{' '}
                {pen.descKey.replace(/-/g, ' ')}
              </Txt>
              <Txt size={12} muted mono>
                {pen.duration}:00 @ {pen.timeInPeriod}
              </Txt>
            </View>
          ))}
        </View>
      ))}
    </Card>
  );
}

function SeasonSeries({ g, rail }: { g: GameLanding; rail?: RightRail }) {
  const series = rail?.seasonSeries ?? [];
  if (series.length < 2) return null;
  const w = rail?.seasonSeriesWins;
  return (
    <Card
      title="Season series"
      right={
        w ? (
          <Txt size={12} weight="700" muted>
            {g.awayTeam.abbrev} {w.awayTeamWins} – {w.homeTeamWins} {g.homeTeam.abbrev}
          </Txt>
        ) : null
      }>
      {series.map((s) => (
        <PressRow key={s.id} onPress={() => s.id !== g.id && router.push(`/game/${s.id}`)} chevron={s.id !== g.id}>
          <Txt size={13} muted style={{ width: 80 }}>
            {dateOf(s.startTimeUTC, { month: 'short', day: 'numeric' })}
          </Txt>
          <Txt weight="700" style={{ flex: 1 }}>
            {s.awayTeam.abbrev} @ {s.homeTeam.abbrev}
          </Txt>
          <Txt mono weight="700">
            {isFinal(s.gameState) || isLive(s.gameState) ? `${s.awayTeam.score}-${s.homeTeam.score}` : timeOf(s.startTimeUTC)}
          </Txt>
          {s.id === g.id ? <Txt size={11} accent weight="800">THIS GAME</Txt> : null}
        </PressRow>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  lsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  lsCol: { width: 36 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
  bxRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  bxCol: { width: 32 },
  bxWide: { width: 48 },
});
