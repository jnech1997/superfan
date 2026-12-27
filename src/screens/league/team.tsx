import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Injury } from '@/api/espn';
import { useEspnLeaders, useEspnRoster, useEspnTeamStats, useInjuries } from '@/api/queries';
import { Card, Empty, ErrorState, I, Icon, LinkButton, Loading, Pill, PlayerAvatar, PressRow, Screen, Segmented, Txt } from '@/components/ui';
import { teamLinks, type Team } from '@/constants/teams';
import { dateOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

type Tab = 'roster' | 'stats' | 'injuries';

export function LeagueTeamScreen() {
  const { team } = useTeamTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const fromParam = (v?: string): Tab | undefined => (v === 'roster' || v === 'stats' || v === 'injuries' ? v : undefined);
  const [tab, setTab] = useState<Tab>(fromParam(params.tab) ?? 'roster');
  // The Home screen can deep-link to a tab, for example the injury report.
  const [lastParam, setLastParam] = useState(params.tab);
  if (params.tab !== lastParam) {
    setLastParam(params.tab);
    const t = fromParam(params.tab);
    if (t) setTab(t);
  }
  const qc = useQueryClient();
  const injuries = useInjuries(team?.sport ?? 'nfl', team?.espnId);
  if (!team) return null;

  return (
    <Screen onRefresh={() => qc.refetchQueries({ type: 'active' })}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'roster', label: 'Roster' },
          { value: 'stats', label: 'Stats' },
          { value: 'injuries', label: `Injuries${injuries.data?.length ? ` (${injuries.data.length})` : ''}` },
        ]}
      />
      {tab === 'roster' ? <RosterView team={team} /> : null}
      {tab === 'stats' ? <Stats team={team} /> : null}
      {tab === 'injuries' ? <Injuries injuries={injuries.data} loading={injuries.isLoading} error={injuries.error} /> : null}
    </Screen>
  );
}

// ---------- Roster ----------
function RosterView({ team }: { team: Team }) {
  const { data, isLoading, error, refetch } = useEspnRoster(team.sport, team.espnId);
  const { favoritePlayers, toggleFavoritePlayer, colors: c } = useTeamTheme();
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return null;

  const all = data.flatMap((g) => g.players);
  const favs = all.filter((p) => favoritePlayers.includes(Number(p.id)));
  const groups = favs.length ? [{ title: '★ My favorites', players: favs }, ...data] : data;

  return (
    <>
      {groups.map((g) => (
        <Card key={g.title} title={`${g.title} (${g.players.length})`}>
          {[...g.players]
            .sort((a, b) => (Number(a.jersey) || 999) - (Number(b.jersey) || 999))
            .map((p) => {
              const fav = favoritePlayers.includes(Number(p.id));
              const inj = p.injuries?.[0];
              return (
                <PressRow key={p.id} onPress={() => router.push(`/player/${p.id}`)}>
                  <Txt size={15} weight="800" mono accent style={{ width: 28 }}>
                    {p.jersey ?? '–'}
                  </Txt>
                  <PlayerAvatar id={p.id} name={p.displayName} teamAbbr={team.abbr} size={38} />
                  <View style={{ flex: 1 }}>
                    <Txt weight="700" numberOfLines={1}>
                      {p.displayName}
                    </Txt>
                    <Txt size={12} muted numberOfLines={1}>
                      {[
                        p.position?.abbreviation,
                        p.age ? `${p.age} yrs` : null,
                        p.displayHeight,
                        p.displayWeight,
                        p.experience ? (p.experience.years ? `${p.experience.years} yr exp` : 'Rookie') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Txt>
                  </View>
                  {inj ? <Pill label={inj.status.toUpperCase()} color={c.loss} /> : null}
                  <Pressable hitSlop={10} onPress={() => toggleFavoritePlayer(Number(p.id))} accessibilityLabel="Favorite player">
                    <Icon name={fav ? I.star : I.starEmpty} size={18} color={fav ? c.accent : c.muted} />
                  </Pressable>
                </PressRow>
              );
            })}
        </Card>
      ))}
      {team.sport === 'nfl' ? <LinkButton label="Depth chart on ESPN" url={teamLinks(team).espnDepth} icon={I.team} /> : null}
    </>
  );
}

// ---------- Stats ----------
function Stats({ team }: { team: Team }) {
  const leaders = useEspnLeaders(team.sport, team.espnId);
  const roster = useEspnRoster(team.sport, team.espnId);
  const stats = useEspnTeamStats(team.sport, team.espnId);
  const names = new Map((roster.data ?? []).flatMap((g) => g.players).map((p) => [p.id, p.displayName]));

  if (leaders.isLoading || stats.isLoading) return <Loading />;
  if (stats.error && leaders.error) return <ErrorState error={stats.error} onRetry={stats.refetch} />;

  return (
    <>
      {leaders.data?.length ? (
        <Card title="Team leaders" icon={I.trophy}>
          {leaders.data.map((l) => (
            <PressRow key={l.category} onPress={() => router.push(`/player/${l.athleteId}`)}>
              <View style={{ flex: 1 }}>
                <Txt size={12} muted>
                  {l.label}
                </Txt>
                <Txt weight="700" numberOfLines={1}>
                  {names.get(l.athleteId) ?? 'Player'}
                </Txt>
              </View>
              <Txt mono weight="800" accent style={{ maxWidth: '55%', textAlign: 'right' }} numberOfLines={2}>
                {l.displayValue}
              </Txt>
            </PressRow>
          ))}
        </Card>
      ) : null}
      {(stats.data ?? []).map((cat) => (
        <Card key={cat.name} title={cat.displayName}>
          {cat.stats.slice(0, 14).map((s) => (
            <View key={s.name} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Txt size={14} style={{ flex: 1 }} numberOfLines={1}>
                {s.displayName}
              </Txt>
              <Txt size={14} mono weight="700">
                {s.displayValue}
              </Txt>
              {s.rank ? (
                <Txt size={12} muted style={{ width: 44, textAlign: 'right' }}>
                  {s.rank}
                </Txt>
              ) : null}
            </View>
          ))}
        </Card>
      ))}
      {!leaders.data?.length && !stats.data?.length ? <Empty>No season stats yet.</Empty> : null}
      <LinkButton label="Full team stats on ESPN" url={teamLinks(team).espnTeam} icon={I.link} />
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
            Updated {dateOf(i.date)}
          </Txt>
        </Card>
      ))}
      <Txt muted size={12}>
        Status from the ESPN roster feed.
      </Txt>
    </>
  );
}
