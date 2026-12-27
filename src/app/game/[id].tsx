import { Redirect, useLocalSearchParams } from 'expo-router';

import { isNumericId } from '@/lib/ids';
import { HockeyGameCenter } from '@/screens/hockey/game';
import { LeagueGameCenter } from '@/screens/league/game';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  const sport = useSport();
  const { id } = useLocalSearchParams();
  if (!isNumericId(id)) return <Redirect href="/" />;
  return sport === 'nhl' ? <HockeyGameCenter /> : <LeagueGameCenter />;
}
