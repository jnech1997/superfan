import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { isTrade, type Transaction } from '@/api/espn';
import { useNews, useTransactions } from '@/api/queries';
import { ArticleCard } from '@/components/article';
import { Card, Empty, ErrorState, I, Icon, LinkButton, Loading, Pill, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { teamLinks, type Team } from '@/constants/teams';
import { dateOf } from '@/lib/format';
import { useColors, useTeamTheme } from '@/theme/team-theme';

type Tab = 'news' | 'moves' | 'video';

export function LeagueNews() {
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
  const { data, isLoading, error, refetch } = useNews(team.sport, team.espnId);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const items = (data ?? []).filter((a) => a.type !== 'Media');
  if (!items.length) return <Empty>No recent news.</Empty>;
  return (
    <>
      {items.map((a) => (
        <ArticleCard key={a.id} a={a} />
      ))}
      <LinkButton label={`${team.short} on ESPN`} url={teamLinks(team).espnTeam} icon={I.news} />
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
      {showTeam && tx.team ? <TeamBadge abbr={tx.team.abbreviation} size={26} /> : <Icon name={trade ? I.trade : I.team} size={18} color={trade ? c.accent : c.muted} />}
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

function Moves({ team }: { team: Team }) {
  const mine = useTransactions(team.sport, team.espnId);
  const league = useTransactions(team.sport);
  const leagueTrades = (league.data ?? []).filter(isTrade).slice(0, 15);
  return (
    <>
      <Card title={`${team.short} transactions`} icon={I.trade}>
        {mine.isLoading ? <Loading /> : null}
        {mine.error ? <ErrorState error={mine.error} onRetry={mine.refetch} /> : null}
        {mine.data && !mine.data.length ? <Empty>No recent moves.</Empty> : null}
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
        Signings, releases, injured-list moves, and trades. Source: ESPN.
      </Txt>
    </>
  );
}

function Videos({ team }: { team: Team }) {
  const news = useNews(team.sport, team.espnId);
  const links = teamLinks(team);
  const media = (news.data ?? []).filter((a) => a.type === 'Media');
  return (
    <>
      <Card title="Interviews & pressers" icon={I.mic}>
        <LinkButton label="Latest postgame interviews" url={links.youtubeInterviews} icon={I.mic} />
        <LinkButton label="Coach & player press conferences" url={links.youtubePresser} icon={I.mic} />
        <Txt muted size={12}>
          These open YouTube with the newest videos first. Teams and the {SPORTS[team.sport].league} post interviews there after each game.
        </Txt>
      </Card>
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
