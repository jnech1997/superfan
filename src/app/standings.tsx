import { HockeyStandings } from '@/screens/hockey/standings';
import { LeagueStandings } from '@/screens/league/standings';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyStandings /> : <LeagueStandings />;
}
