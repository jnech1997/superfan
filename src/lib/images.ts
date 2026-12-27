/** Remote image URLs for team logos and player headshots. Both load from the ESPN and NHL image servers. */
import type { Sport } from '@/constants/sports';
import type { Team } from '@/constants/teams';

/** ESPN's resizer. Full-size headshots are about 200 KB each, so always request a small one. */
const resized = (path: string, w: number, h: number) => `https://a.espncdn.com/combiner/i?img=${path}&w=${w}&h=${h}`;

/** `dark` selects the logo variant made for dark backgrounds. */
export const teamLogoUrl = (t: Team, dark: boolean) => resized(`/i/teamlogos/${t.sport}/${dark ? '500-dark' : '500'}/${t.espnAbbr}.png`, 200, 200);

/** Hockey uses NHL player ids. The other sports use ESPN athlete ids. */
export const headshotUrl = (sport: Sport, playerId: string | number) =>
  sport === 'nhl' ? `https://assets.nhle.com/mugs/nhl/latest/${playerId}.png` : resized(`/i/headshots/${sport}/players/full/${playerId}.png`, 350, 254);
