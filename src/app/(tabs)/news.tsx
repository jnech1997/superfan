import { HockeyNews } from '@/screens/hockey/news';
import { LeagueNews } from '@/screens/league/news';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  return useSport() === 'nhl' ? <HockeyNews /> : <LeagueNews />;
}
