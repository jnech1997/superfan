import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isFinalE, isLiveE, isUpcomingE, type EGame, type StandingRow } from '@/api/espn';
import {
  useEspnLeaders,
  useEspnRoster,
  useEspnSchedule,
  useEspnStandings,
  useEspnSummary,
  useEspnTeamInfo,
  useInjuries,
  useNews,
} from '@/api/queries';
import { Countdown } from '@/components/game';
import { LeagueOddsCard, LeagueReminderBell, LeagueScoreCard, LeagueStandingsTable, opponentOfE, resultForE, byWinPct } from '@/components/league';
import { Card, Empty, ErrorState, I, Loading, PlayerAvatar, PressRow, ResultBadge, Screen, TeamBadge, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { getTeam, type Team } from '@/constants/teams';
import { mix, readableOn } from '@/lib/color';
import { dateOf, relativeTime, timeOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function LeagueHome() {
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

function useMyStanding(team: Team) {
  const { data } = useEspnStandings(team.sport);
  for (const conf of data ?? []) {
    for (const div of conf.divisions) {
      const row = div.rows.find((r) => r.teamId === team.espnId);
      if (row) return { row, div, conf };
    }
  }
  return undefined;
}

function Hero({ team }: { team: Team }) {
  const c = useColors();
  const { data: info } = useEspnTeamInfo(team.sport, team.espnId);
  const mine = useMyStanding(team);
  const s = mine?.row.stats;
  const end = mix(team.primary, '#000000', 0.4);
  const fg = readableOn(mix(team.primary, end, 0.5));
  const diffKey = team.sport === 'nba' ? 'differential' : 'pointDifferential';
  const diff = s?.[diffKey]?.display ?? s?.differential?.display;
  const stats: [string, string][] = s
    ? [
        ['Streak', s.streak?.display ?? '–'],
        team.sport === 'nfl' ? ['Div', s.divisionRecord?.display ?? '–'] : ['Last 10', s['Last Ten Games']?.display ?? '–'],
        [team.sport === 'mlb' ? 'Run diff' : 'Pt diff', diff ?? '–'],
        ['Win %', s.winPercent?.display ?? '–'],
      ]
    : [];

  return (
    <LinearGradient colors={[team.primary, end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={[styles.heroStripe, { backgroundColor: team.secondary }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <TeamBadge abbr={team.abbr} size={68} plate />
        <View style={{ flex: 1 }}>
          <Txt size={22} weight="900" color={fg}>
            {team.name}
          </Txt>
          {info?.record || s ? (
            <>
              <Txt size={15} weight="700" color={fg} mono>
                {info?.record ?? s?.overall?.display}
              </Txt>
              {info?.standingSummary ? (
                <Txt size={13} color={fg} style={{ opacity: 0.85 }}>
                  {info.standingSummary}
                </Txt>
              ) : null}
            </>
          ) : (
            <Txt size={13} color={fg}>
              Loading record…
            </Txt>
          )}
        </View>
      </View>
      {stats.length ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          {stats.map(([l, v]) => (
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
  const { data, isLoading, error, refetch } = useEspnSchedule(team.sport, team.espnId);
  const games = data ?? [];
  const live = games.find(isLiveE);
  // The schedule feed updates slowly. The game summary has the live score and polls every 15 s.
  const { data: liveDetail } = useEspnSummary(team.sport, live?.id);
  if (isLoading) return <Loading label="Loading schedule" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const next = games.find(isUpcomingE);
  const last = [...games].reverse().find(isFinalE);

  return (
    <>
      {live ? (
        <Card title="Live now" icon={I.scores}>
          <LeagueScoreCard game={liveDetail?.game ?? live} highlight={team.abbr} />
          <Txt size={12} muted>
            Updates every 15 seconds. Tap for the box score.
          </Txt>
        </Card>
      ) : null}
      {next && !live ? <NextGame game={next} team={team} /> : null}
      {last ? (
        <Card
          title="Last game"
          right={(() => {
            const r = resultForE(last, team.abbr);
            return r ? <ResultBadge r={r} /> : null;
          })()}>
          <LeagueScoreCard game={last} highlight={team.abbr} />
        </Card>
      ) : null}
      {!live && !next && !last ? (
        <Card>
          <Empty>No games on the schedule right now.</Empty>
        </Card>
      ) : null}
      {next && live ? (
        <PressRow onPress={() => router.push(`/game/${next.id}`)} style={[styles.inline, { backgroundColor: c.card, borderColor: c.border }]}>
          <Txt muted size={13}>
            Next:
          </Txt>
          <Txt weight="700">{matchupText(next, team)}</Txt>
          <Txt muted size={13}>
            {dateOf(next.date)}
          </Txt>
        </PressRow>
      ) : null}
    </>
  );
}

function matchupText(g: EGame, team: Team) {
  const { opp, home } = opponentOfE(g, team.abbr);
  return `${home ? 'vs' : '@'} ${getTeam(team.sport, opp.abbr)?.short ?? opp.short}`;
}

function NextGame({ game, team }: { game: EGame; team: Team }) {
  const { opp, home } = opponentOfE(game, team.abbr);
  const isToday = new Date(game.date).toDateString() === new Date().toDateString();
  // Read the clock once per mount. Render must stay pure.
  const [now] = useState(() => Date.now());
  const soon = new Date(game.date).getTime() - now < 2 * 86400000;
  // Odds are only in the game summary. Load it only when the game is close.
  const { data: summary } = useEspnSummary(team.sport, soon ? game.id : undefined);
  const tv = game.broadcasts.slice(0, 3).join(' · ');
  return (
    <>
      <Card title={isToday ? `${SPORTS[team.sport].emoji} Game day` : 'Next game'} right={<LeagueReminderBell game={game} />}>
        <PressRow onPress={() => router.push(`/game/${game.id}`)}>
          <TeamBadge abbr={team.abbr} size={44} />
          <Txt size={16} muted weight="700">
            {home ? 'vs' : '@'}
          </Txt>
          <TeamBadge abbr={opp.abbr} size={44} />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <Txt size={17} weight="800">
              {getTeam(team.sport, opp.abbr)?.name ?? opp.name}
            </Txt>
            <Txt muted size={13}>
              {dateOf(game.date)} · {timeOf(game.date)}
            </Txt>
            <Txt muted size={12} numberOfLines={1}>
              {game.venue ?? ''}
              {tv ? ` · ${tv}` : ''}
            </Txt>
          </View>
        </PressRow>
        <Countdown to={game.date} />
      </Card>
      {soon ? <LeagueOddsCard game={game} odds={summary?.odds} /> : null}
    </>
  );
}

function FormGuide({ team }: { team: Team }) {
  const { data } = useEspnSchedule(team.sport, team.espnId);
  const recent = (data ?? []).filter(isFinalE).slice(-10);
  if (!recent.length) return null;
  return (
    <Card title={`Form · last ${recent.length}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {recent.map((g) => {
          const r = resultForE(g, team.abbr);
          const { opp } = opponentOfE(g, team.abbr);
          return (
            <View key={g.id} style={{ alignItems: 'center', gap: 4 }}>
              {r ? <ResultBadge r={r} /> : null}
              <Txt size={9} muted weight="700">
                {opp.abbr}
              </Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function Leaders({ team }: { team: Team }) {
  const { data } = useEspnLeaders(team.sport, team.espnId);
  const roster = useEspnRoster(team.sport, team.espnId);
  const wanted = SPORTS[team.sport].leaders;
  const names = new Map((roster.data ?? []).flatMap((g) => g.players).map((p) => [p.id, p]));
  const rows = wanted.flatMap((w) => {
    const l = data?.find((x) => x.category === w.name);
    return l ? [{ ...l, label: w.label }] : [];
  });
  if (!rows.length) return null;
  return (
    <Card title="Team leaders" icon={I.trophy}>
      {rows.map((l) => {
        const p = names.get(l.athleteId);
        const name = p?.displayName ?? 'Player';
        return (
          <PressRow key={l.category} onPress={() => router.push(`/player/${l.athleteId}`)}>
            <PlayerAvatar id={l.athleteId} name={name} teamAbbr={team.abbr} size={38} />
            <View style={{ flex: 1 }}>
              <Txt weight="700">{name}</Txt>
              <Txt muted size={12}>
                {l.label}
                {p?.position ? ` · ${p.position.abbreviation}` : ''}
              </Txt>
            </View>
            <Txt size={20} weight="800" accent mono>
              {l.displayValue}
            </Txt>
          </PressRow>
        );
      })}
    </Card>
  );
}

function DivisionCard({ team }: { team: Team }) {
  const mine = useMyStanding(team);
  if (!mine) return null;
  const rows: StandingRow[] = [...mine.div.rows].sort(byWinPct);
  return (
    <Card title={mine.div.name}>
      <LeagueStandingsTable sport={team.sport} rows={rows} highlight={team.abbr} />
      <PressRow onPress={() => router.push('/standings')}>
        <Txt accent weight="700">
          Full standings & playoff picture
        </Txt>
      </PressRow>
    </Card>
  );
}

function InjurySummary({ team }: { team: Team }) {
  const { data } = useInjuries(team.sport, team.espnId);
  if (!data?.length) return null;
  return (
    <Card title={`Injuries (${data.length})`} icon={I.injury}>
      {data.slice(0, 4).map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Txt weight="600" style={{ flex: 1 }} numberOfLines={1}>
            {i.athlete.displayName}
            {i.athlete.position?.abbreviation ? <Txt muted size={13}> · {i.athlete.position.abbreviation}</Txt> : null}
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
  const { data } = useNews(team.sport, team.espnId);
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
