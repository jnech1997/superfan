import { HockeyPlayer } from '@/screens/hockey/player';
import { LeaguePlayer } from '@/screens/league/player';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyPlayer /> : <LeaguePlayer />;
}
