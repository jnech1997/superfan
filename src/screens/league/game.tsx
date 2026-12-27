import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isFinalE, isLiveE, isUpcomingE, type EGame, type Summary } from '@/api/espn';
import { useEspnSummary } from '@/api/queries';
import { Countdown } from '@/components/game';
import { espnGameUrl, LeagueOddsCard, LeagueReminderBell, StatTableView, statusText } from '@/components/league';
import { Card, Divider, Empty, ErrorState, I, Icon, LinkButton, LiveDot, Loading, PlayerAvatar, PressRow, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { getTeam } from '@/constants/teams';
import { dateOf, timeOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

export function LeagueGameCenter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sport } = useTeamTheme();
  const { data, isLoading, error, refetch } = useEspnSummary(sport, id);

  if (isLoading) return <Loading label="Loading game" />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const g = data.game;
  const started = !isUpcomingE(g);

  return (
    <Screen onRefresh={refetch}>
      <Stack.Screen options={{ title: `${g.away.abbr} @ ${g.home.abbr}` }} />
      <Scoreboard g={g} attendance={data.attendance} />
      {isUpcomingE(g) ? (
        <>
          <Card title={`${SPORTS[sport].start} in`} right={<LeagueReminderBell game={g} />}>
            <Countdown to={g.date} />
          </Card>
          <LeagueOddsCard game={g} odds={data.odds} />
        </>
      ) : null}
      {started ? (
        <>
          <Linescore g={g} />
          <Scoring s={data} />
          <GameLeaders s={data} />
          <TeamStats s={data} />
          <BoxScore s={data} />
        </>
      ) : null}
      {isLiveE(g) ? <LeagueOddsCard game={g} odds={data.odds} /> : null}
      <Series s={data} />
      <LinkButton label="Open on ESPN" url={espnGameUrl(sport, g.id)} icon={I.link} />
    </Screen>
  );
}

