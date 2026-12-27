import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { t, type PlayerLanding } from '@/api/nhl';
import { usePlayer } from '@/api/queries';
import { Card, ErrorState, I, Icon, Loading, PlayerAvatar, PressRow, Screen, StatBox, TeamBadge, Txt } from '@/components/ui';
import { getTeam } from '@/constants/teams';
import { mix, readableOn } from '@/lib/color';
import { age, dateOf, height, mmss, seasonLabel, signed, svPct, toiSeconds } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function HockeyPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, isLoading, error, refetch } = usePlayer(id);
  const { favoritePlayers, toggleFavoritePlayer, colors: c } = useTeamTheme();
  if (isLoading) return <Loading label="Loading player" />;
  if (error || !p) return <ErrorState error={error} onRetry={refetch} />;

  const fav = favoritePlayers.includes(p.playerId);
  const goalie = p.position === 'G';

  return (
    <Screen onRefresh={refetch}>
      <Stack.Screen
        options={{
          title: `${t(p.firstName)} ${t(p.lastName)}`,
          headerRight: () => (
            <Pressable onPress={() => toggleFavoritePlayer(p.playerId)} hitSlop={10} accessibilityLabel="Favorite player">
              <Icon name={fav ? I.star : I.starEmpty} size={22} color={c.onPrimary} />
            </Pressable>
          ),
        }}
      />
      <Hero p={p} />
      <SeasonStats p={p} goalie={goalie} />
      <Bio p={p} />
      <LastFive p={p} goalie={goalie} />
      <Career p={p} goalie={goalie} />
    </Screen>
  );
}

