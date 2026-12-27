/**
 * Per-sport settings. Hockey uses the NHL API for most data. The other sports use the ESPN API.
 * Text that changes by sport (period names, "puck drop", standings columns) lives here.
 */
export type Sport = 'nhl' | 'nfl' | 'nba' | 'mlb';

export type StandingsCol = { label: string; stat: string; w: number; bold?: boolean };
export type LeaderCat = { name: string; label: string };

export type SportConfig = {
  id: Sport;
  league: string;
  sportName: string;
  emoji: string;
  /** ESPN API path segment, for example `football/nfl`. */
  espn: string;
  /** Name of one period: Period, Quarter, Inning. */
  periodName: string;
  /** "Puck drop", "Kickoff", ... */
  start: string;
  /** Group names for the team picker, in display order. */
  divisions: string[];
  /** Scores tab steps by day or by week. */
  scoresBy: 'day' | 'week';
  standingsCols: StandingsCol[];
  /** Team leader categories (ESPN core API names) for the home screen. */
  leaders: LeaderCat[];
  /** Number of playoff teams per conference/league, for the cut line. */
  playoffSpots: number;
  playoffNote: string;
};

export const SPORTS: Record<Sport, SportConfig> = {
  nhl: {
    id: 'nhl',
    league: 'NHL',
    sportName: 'Hockey',
    emoji: '🏒',
    espn: 'hockey/nhl',
    periodName: 'Period',
    start: 'Puck drop',
    divisions: ['Atlantic', 'Metropolitan', 'Central', 'Pacific'],
    scoresBy: 'day',
    standingsCols: [],
    leaders: [],
    playoffSpots: 8,
    playoffNote: '',
  },
  nfl: {
    id: 'nfl',
    league: 'NFL',
    sportName: 'Football',
    emoji: '🏈',
    espn: 'football/nfl',
    periodName: 'Quarter',
    start: 'Kickoff',
    divisions: ['AFC East', 'AFC North', 'AFC South', 'AFC West', 'NFC East', 'NFC North', 'NFC South', 'NFC West'],
    scoresBy: 'week',
    standingsCols: [
      { label: 'W', stat: 'wins', w: 28 },
      { label: 'L', stat: 'losses', w: 28 },
      { label: 'T', stat: 'ties', w: 24 },
      { label: 'PCT', stat: 'winPercent', w: 44, bold: true },
      { label: 'DIFF', stat: 'differential', w: 42 },
      { label: 'STRK', stat: 'streak', w: 40 },
    ],
    leaders: [
      { name: 'passingYards', label: 'Passing yards' },
      { name: 'rushingYards', label: 'Rushing yards' },
      { name: 'receivingYards', label: 'Receiving yards' },
      { name: 'sacks', label: 'Sacks' },
      { name: 'totalTackles', label: 'Tackles' },
    ],
    playoffSpots: 7,
    playoffNote: 'Seven teams per conference make the playoffs: four division winners and three wild cards. The dashed line is the cut.',
  },
  nba: {
    id: 'nba',
    league: 'NBA',
    sportName: 'Basketball',
    emoji: '🏀',
    espn: 'basketball/nba',
    periodName: 'Quarter',
    start: 'Tip-off',
    divisions: ['Atlantic', 'Central', 'Southeast', 'Northwest', 'Pacific', 'Southwest'],
    scoresBy: 'day',
    standingsCols: [
      { label: 'W', stat: 'wins', w: 28 },
      { label: 'L', stat: 'losses', w: 28 },
      { label: 'PCT', stat: 'winPercent', w: 44, bold: true },
      { label: 'GB', stat: 'gamesBehind', w: 36 },
      { label: 'L10', stat: 'Last Ten Games', w: 40 },
      { label: 'STRK', stat: 'streak', w: 40 },
    ],
    leaders: [
      { name: 'pointsPerGame', label: 'Points per game' },
      { name: 'reboundsPerGame', label: 'Rebounds per game' },
      { name: 'assistsPerGame', label: 'Assists per game' },
      { name: 'stealsPerGame', label: 'Steals per game' },
      { name: 'blocksPerGame', label: 'Blocks per game' },
    ],
    playoffSpots: 6,
    playoffNote: 'The top 6 in each conference make the playoffs. Seeds 7 to 10 go to the play-in tournament. The dashed line is the cut for a direct spot.',
  },
  mlb: {
    id: 'mlb',
    league: 'MLB',
    sportName: 'Baseball',
    emoji: '⚾',
    espn: 'baseball/mlb',
    periodName: 'Inning',
    start: 'First pitch',
    divisions: ['AL East', 'AL Central', 'AL West', 'NL East', 'NL Central', 'NL West'],
    scoresBy: 'day',
    standingsCols: [
      { label: 'W', stat: 'wins', w: 30 },
      { label: 'L', stat: 'losses', w: 30 },
      { label: 'PCT', stat: 'winPercent', w: 44, bold: true },
      { label: 'GB', stat: 'gamesBehind', w: 36 },
      { label: 'DIFF', stat: 'pointDifferential', w: 42 },
      { label: 'STRK', stat: 'streak', w: 40 },
    ],
    leaders: [
      { name: 'avg', label: 'Batting average' },
      { name: 'homeRuns', label: 'Home runs' },
      { name: 'RBIs', label: 'Runs batted in' },
      { name: 'ERA', label: 'ERA' },
      { name: 'strikeouts', label: 'Strikeouts (pitching)' },
    ],
    playoffSpots: 6,
    playoffNote: 'Six teams per league make the playoffs: three division winners and three wild cards. The dashed line is the cut.',
  },
};

export const SPORT_ORDER: Sport[] = ['nhl', 'nfl', 'nba', 'mlb'];

export const isSport = (v: unknown): v is Sport => typeof v === 'string' && v in SPORTS;