function Scoreboard({ g, attendance }: { g: EGame; attendance?: number }) {
  const c = useColors();
  const live = isLiveE(g);
  const showScore = !isUpcomingE(g);
  const side = (s: 'away' | 'home') => {
    const tm = g[s];
    return (
      <View style={{ alignItems: 'center', flex: 1, gap: 4 }}>
        <TeamBadge abbr={tm.abbr} size={64} />
        <Txt weight="800">{getTeam(g.sport, tm.abbr)?.short ?? tm.short}</Txt>
        {tm.record ? (
          <Txt size={12} muted>
            {tm.record}
          </Txt>
        ) : null}
      </View>
    );
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {side('away')}
        <View style={{ alignItems: 'center', minWidth: 120, gap: 4 }}>
          {showScore ? (
            <Txt size={44} weight="900" mono>
              {g.away.score ?? 0} – {g.home.score ?? 0}
            </Txt>
          ) : (
            <Txt size={22} weight="800">
              {timeOf(g.date)}
            </Txt>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {live ? <LiveDot /> : null}
            <Txt size={13} weight="800" color={live ? c.live : c.muted} center>
              {statusText(g).toUpperCase()}
            </Txt>
          </View>
        </View>
        {side('home')}
      </View>
      <Divider />
      <Txt size={12} muted center>
        {dateOf(g.date, { weekday: 'long', month: 'long', day: 'numeric' })}
        {g.venue ? ` · ${g.venue}` : ''}
        {attendance ? ` · ${attendance.toLocaleString()} fans` : ''}
      </Txt>
      {g.broadcasts.length ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <Icon name={I.tv} size={14} color={c.muted} />
          <Txt size={12} muted>
            {g.broadcasts.slice(0, 4).join(' · ')}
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

function Linescore({ g }: { g: EGame }) {
  const n = Math.max(g.away.linescores.length, g.home.linescores.length);
  if (!n) return null;
  const mlb = g.sport === 'mlb';
  const label = (i: number) => (mlb ? String(i + 1) : i < 4 ? `Q${i + 1}` : i === 4 ? 'OT' : `${i - 3}OT`);
  const extra = mlb ? (['H', 'E'] as const) : [];
  return (
    <Card title={mlb ? 'By inning' : 'By quarter'}>
      <View style={styles.lsRow}>
        <View style={{ flex: 1 }} />
        {Array.from({ length: n }, (_, i) => (
          <Txt key={i} size={12} muted weight="700" style={mlb ? styles.lsColS : styles.lsCol} center>
            {label(i)}
          </Txt>
        ))}
        <Txt size={12} muted weight="800" style={mlb ? styles.lsColS : styles.lsCol} center>
          {mlb ? 'R' : 'T'}
        </Txt>
        {extra.map((h) => (
          <Txt key={h} size={12} muted weight="800" style={styles.lsColS} center>
            {h}
          </Txt>
        ))}
      </View>
      {(['away', 'home'] as const).map((s) => (
        <View key={s} style={styles.lsRow}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TeamBadge abbr={g[s].abbr} size={20} />
            <Txt weight="700">{g[s].abbr}</Txt>
          </View>
          {Array.from({ length: n }, (_, i) => (
            <Txt key={i} mono style={mlb ? styles.lsColS : styles.lsCol} center>
              {g[s].linescores[i] ?? ''}
            </Txt>
          ))}
          <Txt mono weight="800" style={mlb ? styles.lsColS : styles.lsCol} center>
            {g[s].score ?? 0}
          </Txt>
          {mlb ? (
            <>
              <Txt mono style={styles.lsColS} center>
                {g[s].hits ?? '–'}
              </Txt>
              <Txt mono style={styles.lsColS} center>
                {g[s].errors ?? '–'}
              </Txt>
            </>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

function Scoring({ s }: { s: Summary }) {
  const g = s.game;
  if (g.sport === 'nba') return null; // Basketball has too many baskets to list.
  const byTeam = new Map([
    [g.away.id, g.away.abbr],
    [g.home.id, g.home.abbr],
  ]);
  return (
    <Card title="Scoring plays" icon={I.scores}>
      {!s.scoring.length ? <Empty>No scoring yet.</Empty> : null}
      {s.scoring.map((p) => {
        const abbr = p.teamId ? byTeam.get(p.teamId) : undefined;
        return (
          <View key={p.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 4 }}>
            {abbr ? <TeamBadge abbr={abbr} size={26} /> : <View style={{ width: 26 }} />}
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="600">
                {p.type ? <Txt size={11} weight="800" accent>{p.type} </Txt> : null}
                {p.text}
              </Txt>
              <Txt size={11} muted>
                {p.period}
                {p.clock ? ` · ${p.clock}` : ''}
              </Txt>
            </View>
            <Txt mono weight="800">
              {p.awayScore}-{p.homeScore}
            </Txt>
          </View>
        );
      })}
    </Card>
  );
}

function GameLeaders({ s }: { s: Summary }) {
  if (!s.leaders.length) return null;
  const g = s.game;
  const abbr = (id: string) => (id === g.home.id ? g.home.abbr : g.away.abbr);
  const cats = [...new Set(s.leaders.map((l) => l.category))];
  return (
    <Card title="Game leaders" icon={I.trophy}>
      {cats.map((cat) => (
        <View key={cat} style={{ gap: 4 }}>
          <Txt size={12} weight="800" muted>
            {cat.toUpperCase()}
          </Txt>
          {s.leaders
            .filter((l) => l.category === cat)
            .map((l) => (
              <PressRow key={`${cat}-${l.athleteId}-${l.teamId}`} onPress={() => router.push(`/player/${l.athleteId}`)}>
                <PlayerAvatar id={l.athleteId} name={l.name} teamAbbr={abbr(l.teamId)} size={32} />
                <View style={{ flex: 1 }}>
                  <Txt weight="700" numberOfLines={1}>
                    {l.name}
                  </Txt>
                  <Txt size={12} muted numberOfLines={1}>
                    {abbr(l.teamId)} · {l.displayValue}
                  </Txt>
                </View>
              </PressRow>
            ))}
        </View>
      ))}
    </Card>
  );
}

function TeamStats({ s }: { s: Summary }) {
  const c = useColors();
  const g = s.game;
  if (!s.teamStats.length) return null;
  const awayColor = getTeam(g.sport, g.away.abbr)?.primary ?? c.muted;
  const homeColor = getTeam(g.sport, g.home.abbr)?.primary ?? c.text;
  const num = (v: string) => parseFloat(v.split(/[-/]/)[0].replace(':', '.')) || 0;
  return (
    <Card title="Team stats">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <TeamBadge abbr={g.away.abbr} size={22} />
        <TeamBadge abbr={g.home.abbr} size={22} />
      </View>
      {s.teamStats.slice(0, 16).map((st) => {
        const a = num(st.away);
        const h = num(st.home);
        const share = a + h > 0 ? a / (a + h) : 0.5;
        return (
          <View key={st.label} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt mono weight="700">
                {st.away}
              </Txt>
              <Txt size={12} muted>
                {st.label}
              </Txt>
              <Txt mono weight="700">
                {st.home}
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

function BoxScore({ s }: { s: Summary }) {
  const { team } = useTeamTheme();
  const g = s.game;
  const [side, setSide] = useState<string>(g.home.abbr === team?.abbr ? g.home.id : g.away.id);
  const [cat, setCat] = useState(0);
  const box = s.box.find((b) => b.teamId === side) ?? s.box[0];
  if (!box) return null;
  const category = box.categories[Math.min(cat, box.categories.length - 1)];
  return (
    <Card title="Box score">
      <Segmented
        value={box.teamId}
        onChange={setSide}
        options={s.box.map((b) => ({ value: b.teamId, label: b.abbr }))}
      />
      {box.categories.length > 1 ? (
        <Segmented
          value={String(Math.min(cat, box.categories.length - 1))}
          onChange={(v) => setCat(Number(v))}
          options={box.categories.slice(0, 5).map((c, i) => ({ value: String(i), label: c.name }))}
        />
      ) : null}
      {category ? (
        <StatTableView
          labels={category.labels}
          nameWidth={130}
          colWidth={g.sport === 'nba' ? 46 : 48}
          rows={category.athletes.map((a) => ({
            key: a.id,
            name: a.name,
            sub: a.starter && g.sport === 'nba' ? 'Starter' : undefined,
            stats: a.stats,
            strong: a.starter,
            onPress: () => router.push(`/player/${a.id}`),
          }))}
        />
      ) : (
        <Empty>No box score yet.</Empty>
      )}
      {box.categories.length > 5 ? (
        <Txt size={11} muted>
          More categories on ESPN.
        </Txt>
      ) : null}
    </Card>
  );
}

function Series({ s }: { s: Summary }) {
  const ser = s.series;
  if (!ser || ser.games.length < 2) return null;
  return (
    <Card
      title={ser.title}
      right={
        ser.summary ? (
          <Txt size={12} weight="700" muted>
            {ser.summary}
          </Txt>
        ) : null
      }>
      {ser.games.map((x) => {
        const current = x.id === s.game.id;
        return (
          <PressRow key={x.id} onPress={() => !current && router.push(`/game/${x.id}`)} chevron={!current}>
            <Txt size={13} muted style={{ width: 70 }}>
              {dateOf(x.date, { month: 'short', day: 'numeric' })}
            </Txt>
            <Txt weight="700" style={{ flex: 1 }}>
              {x.away.abbr} @ {x.home.abbr}
            </Txt>
            <Txt mono weight="700">
              {isFinalE(x) || isLiveE(x) ? `${x.away.score ?? 0}-${x.home.score ?? 0}` : timeOf(x.date)}
            </Txt>
            {current ? (
              <Txt size={11} accent weight="800">
                THIS GAME
              </Txt>
            ) : null}
          </PressRow>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  lsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  lsCol: { width: 36 },
  lsColS: { width: 24 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' },
});