function Hero({ p }: { p: PlayerLanding }) {
  const team = getTeam('nhl', p.currentTeamAbbrev);
  const primary = team?.primary ?? '#333333';
  const end = mix(primary, team?.secondary ?? '#666666', 0.5);
  const fg = readableOn(mix(primary, end, 0.5));
  return (
    <LinearGradient colors={[primary, end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <PlayerAvatar id={p.playerId} name={`${t(p.firstName)} ${t(p.lastName)}`} number={p.sweaterNumber} teamAbbr={p.currentTeamAbbrev} size={96} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={14} color={fg} weight="700" style={{ opacity: 0.85 }}>
          #{p.sweaterNumber ?? '–'} · {positionName(p.position)}
        </Txt>
        <Txt size={24} weight="900" color={fg}>
          {t(p.firstName)}
          {'\n'}
          {t(p.lastName)}
        </Txt>
        {p.currentTeamAbbrev ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TeamBadge abbr={p.currentTeamAbbrev} size={22} plate />
            <Txt size={13} color={fg} weight="700">
              {t(p.fullTeamName)}
            </Txt>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

const positionName = (pos: string) => ({ C: 'Center', L: 'Left Wing', R: 'Right Wing', D: 'Defense', G: 'Goalie' })[pos] ?? pos;

function SeasonStats({ p, goalie }: { p: PlayerLanding; goalie: boolean }) {
  const s = p.featuredStats?.regularSeason?.subSeason;
  const career = p.featuredStats?.regularSeason?.career;
  if (!s) return null;
  const boxes: [string, string | number][] = goalie
    ? [
        ['GP', s.gamesPlayed],
        ['W', s.wins ?? 0],
        ['SV%', svPct(s.savePctg)],
        ['GAA', s.goalsAgainstAvg?.toFixed(2) ?? '–'],
        ['SO', s.shutouts ?? 0],
      ]
    : [
        ['GP', s.gamesPlayed],
        ['G', s.goals ?? 0],
        ['A', s.assists ?? 0],
        ['P', s.points ?? 0],
        ['+/-', signed(s.plusMinus ?? 0)],
      ];
  return (
    <Card title={`${seasonLabel(p.featuredStats!.season)} regular season`}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {boxes.map(([l, v]) => (
          <StatBox key={l} label={l} value={v} />
        ))}
      </View>
      {!goalie && s.gamesPlayed ? (
        <Txt size={13} muted>
          {((s.points ?? 0) / s.gamesPlayed).toFixed(2)} pts/game · {s.powerPlayPoints ?? 0} PPP · {s.shots ?? 0} shots
          {s.shootingPctg != null ? ` · ${(s.shootingPctg * 100).toFixed(1)}% shooting` : ''}
        </Txt>
      ) : null}
      {career ? (
        <Txt size={13} muted>
          Career:{' '}
          {goalie
            ? `${career.gamesPlayed} GP · ${career.wins ?? 0} W · ${svPct(career.savePctg)} SV% · ${career.shutouts ?? 0} SO`
            : `${career.gamesPlayed} GP · ${career.goals ?? 0} G · ${career.assists ?? 0} A · ${career.points ?? 0} P`}
        </Txt>
      ) : null}
    </Card>
  );
}

function Bio({ p }: { p: PlayerLanding }) {
  const rows: [string, string][] = [
    ['Age', `${age(p.birthDate)} (born ${dateOf(`${p.birthDate}T12:00:00`, { month: 'short', day: 'numeric', year: 'numeric' })})`],
    ['Birthplace', [t(p.birthCity), t(p.birthStateProvince), p.birthCountry].filter(Boolean).join(', ')],
    ['Size', `${height(p.heightInInches)} · ${p.weightInPounds} lb`],
    [p.position === 'G' ? 'Catches' : 'Shoots', p.shootsCatches],
    ['Draft', p.draftDetails ? `${p.draftDetails.year} ${p.draftDetails.teamAbbrev} · Round ${p.draftDetails.round}, #${p.draftDetails.overallPick} overall` : 'Undrafted'],
  ];
  return (
    <Card title="Bio">
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', gap: 12 }}>
          <Txt muted style={{ width: 90 }}>
            {k}
          </Txt>
          <Txt style={{ flex: 1 }} weight="600">
            {v}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

function LastFive({ p, goalie }: { p: PlayerLanding; goalie: boolean }) {
  const games = p.last5Games ?? [];
  if (!games.length) return null;
  return (
    <Card title="Last 5 games">
      {games.map((g) => (
        <PressRow key={g.gameId} onPress={() => router.push(`/game/${g.gameId}`)}>
          <Txt size={13} muted style={{ width: 54 }}>
            {dateOf(`${g.gameDate}T12:00:00`, { month: 'short', day: 'numeric' })}
          </Txt>
          <Txt muted size={13} style={{ width: 18 }}>
            {g.homeRoadFlag === 'H' ? 'vs' : '@'}
          </Txt>
          <TeamBadge abbr={g.opponentAbbrev} size={22} />
          <Txt weight="700" style={{ flex: 1 }}>
            {g.opponentAbbrev}
          </Txt>
          <Txt mono size={13}>
            {goalie
              ? `${g.decision ?? '–'} · ${svPct(g.savePctg)} · ${g.goalsAgainst ?? 0} GA`
              : `${g.goals ?? 0}G ${g.assists ?? 0}A · ${signed(g.plusMinus ?? 0)} · ${g.toi ? mmss(toiSeconds(g.toi)) : '–'}`}
          </Txt>
        </PressRow>
      ))}
    </Card>
  );
}

function Career({ p, goalie }: { p: PlayerLanding; goalie: boolean }) {
  const c = useColors();
  const seasons = (p.seasonTotals ?? []).filter((s) => s.gameTypeId === 2).reverse().slice(0, 12);
  if (!seasons.length) return null;
  const head = goalie ? ['GP', 'W', 'SV%', 'GAA'] : ['GP', 'G', 'A', 'P'];
  return (
    <Card title="Season by season">
      <View style={styles.tRow}>
        <Txt size={11} muted weight="700" style={{ flex: 1 }}>
          SEASON · TEAM
        </Txt>
        {head.map((h) => (
          <Txt key={h} size={11} muted weight="700" center style={styles.col}>
            {h}
          </Txt>
        ))}
      </View>
      {seasons.map((s, i) => (
        <View key={`${s.season}-${i}`} style={styles.tRow}>
          <View style={{ flex: 1 }}>
            <Txt size={13} weight="600">
              {seasonLabel(s.season)}
            </Txt>
            <Txt size={11} color={s.leagueAbbrev === 'NHL' ? c.accent : c.muted} numberOfLines={1}>
              {s.leagueAbbrev} · {t(s.teamName)}
            </Txt>
          </View>
          {(goalie
            ? [s.gamesPlayed, s.wins ?? '–', svPct(s.savePctg), s.goalsAgainstAvg?.toFixed(2) ?? '–']
            : [s.gamesPlayed, s.goals ?? 0, s.assists ?? 0, s.points ?? 0]
          ).map((v, j) => (
            <Txt key={j} size={13} mono center style={styles.col} weight={j === 3 ? '800' : '400'}>
              {v}
            </Txt>
          ))}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  col: { width: 46 },
});
