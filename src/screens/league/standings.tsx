import { useState } from 'react';

import { useEspnStandings } from '@/api/queries';
import { bySeed, byWinPct, LeagueStandingsTable } from '@/components/league';
import { Card, ErrorState, Loading, Screen, Segmented, Txt } from '@/components/ui';
import { SPORTS } from '@/constants/sports';
import { useTeamTheme } from '@/theme/team-theme';

type View = 'playoff' | 'division' | 'league';

export function LeagueStandings() {
  const { team, sport } = useTeamTheme();
  const cfg = SPORTS[sport];
  const { data, isLoading, error, refetch } = useEspnStandings(sport);
  const [view, setView] = useState<View>('playoff');
  const all = data ?? [];
  const myConf = all.find((c) => c.divisions.some((d) => d.rows.some((r) => r.teamId === team?.espnId)));
  // Show the user's conference first.
  const confs = [...all].sort((a, b) => (a === myConf ? -1 : b === myConf ? 1 : a.name.localeCompare(b.name)));
  const confWord = sport === 'mlb' ? 'league' : 'conference';

  return (
    <Screen onRefresh={refetch}>
      <Segmented<View>
        value={view}
        onChange={setView}
        options={[
          { value: 'playoff', label: 'Playoff picture' },
          { value: 'division', label: 'Division' },
          { value: 'league', label: cfg.league },
        ]}
      />
      {isLoading ? <Loading /> : null}
      {error ? <ErrorState error={error} onRetry={refetch} /> : null}

      {view === 'playoff'
        ? confs.map((conf) => {
            const rows = conf.divisions.flatMap((d) => d.rows).sort(bySeed);
            return (
              <Card key={conf.name} title={conf.name}>
                <LeagueStandingsTable
                  sport={sport}
                  rows={rows}
                  highlight={team?.abbr}
                  cutAfter={cfg.playoffSpots - 1}
                  rank={(r, i) => r.stats.playoffSeed?.value || i + 1}
                />
              </Card>
            );
          })
        : null}

      {view === 'division'
        ? confs.flatMap((conf) =>
            conf.divisions.map((d) => (
              <Card key={d.name} title={d.name}>
                <LeagueStandingsTable sport={sport} rows={[...d.rows].sort(byWinPct)} highlight={team?.abbr} />
              </Card>
            )),
          )
        : null}

      {view === 'league' && all.length ? (
        <Card title={cfg.league}>
          <LeagueStandingsTable sport={sport} rows={all.flatMap((c) => c.divisions.flatMap((d) => d.rows)).sort(byWinPct)} highlight={team?.abbr} />
        </Card>
      ) : null}

      <Txt muted size={12}>
        {cfg.playoffNote} In the playoff view, teams are sorted by {confWord} seed. Letters next to a team show clinch status.
      </Txt>
    </Screen>
  );
}
