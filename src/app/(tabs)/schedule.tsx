import { HockeySchedule } from '@/screens/hockey/schedule';
import { LeagueSchedule } from '@/screens/league/schedule';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeySchedule /> : <LeagueSchedule />;
}
