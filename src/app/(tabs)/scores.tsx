import { HockeyScores } from '@/screens/hockey/scores';
import { LeagueScores } from '@/screens/league/scores';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyScores /> : <LeagueScores />;
}
