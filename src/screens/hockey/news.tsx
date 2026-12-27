import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isTrade, type Transaction } from '@/api/espn';
import { isFinal, t } from '@/api/nhl';
import { useGameLanding, useNews, useSchedule, useTransactions } from '@/api/queries';
import { ArticleCard } from '@/components/article';
import { Card, Empty, ErrorState, I, Icon, LinkButton, Loading, openLink, Pill, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { teamLinks, type Team } from '@/constants/teams';
import { dateOf, opponentOf, periodLabel } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

type Tab = 'news' | 'moves' | 'video';

export function HockeyNews() {
  const { team } = useTeamTheme();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('news');
  if (!team) return null;
  return (
    <Screen onRefresh={() => qc.refetchQueries({ type: 'active' })}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'news', label: 'Headlines' },
          { value: 'moves', label: 'Trades & moves' },
          { value: 'video', label: 'Video' },
        ]}
      />
      {tab === 'news' ? <Headlines team={team} /> : null}
      {tab === 'moves' ? <Moves team={team} /> : null}
      {tab === 'video' ? <Videos team={team} /> : null}
    </Screen>
  );
}

function Headlines({ team }: { team: Team }) {
  const { data, isLoading, error, refetch } = useNews('nhl', team.espnId);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const items = (data ?? []).filter((a) => a.type !== 'Media');
  if (!items.length) return <Empty>No recent news.</Empty>;
  return (
    <>
      {items.map((a) => (
        <ArticleCard key={a.id} a={a} />
      ))}
      <LinkButton label={`More on NHL.com/${team.nhlSlug}`} url={teamLinks(team).nhlNews} icon={I.news} />
      <Txt muted size={12}>
        Headlines from ESPN. Tap to read the full story on the publisher’s site.
      </Txt>
    </>
  );
}

function TxRow({ tx, showTeam }: { tx: Transaction; showTeam?: boolean }) {
  const c = useColors();
  const trade = isTrade(tx);
  return (
    <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 6 }}>
      {showTeam && tx.team ? <TeamBadge abbr={abbrFromEspn(tx.team.abbreviation)} size={26} /> : <Icon name={trade ? I.trade : I.team} size={18} color={trade ? c.accent : c.muted} />}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          {trade ? <Pill label="TRADE" filled /> : null}
          <Txt size={12} muted>
            {dateOf(tx.date)}
            {showTeam && tx.team ? ` · ${tx.team.displayName}` : ''}
          </Txt>
        </View>
        <Txt size={14}>{tx.description}</Txt>
      </View>
    </View>
  );
}

// ESPN uses a few different abbreviations from the NHL.
const ESPN_TO_NHL: Record<string, string> = { NJ: 'NJD', LA: 'LAK', SJ: 'SJS', TB: 'TBL', UTAH: 'UTA' };
const abbrFromEspn = (a: string) => ESPN_TO_NHL[a] ?? a;

function Moves({ team }: { team: Team }) {
  const mine = useTransactions('nhl', team.espnId);
  const league = useTransactions('nhl');
  const leagueTrades = (league.data ?? []).filter(isTrade).slice(0, 15);
  return (
    <>
      <Card title={`${team.short} transactions`} icon={I.trade}>
        {mine.isLoading ? <Loading /> : null}
        {mine.error ? <ErrorState error={mine.error} onRetry={mine.refetch} /> : null}
        {mine.data && !mine.data.length ? <Empty>No moves yet this season.</Empty> : null}
        {(mine.data ?? []).slice(0, 25).map((tx, i) => (
          <TxRow key={`${tx.date}-${i}`} tx={tx} />
        ))}
      </Card>
      <Card title="Trades around the league">
        {league.isLoading ? <Loading /> : null}
        {league.data && !leagueTrades.length ? <Empty>No recent trades in the league.</Empty> : null}
        {leagueTrades.map((tx, i) => (
          <TxRow key={`${tx.date}-${i}`} tx={tx} showTeam />
        ))}
      </Card>
      <Txt muted size={12}>
        Signings, call-ups, IR moves, and trades. Source: ESPN.
      </Txt>
    </>
  );
}

function Videos({ team }: { team: Team }) {
  const news = useNews('nhl', team.espnId);
  const schedule = useSchedule(team.abbr);
  const last = [...(schedule.data?.games ?? [])].reverse().find((g) => isFinal(g.gameState));
  const landing = useGameLanding(last?.id);
  const links = teamLinks(team);
  const goals = (landing.data?.summary?.scoring ?? []).flatMap((p) => p.goals.map((g) => ({ ...g, period: p.periodDescriptor })));
  const clips = goals.filter((g) => g.highlightClipSharingUrl);
  const media = (news.data ?? []).filter((a) => a.type === 'Media');

  return (
    <>
      <Card title="Interviews & pressers" icon={I.mic}>
        <LinkButton label="Latest postgame interviews" url={links.youtubeInterviews} icon={I.mic} />
        <LinkButton label="Coach & player press conferences" url={links.youtubePresser} icon={I.mic} />
        <LinkButton label={`${team.short} TV on NHL.com`} url={links.nhlVideo} icon={I.play} />
        <Txt muted size={12}>
          These open YouTube or NHL.com with the newest videos first. Team-produced interviews post there after each game.
        </Txt>
      </Card>

      {last && clips.length ? (
        <Card title={`Goals · last game vs ${opponentOf(last, team.abbr).opp.abbrev}`} icon={I.play}>
          {clips.map((g) => (
            <Pressable key={g.eventId} onPress={() => openLink(g.highlightClipSharingUrl!)} style={({ pressed }) => [styles.clip, { opacity: pressed ? 0.6 : 1 }]}>
              <TeamBadge abbr={t(g.teamAbbrev)} size={22} />
              <View style={{ flex: 1 }}>
                <Txt weight="700">
                  {t(g.name)} ({g.goalsToDate})
                </Txt>
                <Txt size={12} muted>
                  {periodLabel(g.period)} {g.timeInPeriod} · {g.awayScore}-{g.homeScore}
                  {g.strength !== 'ev' ? ` · ${g.strength.toUpperCase()}` : ''}
                </Txt>
              </View>
              <PlayIcon />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {media.length ? (
        <Card title="Highlights" icon={I.play}>
          {media.map((a) => (
            <ArticleCard key={a.id} a={a} />
          ))}
        </Card>
      ) : null}
      <LinkButton label="More highlights on YouTube" url={links.youtubeHighlights} icon={I.play} />
    </>
  );
}

function PlayIcon() {
  const c = useColors();
  return <Icon name={I.play} size={22} color={c.accent} />;
}

const styles = StyleSheet.create({
  clip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
});
