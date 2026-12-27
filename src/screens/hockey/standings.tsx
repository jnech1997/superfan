import { useState } from 'react';

import { t, type Standing } from '@/api/nhl';
import { useStandings } from '@/api/queries';
import { StandingsTable } from '@/components/standings-table';
import { Card, ErrorState, Loading, Screen, Segmented, Txt } from '@/components/ui';
import { useTeamTheme } from '@/theme/team-theme';

type View = 'wildcard' | 'division' | 'league';

export function HockeyStandings() {
  const { team } = useTeamTheme();
  const { data, isLoading, error, refetch } = useStandings();
  const [view, setView] = useState<View>('wildcard');
  const all = data?.standings ?? [];
  const mine = all.find((s) => t(s.teamAbbrev) === team?.abbr);

  const confs = [...new Set(all.map((s) => s.conferenceName))].sort((a, b) =>
    // Show the user's conference first.
    a === mine?.conferenceName ? -1 : b === mine?.conferenceName ? 1 : a.localeCompare(b),
  );

  return (
    <Screen onRefresh={refetch}>
      <Segmented<View>
        value={view}
        onChange={setView}
        options={[
          { value: 'wildcard', label: 'Wild Card' },
          { value: 'division', label: 'Division' },
          { value: 'league', label: 'League' },
        ]}
      />
      {isLoading ? <Loading /> : null}
      {error ? <ErrorState error={error} onRetry={refetch} /> : null}

      {view === 'league' && all.length ? (
        <Card title="NHL">
          <StandingsTable rows={[...all].sort((a, b) => a.leagueSequence - b.leagueSequence)} highlight={team?.abbr} rankKey="leagueSequence" />
        </Card>
      ) : null}

      {view === 'division'
        ? confs.flatMap((conf) =>
            [...new Set(all.filter((s) => s.conferenceName === conf).map((s) => s.divisionName))].map((div) => (
              <Card key={div} title={div}>
                <StandingsTable
                  rows={all.filter((s) => s.divisionName === div).sort((a, b) => a.divisionSequence - b.divisionSequence)}
                  highlight={team?.abbr}
                  rankKey="divisionSequence"
                  cutAfter={2}
                />
              </Card>
            )),
          )
        : null}

      {view === 'wildcard'
        ? confs.map((conf) => <WildCard key={conf} conf={conf} all={all} highlight={team?.abbr} />)
        : null}

      <Txt muted size={12}>
        Top 3 in each division plus 2 wild cards per conference make the playoffs. The dashed line is the cut. Letters next to a team: x = clinched playoff spot, y = division, z = conference, p = Presidents’ Trophy, e = eliminated.
      </Txt>
    </Screen>
  );
}

function WildCard({ conf, all, highlight }: { conf: string; all: Standing[]; highlight?: string }) {
  const teams = all.filter((s) => s.conferenceName === conf);
  const divs = [...new Set(teams.map((s) => s.divisionName))].sort();
  const wild = teams.filter((s) => s.wildcardSequence > 0).sort((a, b) => a.wildcardSequence - b.wildcardSequence);
  return (
    <>
      {divs.map((d) => (
        <Card key={d} title={`${d} · top 3`}>
          <StandingsTable
            rows={teams.filter((s) => s.divisionName === d && s.wildcardSequence === 0).sort((a, b) => a.divisionSequence - b.divisionSequence)}
            highlight={highlight}
            rankKey="divisionSequence"
          />
        </Card>
      ))}
      <Card title={`${conf} wild card`}>
        <StandingsTable rows={wild} highlight={highlight} rankKey="wildcardSequence" cutAfter={1} />
      </Card>
    </>
  );
}
