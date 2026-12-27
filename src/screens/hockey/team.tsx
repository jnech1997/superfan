import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Injury } from '@/api/espn';
import { fullName, isFinal, t, type BoxSkater, type RosterPlayer, type SkaterStat } from '@/api/nhl';
import { useBoxscore, useClubStats, useInjuries, useRoster, useSchedule } from '@/api/queries';
import {
  Card,
  Empty,
  ErrorState,
  I,
  Icon,
  LinkButton,
  Loading,
  Pill,
  PlayerAvatar,
  PressRow,
  Screen,
  Segmented,
  Txt,
} from '@/components/ui';
import { teamLinks, type Team } from '@/constants/teams';
import { age, dateOf, height, mmss, opponentOf, pct, signed, svPct } from '@/lib/format';
import { estimateLines, type Slot } from '@/lib/lines';
import { useColors, useTeamTheme } from '@/theme/team-theme';

type Tab = 'lines' | 'roster' | 'stats' | 'injuries';

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

export function HockeyTeamScreen() {
  const { team } = useTeamTheme();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'lines');
  // The Home screen can deep-link to a tab, for example the injury report.
  const [lastParam, setLastParam] = useState(params.tab);
  if (params.tab !== lastParam) {
    setLastParam(params.tab);
    if (params.tab) setTab(params.tab);
  }

  const qc = useQueryClient();
  const injuries = useInjuries('nhl', team?.espnId);
  if (!team) return null;

  return (
    <Screen onRefresh={() => qc.refetchQueries({ type: 'active' })}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'lines', label: 'Lines' },
          { value: 'roster', label: 'Roster' },
          { value: 'stats', label: 'Stats' },
          { value: 'injuries', label: `Injuries${injuries.data?.length ? ` (${injuries.data.length})` : ''}` },
        ]}
      />
      {tab === 'lines' ? <Lines team={team} /> : null}
      {tab === 'roster' ? <RosterView team={team} injuries={injuries.data ?? []} /> : null}
      {tab === 'stats' ? <Stats team={team} /> : null}
      {tab === 'injuries' ? <Injuries injuries={injuries.data} loading={injuries.isLoading} error={injuries.error} /> : null}
    </Screen>
  );
}

// ---------- Lines ----------
function Lines({ team }: { team: Team }) {
  const schedule = useSchedule(team.abbr);
  const last = [...(schedule.data?.games ?? [])].reverse().find((g) => isFinal(g.gameState));
  const box = useBoxscore(last?.id);
  if (schedule.isLoading || box.isLoading) return <Loading label="Building lines" />;
  if (box.error) return <ErrorState error={box.error} onRetry={box.refetch} />;
  if (!last || !box.data?.playerByGameStats) return <Empty>Lines appear after the first game of the season.</Empty>;

  const side = box.data.homeTeam.abbrev === team.abbr ? 'homeTeam' : 'awayTeam';
  const tb = box.data.playerByGameStats[side];
  const est = estimateLines(tb.forwards, tb.defense, tb.goalies);
  const { opp } = opponentOf(last, team.abbr);

  return (
    <>
      <Txt muted size={12}>
        Estimated from ice time in the last game ({dateOf(last.startTimeUTC)} vs {opp.abbrev}). Official line combos are not in a free public feed.
      </Txt>
      <Card title="Forwards">
        {est.forwards.map((line, i) => (
          <LineRow key={i} label={`L${i + 1}`} slots={line} />
        ))}
      </Card>
      <Card title="Defense">
        {est.defense.map((pair, i) => (
          <LineRow key={i} label={`D${i + 1}`} slots={pair} />
        ))}
      </Card>
      <Card title="Goalies">
        {[est.starter, est.backup].map((g, i) =>
          g ? (
            <PressRow key={g.playerId} onPress={() => router.push(`/player/${g.playerId}`)}>
              <Pill label={i === 0 ? 'START' : 'BACKUP'} filled={i === 0} />
              <Txt weight="700" style={{ flex: 1 }}>
                #{g.sweaterNumber} {t(g.name)}
              </Txt>
              {g.saveShotsAgainst ? (
                <Txt muted mono size={13}>
                  {g.saveShotsAgainst} · {svPct(g.savePctg)}
                </Txt>
              ) : null}
            </PressRow>
          ) : null,
        )}
      </Card>
      <LinkButton label="Projected lines on Daily Faceoff" url={teamLinks(team).dailyFaceoffLines} icon={I.team} />
    </>
  );
}

