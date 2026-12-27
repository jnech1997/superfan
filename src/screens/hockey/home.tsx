import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { fullName, isFinal, isLive, isUpcoming, t, type Game } from '@/api/nhl';
import { useClubStats, useGameLanding, useInjuries, useNews, useSchedule, useStandings } from '@/api/queries';
import { broadcasts, Countdown, OddsCard, ReminderBell, ScoreCard } from '@/components/game';
import { StandingsTable } from '@/components/standings-table';
import {
  Card,
  Divider,
  Empty,
  ErrorState,
  I,
  Loading,
  PlayerAvatar,
  PressRow,
  ResultBadge,
  Screen,
  StatBox,
  TeamBadge,
  Txt,
} from '@/components/ui';
import { getTeam, type Team } from '@/constants/teams';
import { mix, readableOn } from '@/lib/color';
import { dateOf, opponentOf, ordinal, relativeTime, resultFor, svPct, timeOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function HockeyHome() {
  const { team } = useTeamTheme();
  const qc = useQueryClient();
  if (!team) return null;
  return (
    <Screen onRefresh={() => qc.refetchQueries({ type: 'active' })}>
      <Hero team={team} />
      <GameDay team={team} />
      <FormGuide team={team} />
      <Leaders team={team} />
      <DivisionCard team={team} />
      <InjurySummary team={team} />
      <TopNews team={team} />
    </Screen>
  );
}

function Hero({ team }: { team: Team }) {
  const c = useColors();
  const { data } = useStandings();
  const s = data?.standings.find((x) => t(x.teamAbbrev) === team.abbr);
  // Fade the primary color into a darker shade. The secondary color is the stripe at the bottom.
  const end = mix(team.primary, '#000000', 0.4);
  const fg = readableOn(mix(team.primary, end, 0.5));
  return (
    <LinearGradient colors={[team.primary, end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={[styles.heroStripe, { backgroundColor: team.secondary }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <TeamBadge abbr={team.abbr} size={68} plate />
        <View style={{ flex: 1 }}>
          <Txt size={22} weight="900" color={fg}>
            {team.name}
          </Txt>
          {s ? (
            <>
              <Txt size={15} weight="700" color={fg} mono>
                {s.wins}-{s.losses}-{s.otLosses} · {s.points} PTS
              </Txt>
              <Txt size={13} color={fg} style={{ opacity: 0.85 }}>
                {ordinal(s.divisionSequence)} in {s.divisionName} · {ordinal(s.leagueSequence)} in NHL
              </Txt>
            </>
          ) : (
            <Txt size={13} color={fg}>
              Loading record…
            </Txt>
          )}
        </View>
      </View>
      {s ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          {[
            ['Streak', s.streakCode ? `${s.streakCode}${s.streakCount}` : '–'],
            ['Last 10', `${s.l10Wins}-${s.l10Losses}-${s.l10OtLosses}`],
            ['Goal diff', s.goalDifferential > 0 ? `+${s.goalDifferential}` : `${s.goalDifferential}`],
            ['Pts %', s.pointPctg.toFixed(3).replace(/^0/, '')],
          ].map(([l, v]) => (
            <View key={l} style={[styles.heroStat, { backgroundColor: c.dark ? '#00000040' : '#ffffff30' }]}>
              <Txt size={16} weight="800" color={fg} mono>
                {v}
              </Txt>
              <Txt size={10} weight="700" color={fg} style={{ opacity: 0.8 }}>
                {l.toUpperCase()}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
    </LinearGradient>
  );
}

function GameDay({ team }: { team: Team }) {
  const c = useColors();
  const { data, isLoading, error, refetch } = useSchedule(team.abbr);
  const games = data?.games ?? [];
  const live = games.find((g) => isLive(g.gameState));
  // The schedule feed has no game clock. The game-center feed has it and polls every 15 s.
  const { data: liveDetail } = useGameLanding(live?.id);
  if (isLoading) return <Loading label="Loading schedule" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const next = games.find((g) => isUpcoming(g.gameState));
  const last = [...games].reverse().find((g) => isFinal(g.gameState));

  return (
    <>
      {live ? (
        <Card title="Live now" icon={I.scores}>
          <ScoreCard game={liveDetail ?? live} highlight={team.abbr} />
          <Txt size={12} muted>
            Updates every 15 seconds. Tap for goals, highlights, and box score.
          </Txt>
        </Card>
      ) : null}
      {next && !live ? <NextGame game={next} team={team} /> : null}
      {last ? (
        <Card title="Last game" right={(() => { const r = resultFor(last, team.abbr); return r ? <ResultBadge r={r} /> : null; })()}>
          <ScoreCard game={last} highlight={team.abbr} />
        </Card>
      ) : null}
      {!live && !next && !last ? (
        <Card>
          <Empty>No games on the schedule right now.</Empty>
        </Card>
      ) : null}
      {next && live ? (
        <PressRow onPress={() => router.push(`/game/${next.id}`)} style={[styles.inline, { backgroundColor: c.card, borderColor: c.border }]}>
          <Txt muted size={13}>Next:</Txt>
          <Txt weight="700">{matchupText(next, team.abbr)}</Txt>
          <Txt muted size={13}>{dateOf(next.startTimeUTC)}</Txt>
        </PressRow>
      ) : null}
    </>
  );
}

function matchupText(g: Game, abbr: string) {
  const { opp, home } = opponentOf(g, abbr);
  return `${home ? 'vs' : '@'} ${getTeam('nhl', opp.abbrev)?.short ?? opp.abbrev}`;
}

function NextGame({ game, team }: { game: Game; team: Team }) {
  const { opp, home } = opponentOf(game, team.abbr);
  const isToday = new Date(game.startTimeUTC).toDateString() === new Date().toDateString();
  const tv = broadcasts(game);
  return (
    <>
      <Card title={isToday ? '🏒 Game day' : 'Next game'} right={<ReminderBell game={game} />}>
        <PressRow onPress={() => router.push(`/game/${game.id}`)}>
          <TeamBadge abbr={team.abbr} size={44} />
          <Txt size={16} muted weight="700">
            {home ? 'vs' : '@'}
          </Txt>
          <TeamBadge abbr={opp.abbrev} size={44} />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <Txt size={17} weight="800">
              {getTeam('nhl', opp.abbrev)?.name ?? opp.abbrev}
            </Txt>
            <Txt muted size={13}>
              {dateOf(game.startTimeUTC)} · {timeOf(game.startTimeUTC)}
            </Txt>
            <Txt muted size={12} numberOfLines={1}>
              {t(game.venue)}
              {tv ? ` · ${tv}` : ''}
            </Txt>
          </View>
        </PressRow>
        <Countdown to={game.startTimeUTC} />
      </Card>
      <OddsCard game={game} />
    </>
  );
}

function FormGuide({ team }: { team: Team }) {
  const { data } = useSchedule(team.abbr);
  const recent = (data?.games ?? []).filter((g) => isFinal(g.gameState) && g.gameType === 2).slice(-10);
  if (!recent.length) return null;
  return (
    <Card title="Form · last 10">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {recent.map((g) => {
          const r = resultFor(g, team.abbr);
          const { opp } = opponentOf(g, team.abbr);
          return (
            <View key={g.id} style={{ alignItems: 'center', gap: 4 }}>
              {r ? <ResultBadge r={r} /> : null}
              <Txt size={9} muted weight="700">
                {opp.abbrev}
              </Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function Leaders({ team }: { team: Team }) {
  const { data } = useClubStats(team.abbr);
  if (!data?.skaters.length) return null;
  const top = (k: 'points' | 'goals' | 'assists') => [...data.skaters].sort((a, b) => b[k] - a[k])[0];
  const goalie = [...data.goalies].sort((a, b) => b.gamesPlayed - a.gamesPlayed)[0];
  const rows = [
    { label: 'Points', p: top('points'), v: top('points').points },
    { label: 'Goals', p: top('goals'), v: top('goals').goals },
    { label: 'Assists', p: top('assists'), v: top('assists').assists },
  ];
  return (
    <Card title="Team leaders" icon={I.trophy}>
      {rows.map(({ label, p, v }) => (
        <PressRow key={label} onPress={() => router.push(`/player/${p.playerId}`)}>
          <PlayerAvatar id={p.playerId} name={fullName(p)} teamAbbr={team.abbr} size={38} />
          <View style={{ flex: 1 }}>
            <Txt weight="700">{fullName(p)}</Txt>
            <Txt muted size={12}>
              {label}
            </Txt>
          </View>
          <Txt size={22} weight="800" accent mono>
            {v}
          </Txt>
        </PressRow>
      ))}
      {goalie ? (
        <>
          <Divider />
          <PressRow onPress={() => router.push(`/player/${goalie.playerId}`)}>
            <PlayerAvatar id={goalie.playerId} name={fullName(goalie)} teamAbbr={team.abbr} size={38} />
            <View style={{ flex: 1 }}>
              <Txt weight="700">{fullName(goalie)}</Txt>
              <Txt muted size={12}>
                Goalie · {goalie.wins}-{goalie.losses}-{goalie.overtimeLosses}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <StatBox label="SV%" value={svPct(goalie.savePercentage)} />
              <StatBox label="GAA" value={goalie.goalsAgainstAverage.toFixed(2)} />
            </View>
          </PressRow>
        </>
      ) : null}
    </Card>
  );
}

function DivisionCard({ team }: { team: Team }) {
  const { data } = useStandings();
  if (!data) return null;
  const mine = data.standings.find((s) => t(s.teamAbbrev) === team.abbr);
  if (!mine) return null;
  const rows = data.standings.filter((s) => s.divisionAbbrev === mine.divisionAbbrev).sort((a, b) => a.divisionSequence - b.divisionSequence);
  return (
    <Card title={`${mine.divisionName} division`}>
      <StandingsTable rows={rows} highlight={team.abbr} rankKey="divisionSequence" />
      <PressRow onPress={() => router.push('/standings')}>
        <Txt accent weight="700">
          Full standings & playoff picture
        </Txt>
      </PressRow>
    </Card>
  );
}

function InjurySummary({ team }: { team: Team }) {
  const { data } = useInjuries('nhl', team.espnId);
  if (!data?.length) return null;
  return (
    <Card title={`Injuries (${data.length})`} icon={I.injury}>
      {data.slice(0, 4).map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Txt weight="600" style={{ flex: 1 }} numberOfLines={1}>
            {i.athlete.displayName}
            {i.details?.type ? <Txt muted size={13}> · {i.details.type}</Txt> : null}
          </Txt>
          <Txt muted size={13}>
            {i.status}
          </Txt>
        </View>
      ))}
      <PressRow onPress={() => router.push({ pathname: '/team', params: { tab: 'injuries' } })}>
        <Txt accent weight="700">
          Full injury report
        </Txt>
      </PressRow>
    </Card>
  );
}

function TopNews({ team }: { team: Team }) {
  const { data } = useNews('nhl', team.espnId);
  const items = (data ?? []).filter((a) => a.type !== 'Media').slice(0, 3);
  if (!items.length) return null;
  return (
    <Card title="Latest news" icon={I.news}>
      {items.map((a) => (
        <PressRow key={a.id} onPress={() => router.push('/news')}>
          <View style={{ flex: 1 }}>
            <Txt weight="700" numberOfLines={2}>
              {a.headline}
            </Txt>
            <Txt muted size={12}>
              {relativeTime(a.published)}
            </Txt>
          </View>
        </PressRow>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 16, paddingBottom: 22, overflow: 'hidden' },
  heroStripe: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 6 },
  heroStat: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  inline: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
});
