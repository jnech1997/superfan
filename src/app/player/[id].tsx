import { Redirect, useLocalSearchParams } from 'expo-router';

import { isNumericId } from '@/lib/ids';
import { HockeyPlayer } from '@/screens/hockey/player';
import { LeaguePlayer } from '@/screens/league/player';
import { useSport } from '@/theme/team-theme';

/** Hockey uses the NHL API screens. Other sports use the ESPN-based screens. */
export default function Route() {
  const sport = useSport();
  const { id } = useLocalSearchParams();
  if (!isNumericId(id)) return <Redirect href="/" />;
  return sport === 'nhl' ? <HockeyPlayer /> : <LeaguePlayer />;
}