function LineRow({ label, slots }: { label: string; slots: Slot[] }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Txt size={12} weight="800" accent style={{ width: 24 }}>
        {label}
      </Txt>
      {slots.map((s, i) => (
        <PlayerChip key={i} pos={s.pos} p={s.player} bg={c.cardAlt} />
      ))}
    </View>
  );
}

function PlayerChip({ p, pos, bg }: { p?: BoxSkater; pos: string; bg: string }) {
  return (
    <Pressable
      disabled={!p}
      onPress={() => p && router.push(`/player/${p.playerId}`)}
      style={({ pressed }) => [styles.chip, { backgroundColor: bg, opacity: pressed ? 0.6 : 1 }]}>
      <Txt size={10} muted weight="700">
        {pos} {p ? `#${p.sweaterNumber}` : ''}
      </Txt>
      <Txt size={13} weight="700" numberOfLines={1}>
        {p ? t(p.name) : '—'}
      </Txt>
      {p ? (
        <Txt size={10} muted mono>
          {p.toi} TOI
        </Txt>
      ) : null}
    </Pressable>
  );
}

// ---------- Roster ----------
function RosterView({ team, injuries }: { team: Team; injuries: Injury[] }) {
  const { data, isLoading, error, refetch } = useRoster(team.abbr);
  const { favoritePlayers, toggleFavoritePlayer, colors: c } = useTeamTheme();
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return null;
  const hurt = new Map(injuries.map((i) => [norm(i.athlete.displayName), i]));

  const group = (title: string, players: RosterPlayer[]) => (
    <Card key={title} title={`${title} (${players.length})`}>
      {[...players]
        .sort((a, b) => (a.sweaterNumber ?? 99) - (b.sweaterNumber ?? 99))
        .map((p) => {
          const inj = hurt.get(norm(fullName(p)));
          const fav = favoritePlayers.includes(p.id);
          return (
            <PressRow key={p.id} onPress={() => router.push(`/player/${p.id}`)}>
              <Txt size={15} weight="800" mono accent style={{ width: 28 }}>
                {p.sweaterNumber ?? '–'}
              </Txt>
              <PlayerAvatar id={p.id} name={fullName(p)} teamAbbr={team.abbr} size={38} />
              <View style={{ flex: 1 }}>
                <Txt weight="700" numberOfLines={1}>
                  {fullName(p)}
                </Txt>
                <Txt size={12} muted>
                  {p.positionCode} · {age(p.birthDate)} yrs · {height(p.heightInInches)} · {p.weightInPounds} lb · {p.shootsCatches}
                </Txt>
              </View>
              {inj ? <Pill label={inj.details?.fantasyStatus?.abbreviation ?? 'INJ'} color={c.loss} /> : null}
              <Pressable hitSlop={10} onPress={() => toggleFavoritePlayer(p.id)} accessibilityLabel="Favorite player">
                <Icon name={fav ? I.star : I.starEmpty} size={18} color={fav ? c.accent : c.muted} />
              </Pressable>
            </PressRow>
          );
        })}
    </Card>
  );

  const favs = [...data.forwards, ...data.defensemen, ...data.goalies].filter((p) => favoritePlayers.includes(p.id));
  return (
    <>
      {favs.length ? group('★ My favorites', favs) : null}
      {group('Forwards', data.forwards)}
      {group('Defense', data.defensemen)}
      {group('Goalies', data.goalies)}
    </>
  );
}

// ---------- Stats ----------
type SortKey = 'points' | 'goals' | 'assists' | 'plusMinus' | 'shots' | 'avgTimeOnIcePerGame' | 'penaltyMinutes' | 'powerPlayGoals';
const SKATER_COLS: { key: SortKey; label: string; fmt?: (s: SkaterStat) => string }[] = [
  { key: 'points', label: 'P' },
  { key: 'goals', label: 'G' },
  { key: 'assists', label: 'A' },
  { key: 'plusMinus', label: '+/-', fmt: (s) => signed(s.plusMinus) },
  { key: 'powerPlayGoals', label: 'PPG' },
  { key: 'shots', label: 'SOG' },
  { key: 'penaltyMinutes', label: 'PIM' },
  { key: 'avgTimeOnIcePerGame', label: 'TOI', fmt: (s) => mmss(s.avgTimeOnIcePerGame) },
];

