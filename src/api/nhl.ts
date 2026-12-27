/**
 * NHL public web API (api-web.nhle.com). No key needed. Unofficial, so fields can change.
 * Types list only the fields this app reads.
 */
import { getJson } from './client';

const BASE = 'https://api-web.nhle.com/v1';

export type L10n = { default: string };
export type GameState = 'FUT' | 'PRE' | 'LIVE' | 'CRIT' | 'FINAL' | 'OFF';

export const isLive = (s?: string) => s === 'LIVE' || s === 'CRIT';
export const isFinal = (s?: string) => s === 'FINAL' || s === 'OFF';
export const isUpcoming = (s?: string) => s === 'FUT' || s === 'PRE';

export type PeriodDescriptor = { number: number; periodType: 'REG' | 'OT' | 'SO'; maxRegulationPeriods?: number };
export type Clock = { timeRemaining: string; secondsRemaining: number; running: boolean; inIntermission: boolean };
export type Broadcast = { id: number; market: string; countryCode: string; network: string };

export type GameTeam = {
  id: number;
  abbrev: string;
  score?: number;
  sog?: number;
  name?: L10n;
  commonName?: L10n;
  placeName?: L10n;
};

export type Game = {
  id: number;
  season: number;
  gameType: number;
  gameDate?: string;
  startTimeUTC: string;
  venue?: L10n;
  gameState: GameState;
  gameScheduleState?: string;
  awayTeam: GameTeam;
  homeTeam: GameTeam;
  tvBroadcasts?: Broadcast[];
  periodDescriptor?: PeriodDescriptor;
  clock?: Clock;
  gameOutcome?: { lastPeriodType: 'REG' | 'OT' | 'SO' };
  ticketsLink?: string;
  gameCenterLink?: string;
};

// ---------- Scores ----------
export type ScoreResponse = { currentDate: string; prevDate: string; nextDate: string; games: Game[] };
export const fetchScores = (date?: string) => getJson<ScoreResponse>(`${BASE}/score/${date ?? 'now'}`);

// ---------- Schedule ----------
export type ScheduleResponse = { games: Game[]; clubTimezone: string };
export const fetchTeamSchedule = (abbr: string) => getJson<ScheduleResponse>(`${BASE}/club-schedule-season/${abbr}/now`);

// ---------- Standings ----------
export type Standing = {
  teamAbbrev: L10n;
  teamName: L10n;
  teamCommonName: L10n;
  conferenceAbbrev: string;
  conferenceName: string;
  divisionAbbrev: string;
  divisionName: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  pointPctg: number;
  goalFor: number;
  goalAgainst: number;
  goalDifferential: number;
  regulationWins: number;
  regulationPlusOtWins: number;
  streakCode?: string;
  streakCount?: number;
  l10Wins: number;
  l10Losses: number;
  l10OtLosses: number;
  homeWins: number;
  homeLosses: number;
  homeOtLosses: number;
  roadWins: number;
  roadLosses: number;
  roadOtLosses: number;
  leagueSequence: number;
  conferenceSequence: number;
  divisionSequence: number;
  wildcardSequence: number;
  clinchIndicator?: string;
};
export const fetchStandings = () => getJson<{ standings: Standing[] }>(`${BASE}/standings/now`);

// ---------- Roster ----------
export type RosterPlayer = {
  id: number;
  firstName: L10n;
  lastName: L10n;
  sweaterNumber?: number;
  positionCode: 'C' | 'L' | 'R' | 'D' | 'G';
  shootsCatches: string;
  heightInInches: number;
  weightInPounds: number;
  birthDate: string;
  birthCountry: string;
};
export type Roster = { forwards: RosterPlayer[]; defensemen: RosterPlayer[]; goalies: RosterPlayer[] };
export const fetchRoster = (abbr: string) => getJson<Roster>(`${BASE}/roster/${abbr}/current`);

// ---------- Team stats ----------
export type SkaterStat = {
  playerId: number;
  firstName: L10n;
  lastName: L10n;
  positionCode: string;
  gamesPlayed: number;
  goals: number;
  assists: number;
  points: number;
  plusMinus: number;
  penaltyMinutes: number;
  powerPlayGoals: number;
  shorthandedGoals: number;
  gameWinningGoals: number;
  shots: number;
  shootingPctg: number;
  avgTimeOnIcePerGame: number;
  faceoffWinPctg: number;
};
export type GoalieStat = {
  playerId: number;
  firstName: L10n;
  lastName: L10n;
  gamesPlayed: number;
  gamesStarted: number;
  wins: number;
  losses: number;
  overtimeLosses: number;
  goalsAgainstAverage: number;
  savePercentage: number;
  shutouts: number;
};
export type ClubStats = { skaters: SkaterStat[]; goalies: GoalieStat[] };
export const fetchClubStats = (abbr: string) => getJson<ClubStats>(`${BASE}/club-stats/${abbr}/now`);

