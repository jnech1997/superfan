import { HockeyGameCenter } from '@/screens/hockey/game';
import { LeagueGameCenter } from '@/screens/league/game';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyGameCenter /> : <LeagueGameCenter />;
}
