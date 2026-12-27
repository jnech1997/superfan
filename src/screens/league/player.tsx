import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AthleteDetail } from '@/api/espn';
import { useEspnAthlete } from '@/api/queries';
import { StatTableView } from '@/components/league';
import { Card, ErrorState, I, Icon, Loading, PlayerAvatar, PressRow, Screen, TeamBadge, Txt } from '@/components/ui';
import { getTeam } from '@/constants/teams';
import { mix, readableOn } from '@/lib/color';
import { dateOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function LeaguePlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sport, favoritePlayers, toggleFavoritePlayer, colors: c } = useTeamTheme();
  const { data, isLoading, error, refetch } = useEspnAthlete(sport, id);
  if (isLoading) return <Loading label="Loading player" />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const fav = favoritePlayers.includes(Number(data.athlete.id));

  return (
    <Screen onRefresh={refetch}>
      <Stack.Screen
        options={{
          title: data.athlete.displayName,
          headerRight: () => (
            <Pressable onPress={() => toggleFavoritePlayer(Number(data.athlete.id))} hitSlop={10} accessibilityLabel="Favorite player">
              <Icon name={fav ? I.star : I.starEmpty} size={22} color={c.onPrimary} />
            </Pressable>
          ),
        }}
      />
      <Hero d={data} />
      <SeasonStats d={data} />
      <Bio d={data} />
      <Recent d={data} />
      <Career d={data} />
    </Screen>
  );
}

function Hero({ d }: { d: AthleteDetail }) {
  const { sport } = useTeamTheme();
  const a = d.athlete;
  const team = getTeam(sport, a.team?.abbreviation);
  const primary = team?.primary ?? '#333333';
  const end = mix(primary, team?.secondary ?? '#666666', 0.5);
  const fg = readableOn(mix(primary, end, 0.5));
  const jersey = a.jersey ? Number(a.jersey) : undefined;
  return (
    <LinearGradient colors={[primary, end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <PlayerAvatar id={a.id} name={a.displayName} number={Number.isFinite(jersey) ? jersey : undefined} teamAbbr={a.team?.abbreviation} size={96} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={14} color={fg} weight="700" style={{ opacity: 0.85 }}>
          #{a.jersey ?? '–'} · {a.position ?? ''}
        </Txt>
        <Txt size={24} weight="900" color={fg}>
          {a.firstName && a.lastName ? `${a.firstName}\n${a.lastName}` : a.displayName}
        </Txt>
        {a.team ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TeamBadge abbr={a.team.abbreviation} size={22} plate />
            <Txt size={13} color={fg} weight="700">
              {a.team.displayName}
            </Txt>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

function SeasonStats({ d }: { d: AthleteDetail }) {
  const s = d.summary;
  if (!s) return null;
  return (
    <Card title="Season and career">
      <StatTableView labels={s.labels} nameWidth={110} rows={s.rows.map((r) => ({ key: r.label, name: r.label, stats: r.stats, strong: true }))} />
    </Card>
  );
}

function Bio({ d }: { d: AthleteDetail }) {
  const a = d.athlete;
  const rows: [string, string | undefined][] = [
    ['Age', a.age ? `${a.age}${a.displayDOB ? ` (born ${a.displayDOB})` : ''}` : undefined],
    ['Birthplace', a.displayBirthPlace],
    ['Size', [a.displayHeight, a.displayWeight].filter(Boolean).join(' · ') || undefined],
    ['Bats/Throws', a.bats && a.throws ? `${a.bats} / ${a.throws}` : undefined],
    ['College', a.college],
    ['Draft', a.displayDraft],
    ['Experience', a.displayExperience],
  ];
  const shown = rows.filter((r): r is [string, string] => !!r[1]);
  if (!shown.length) return null;
  return (
    <Card title="Bio">
      {shown.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', gap: 12 }}>
          <Txt muted style={{ width: 96 }}>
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

function Recent({ d }: { d: AthleteDetail }) {
  const c = useColors();
  const r = d.recent;
  if (!r?.games.length) return null;
  return (
    <Card title={`Last ${r.games.length} games`}>
      {r.games.map((g) => (
        <PressRow key={g.eventId} onPress={() => router.push(`/game/${g.eventId}`)}>
          <Txt size={13} muted style={{ width: 50 }}>
            {g.date ? dateOf(g.date, { month: 'short', day: 'numeric' }) : ''}
          </Txt>
          <Txt muted size={13} style={{ width: 18 }}>
            {g.atVs}
          </Txt>
          <TeamBadge abbr={g.opponent} size={22} />
          <Txt weight="700" style={{ width: 44 }}>
            {g.opponent}
          </Txt>
          <Txt mono size={12} weight="700" color={g.result === 'W' ? c.win : g.result === 'L' ? c.loss : c.muted} style={{ width: 70 }}>
            {g.result ?? ''} {g.score ?? ''}
          </Txt>
        </PressRow>
      ))}
      <StatTableView
        labels={r.labels}
        nameWidth={60}
        colWidth={42}
        rows={r.games.map((g) => ({ key: g.eventId, name: `${g.atVs} ${g.opponent}`, stats: g.stats }))}
      />
    </Card>
  );
}

function Career({ d }: { d: AthleteDetail }) {
  const s = d.seasons;
  if (!s?.rows.length) return null;
  return (
    <Card title="Season by season">
      <Txt size={12} muted>
        {s.title}
      </Txt>
      <StatTableView
        labels={s.labels}
        nameWidth={80}
        colWidth={46}
        rows={s.rows.slice(0, 15).map((r, i) => ({ key: `${r.label}-${i}`, name: r.label, sub: r.sub, stats: r.stats }))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
});