// ---------- Game center ----------
export type Goal = {
  eventId: number;
  playerId: number;
  name: L10n;
  firstName?: L10n;
  lastName?: L10n;
  teamAbbrev: L10n | string;
  timeInPeriod: string;
  strength: string;
  shotType?: string;
  goalModifier?: string;
  goalsToDate?: number;
  awayScore: number;
  homeScore: number;
  assists: { playerId: number; name: L10n; assistsToDate?: number }[];
  highlightClipSharingUrl?: string;
};
export type Penalty = {
  timeInPeriod: string;
  type: string;
  duration: number;
  committedByPlayer?: { firstName: L10n; lastName: L10n; sweaterNumber?: number };
  teamAbbrev: L10n | string;
  descKey: string;
};
export type ThreeStar = { star: number; playerId: number; teamAbbrev: string; sweaterNo?: number; name: L10n; position: string; goals?: number; assists?: number; points?: number; savePctg?: number };
export type GameLanding = Game & {
  summary?: {
    scoring?: { periodDescriptor: PeriodDescriptor; goals: Goal[] }[];
    penalties?: { periodDescriptor: PeriodDescriptor; penalties: Penalty[] }[];
    threeStars?: ThreeStar[];
  };
  matchup?: unknown;
};
export const fetchGameLanding = (id: number | string) => getJson<GameLanding>(`${BASE}/gamecenter/${id}/landing`);

export type BoxSkater = {
  playerId: number;
  sweaterNumber: number;
  name: L10n;
  position: string;
  goals: number;
  assists: number;
  points: number;
  plusMinus: number;
  pim: number;
  hits: number;
  sog: number;
  toi: string;
  blockedShots: number;
  faceoffWinningPctg?: number;
};
export type BoxGoalie = { playerId: number; sweaterNumber: number; name: L10n; toi: string; saveShotsAgainst?: string; savePctg?: number; goalsAgainst?: number; starter?: boolean; decision?: string };
export type TeamBox = { forwards: BoxSkater[]; defense: BoxSkater[]; goalies: BoxGoalie[] };
export type Boxscore = Game & { playerByGameStats?: { awayTeam: TeamBox; homeTeam: TeamBox } };
export const fetchBoxscore = (id: number | string) => getJson<Boxscore>(`${BASE}/gamecenter/${id}/boxscore`);

export type RightRail = {
  teamGameStats?: { category: string; awayValue: number | string; homeValue: number | string }[];
  seasonSeries?: Game[];
  seasonSeriesWins?: { awayTeamWins: number; homeTeamWins: number };
  linescore?: { byPeriod: { periodDescriptor: PeriodDescriptor; away: number; home: number }[]; totals: { away: number; home: number } };
};
export const fetchRightRail = (id: number | string) => getJson<RightRail>(`${BASE}/gamecenter/${id}/right-rail`);

// ---------- Odds (sportsbook partner feed shown on NHL.com, game-day only) ----------
export type OddsLine = { description: string; value: number; qualifier: string };
export type PartnerGame = {
  gameId: number;
  homeTeam: { abbrev: string; odds: OddsLine[] };
  awayTeam: { abbrev: string; odds: OddsLine[] };
};
export type PartnerOdds = { lastUpdatedUTC: string; bettingPartner: { name: string; siteUrl?: string }; games: PartnerGame[] };
export const fetchOdds = (country: 'US' | 'CA' = 'US') => getJson<PartnerOdds>(`${BASE}/partner-game/${country}/now`);

// ---------- Player ----------
export type SeasonTotal = {
  season: number;
  gameTypeId: number;
  leagueAbbrev: string;
  teamName: L10n;
  gamesPlayed: number;
  goals?: number;
  assists?: number;
  points?: number;
  plusMinus?: number;
  wins?: number;
  losses?: number;
  goalsAgainstAvg?: number;
  savePctg?: number;
};
export type PlayerLanding = {
  playerId: number;
  firstName: L10n;
  lastName: L10n;
  currentTeamAbbrev?: string;
  fullTeamName?: L10n;
  sweaterNumber?: number;
  position: string;
  heightInInches: number;
  weightInPounds: number;
  birthDate: string;
  birthCity?: L10n;
  birthStateProvince?: L10n;
  birthCountry?: string;
  shootsCatches: string;
  draftDetails?: { year: number; teamAbbrev: string; round: number; pickInRound: number; overallPick: number };
  featuredStats?: {
    season: number;
    regularSeason?: { subSeason?: Record<string, number>; career?: Record<string, number> };
  };
  careerTotals?: { regularSeason?: Record<string, number>; playoffs?: Record<string, number> };
  last5Games?: {
    gameId: number;
    gameDate: string;
    opponentAbbrev: string;
    homeRoadFlag: 'H' | 'R';
    goals?: number;
    assists?: number;
    points?: number;
    plusMinus?: number;
    toi?: string;
    shots?: number;
    savePctg?: number;
    goalsAgainst?: number;
    decision?: string;
  }[];
  seasonTotals?: SeasonTotal[];
  badges?: { title: L10n }[];
};
export const fetchPlayer = (id: number | string) => getJson<PlayerLanding>(`${BASE}/player/${id}/landing`);

// ---------- Helpers ----------
export const t = (v: L10n | string | undefined): string => (typeof v === 'string' ? v : (v?.default ?? ''));
export const fullName = (p: { firstName: L10n; lastName: L10n }) => `${t(p.firstName)} ${t(p.lastName)}`;
