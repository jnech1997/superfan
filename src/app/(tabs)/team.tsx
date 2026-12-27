import { HockeyTeamScreen } from '@/screens/hockey/team';
import { LeagueTeamScreen } from '@/screens/league/team';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyTeamScreen /> : <LeagueTeamScreen />;
}
