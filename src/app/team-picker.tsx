import { useLocalSearchParams } from 'expo-router';

import { TeamPicker } from '@/components/team-picker';
import { isSport } from '@/constants/sports';

/** Settings can open this screen on a sport: `/team-picker?sport=nba`. */
export default function TeamPickerRoute() {
  const { sport } = useLocalSearchParams<{ sport?: string }>();
  return <TeamPicker initialSport={isSport(sport) ? sport : undefined} />;
}
