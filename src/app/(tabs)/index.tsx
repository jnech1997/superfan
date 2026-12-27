import { HockeyHome } from '@/screens/hockey/home';
import { LeagueHome } from '@/screens/league/home';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyHome /> : <LeagueHome />;
}