function Stats({ team }: { team: Team }) {
  const c = useColors();
  const { data, isLoading, error, refetch } = useClubStats(team.abbr);
  const [sort, setSort] = useState<SortKey>('points');
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return null;
  const skaters = [...data.skaters].sort((a, b) => b[sort] - a[sort] || b.points - a.points);

  return (
    <>
      <Card title="Skaters" right={<Txt size={11} muted>Tap a column to sort</Txt>}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.tRow}>
              <Txt size={11} muted weight="700" style={styles.nameCol}>
                PLAYER
              </Txt>
              <Txt size={11} muted weight="700" style={styles.col}>
                GP
              </Txt>
              {SKATER_COLS.map((col) => (
                <Pressable key={col.key} onPress={() => setSort(col.key)} style={styles.col}>
                  <Txt size={11} weight="800" center color={sort === col.key ? c.accent : c.muted}>
                    {col.label}
                    {sort === col.key ? '▼' : ''}
                  </Txt>
                </Pressable>
              ))}
            </View>
            {skaters.map((s) => (
              <Pressable key={s.playerId} onPress={() => router.push(`/player/${s.playerId}`)} style={({ pressed }) => [styles.tRow, { opacity: pressed ? 0.6 : 1 }]}>
                <Txt size={13} weight="600" numberOfLines={1} style={styles.nameCol}>
                  {t(s.firstName)[0]}. {t(s.lastName)} <Txt size={11} muted>{s.positionCode}</Txt>
                </Txt>
                <Txt size={13} mono center style={styles.col}>
                  {s.gamesPlayed}
                </Txt>
                {SKATER_COLS.map((col) => (
                  <Txt key={col.key} size={13} mono center style={styles.col} weight={sort === col.key ? '800' : '400'}>
                    {col.fmt ? col.fmt(s) : s[col.key]}
                  </Txt>
                ))}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Card>
      <Card title="Goalies">
        <View style={styles.tRow}>
          <Txt size={11} muted weight="700" style={{ flex: 1 }}>
            PLAYER
          </Txt>
          {['GP', 'W-L-OT', 'SV%', 'GAA', 'SO'].map((h) => (
            <Txt key={h} size={11} muted weight="700" center style={h === 'W-L-OT' ? styles.wideCol : styles.col}>
              {h}
            </Txt>
          ))}
        </View>
        {data.goalies.map((g) => (
          <Pressable key={g.playerId} onPress={() => router.push(`/player/${g.playerId}`)} style={styles.tRow}>
            <Txt size={13} weight="600" style={{ flex: 1 }} numberOfLines={1}>
              {t(g.firstName)[0]}. {t(g.lastName)}
            </Txt>
            <Txt size={13} mono center style={styles.col}>{g.gamesPlayed}</Txt>
            <Txt size={13} mono center style={styles.wideCol}>{`${g.wins}-${g.losses}-${g.overtimeLosses}`}</Txt>
            <Txt size={13} mono center style={styles.col}>{svPct(g.savePercentage)}</Txt>
            <Txt size={13} mono center style={styles.col}>{g.goalsAgainstAverage.toFixed(2)}</Txt>
            <Txt size={13} mono center style={styles.col}>{g.shutouts}</Txt>
          </Pressable>
        ))}
      </Card>
      <Txt muted size={12}>
        Faceoff leaders:{' '}
        {data.skaters
          .filter((s) => s.faceoffWinPctg > 0 && s.gamesPlayed > 2 && s.positionCode === 'C')
          .sort((a, b) => b.faceoffWinPctg - a.faceoffWinPctg)
          .slice(0, 3)
          .map((s) => `${t(s.lastName)} ${pct(s.faceoffWinPctg)}`)
          .join(' · ') || '–'}
      </Txt>
    </>
  );
}

// ---------- Injuries ----------
function Injuries({ injuries, loading, error }: { injuries?: Injury[]; loading: boolean; error: unknown }) {
  const c = useColors();
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  if (!injuries?.length) return <Empty>No reported injuries. 🎉</Empty>;
  return (
    <>
      {injuries.map((i) => (
        <Card key={i.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt weight="800" size={16} style={{ flex: 1 }}>
              {i.athlete.displayName}
              {i.athlete.position?.abbreviation ? <Txt muted size={13}> · {i.athlete.position.abbreviation}</Txt> : null}
            </Txt>
            <Pill label={i.status.toUpperCase()} color={c.loss} />
          </View>
          <Txt muted size={13}>
            {[i.details?.type, i.details?.returnDate ? `Est. return ${dateOf(`${i.details.returnDate}T12:00:00`)}` : null, `Updated ${dateOf(i.date)}`]
              .filter(Boolean)
              .join(' · ')}
          </Txt>
        </Card>
      ))}
      <Txt muted size={12}>
        Source: ESPN.
      </Txt>
    </>
  );
}

const styles = StyleSheet.create({
  chip: { flex: 1, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 8, gap: 1 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  nameCol: { width: 130 },
  col: { width: 44 },
  wideCol: { width: 66 },
});
