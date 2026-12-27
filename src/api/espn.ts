/**
 * ESPN public APIs. No key needed. Unofficial, so fields can change.
 * - Hockey uses ESPN only for news, transactions, and injuries (the NHL API has the rest).
 * - Football, basketball, and baseball use ESPN for everything.
 *
 * Content policy: the app reads only facts (scores, stats, schedules, standings, names, numbers,
 * injury status). It never shows article text, recaps, or written injury notes, even where a response
 * includes them. Logo and headshot URLs are built in src/lib/images.ts, not read from responses.
 */
import { SPORTS, type Sport } from '@/constants/sports';

import { getJson, HttpError } from './client';

const site = (s: Sport) => `https://site.api.espn.com/apis/site/v2/sports/${SPORTS[s].espn}`;
const web = (s: Sport) => `https://site.web.api.espn.com/apis/common/v3/sports/${SPORTS[s].espn}`;
const core = (s: Sport) => {
  const [sport, league] = SPORTS[s].espn.split('/');
  return `https://sports.core.api.espn.com/v2/sports/${sport}/leagues/${league}`;
};

// ---------- News, transactions, injuries (all sports) ----------
export type Article = {
  id: number;
  type: 'Story' | 'HeadlineNews' | 'Recap' | 'Preview' | 'Media' | string;
  headline: string;
  published: string;
  links?: { web?: { href: string } };
  premium?: boolean;
};
export const fetchNews = async (sport: Sport, espnTeamId?: string, limit = 40) => {
  const q = espnTeamId ? `team=${espnTeamId}&limit=${limit}` : `limit=${limit}`;
  const res = await getJson<{ articles: Article[] }>(`${site(sport)}/news?${q}`);
  return res.articles ?? [];
};

export type Transaction = {
  date: string;
  description: string;
  team?: { abbreviation: string; displayName: string };
};
export const fetchTransactions = async (sport: Sport, espnTeamId?: string, limit = 40) => {
  const q = espnTeamId ? `team=${espnTeamId}&limit=${limit}` : `limit=${limit}`;
  const res = await getJson<{ transactions: Transaction[]; team?: Transaction['team'] }>(`${site(sport)}/transactions?${q}`);
  // A team-filtered response puts the team at the top level, not on each item.
  return (res.transactions ?? []).map((tx) => ({ ...tx, team: tx.team ?? res.team }));
};

export const isTrade = (tx: Transaction) => /\b(trad(e|ed)|acquired)\b/i.test(tx.description);

export type Injury = {
  id: string;
  status: string;
  date: string;
  athlete: { id?: string; displayName: string; position?: { abbreviation: string } };
  details?: { type?: string; returnDate?: string; fantasyStatus?: { abbreviation: string } };
};
/** League-wide feed, filtered to one team. Used for hockey (small feed). */
export const fetchTeamInjuries = async (sport: Sport, espnTeamId: string): Promise<Injury[]> => {
  const res = await getJson<{ injuries: { id: string; injuries: Injury[] }[] }>(`${site(sport)}/injuries`);
  // Keep only facts. Drop the written comments.
  return (res.injuries?.find((g) => g.id === espnTeamId)?.injuries ?? []).map(({ id, status, date, athlete, details }) => ({
    id,
    status,
    date,
    athlete,
    details,
  }));
};

// ---------- Games ----------
export type EState = 'pre' | 'in' | 'post';

export type ESide = {
  id: string;
  abbr: string;
  name: string;
  short: string;
  homeAway: 'home' | 'away';
  score?: number;
  winner?: boolean;
  record?: string;
  linescores: string[];
  hits?: number;
  errors?: number;
};

/** One game in a normalized shape. Built from scoreboard, schedule, and summary responses. */
export type EGame = {
  id: string;
  sport: Sport;
  date: string;
  state: EState;
  completed: boolean;
  /** "Final", "Final/OT", "3:04 - 1st", "Top 5th", "Postponed"... */
  detail: string;
  statusName: string;
  period: number;
  home: ESide;
  away: ESide;
  venue?: string;
  broadcasts: string[];
  seasonType?: number;
  week?: number;
};

type RawScore = string | { value?: number; displayValue?: string } | undefined;
type RawCompetitor = {
  id: string;
  homeAway: 'home' | 'away';
  winner?: boolean;
  score?: RawScore;
  team: { id: string; abbreviation: string; displayName: string; shortDisplayName?: string; name?: string; nickname?: string };
  linescores?: { displayValue?: string; value?: number }[];
  records?: { type: string; summary: string }[];
  record?: { type: string; displayValue?: string; summary?: string }[] | string;
  hits?: number;
  errors?: number;
};
type RawStatus = {
  period?: number;
  type: { name: string; state: EState; completed: boolean; detail?: string; shortDetail?: string; description?: string };
};
type RawCompetition = {
  date?: string;
  competitors: RawCompetitor[];
  status?: RawStatus;
  venue?: { fullName?: string };
  broadcasts?: ({ names?: string[] } | { media?: { shortName?: string } })[];
  geoBroadcasts?: { media?: { shortName?: string } }[];
};
export type RawEvent = {
  id: string;
  date: string;
  status?: RawStatus;
  competitions: RawCompetition[];
  seasonType?: { type?: number };
  season?: { type?: number };
  week?: { number?: number };
};

const num = (s: RawScore) => {
  if (s == null) return undefined;
  const v = typeof s === 'string' ? parseFloat(s) : (s.value ?? parseFloat(s.displayValue ?? ''));
  return Number.isFinite(v) ? v : undefined;
};

function side(c: RawCompetitor): ESide {
  const total =
    c.records?.find((r) => r.type === 'total')?.summary ??
    (Array.isArray(c.record) ? (c.record.find((r) => r.type === 'total')?.displayValue ?? c.record[0]?.summary) : c.record);
  return {
    id: c.team.id ?? c.id,
    abbr: c.team.abbreviation,
    name: c.team.displayName,
    short: c.team.shortDisplayName ?? c.team.nickname ?? c.team.name ?? c.team.abbreviation,
    homeAway: c.homeAway,
    score: num(c.score),
    winner: c.winner,
    record: total,
    linescores: (c.linescores ?? []).map((l) => l.displayValue ?? String(l.value ?? '')),
    hits: c.hits,
    errors: c.errors,
  };
}

function broadcastNames(c: RawCompetition): string[] {
  const names = new Set<string>();
  for (const b of c.broadcasts ?? []) {
    if ('names' in b) b.names?.forEach((n) => names.add(n));
    else if ('media' in b && b.media?.shortName) names.add(b.media.shortName);
  }
  return [...names];
}

export function toGame(sport: Sport, e: RawEvent): EGame {
  const c = e.competitions[0];
  const st = c.status ?? e.status;
  const home = c.competitors.find((x) => x.homeAway === 'home') ?? c.competitors[0];
  const away = c.competitors.find((x) => x.homeAway === 'away') ?? c.competitors[1];
  return {
    id: e.id,
    sport,
    date: c.date ?? e.date,
    state: st?.type.state ?? 'pre',
    completed: !!st?.type.completed,
    detail: st?.type.shortDetail ?? st?.type.detail ?? '',
    statusName: st?.type.name ?? '',
    period: st?.period ?? 0,
    home: side(home),
    away: side(away),
    venue: c.venue?.fullName,
    broadcasts: broadcastNames(c),
    seasonType: e.seasonType?.type ?? e.season?.type,
    week: e.week?.number,
  };
}

export const isLiveE = (g?: EGame) => g?.state === 'in';
export const isFinalE = (g?: EGame) => g?.state === 'post' && g.completed;
export const isUpcomingE = (g?: EGame) => g?.state === 'pre';

// ---------- Scoreboard ----------
export type CalendarEntry = { label: string; seasonType: number; week: number; startDate: string; endDate: string };
export type Scoreboard = {
  games: EGame[];
  /** YYYYMMDD for day-based sports. */
  day?: string;
  week?: { number: number; seasonType: number };
  calendar: CalendarEntry[];
};

type RawScoreboard = {
  events?: RawEvent[];
  day?: { date: string };
  week?: { number: number };
  season?: { type: number };
  leagues?: { calendar?: ({ value: string; entries?: { label: string; value: string; startDate: string; endDate: string }[] } | string)[] }[];
};

export type ScoreQuery = { date?: string; week?: number; seasonType?: number };

export async function fetchScoreboard(sport: Sport, q: ScoreQuery = {}): Promise<Scoreboard> {
  const params = new URLSearchParams();
  if (q.date) params.set('dates', q.date);
  if (q.week != null) params.set('week', String(q.week));
  if (q.seasonType != null) params.set('seasontype', String(q.seasonType));
  const res = await getJson<RawScoreboard>(`${site(sport)}/scoreboard?${params}`);
  const cal = res.leagues?.[0]?.calendar ?? [];
  const calendar: CalendarEntry[] = cal.flatMap((c) =>
    typeof c === 'string'
      ? []
      : (c.entries ?? []).map((e) => ({ label: e.label, seasonType: Number(c.value), week: Number(e.value), startDate: e.startDate, endDate: e.endDate })),
  );
  return {
    games: (res.events ?? []).map((e) => toGame(sport, e)),
    day: res.day?.date?.replace(/-/g, ''),
    week: res.week && res.season ? { number: res.week.number, seasonType: res.season.type } : undefined,
    calendar,
  };
}

// ---------- Team ----------
export type StatItem = { name: string; value?: number; displayValue?: string; abbreviation?: string; displayName?: string; label?: string };

export type TeamInfo = {
  standingSummary?: string;
  record?: string;
  stats: Record<string, number>;
};
export async function fetchTeamInfo(sport: Sport, espnId: string): Promise<TeamInfo> {
  const res = await getJson<{ team: { standingSummary?: string; record?: { items?: { type: string; summary: string; stats: StatItem[] }[] } } }>(
    `${site(sport)}/teams/${espnId}`,
  );
  const total = res.team.record?.items?.find((i) => i.type === 'total') ?? res.team.record?.items?.[0];
  return {
    standingSummary: res.team.standingSummary,
    record: total?.summary,
    stats: Object.fromEntries((total?.stats ?? []).map((s) => [s.name, s.value ?? 0])),
  };
}

/**
 * Full season schedule (regular season and postseason). In the off-season the new
 * schedule has no results yet, so the previous season is added for results and form.
 */
export async function fetchTeamSchedule(sport: Sport, espnId: string): Promise<EGame[]> {
  type Res = { events?: RawEvent[]; requestedSeason?: { year: number } };
  const get = (extra = '') => getJson<Res>(`${site(sport)}/teams/${espnId}/schedule${extra}`).catch(() => ({}) as Res);
  const reg = await get();
  const year = reg.requestedSeason?.year;
  const post = year ? await get(`?season=${year}&seasontype=3`) : {};
  let events = [...(reg.events ?? []), ...(post.events ?? [])];
  if (year && !events.some((e) => e.competitions[0]?.status?.type.completed)) {
    const [prev, prevPost] = await Promise.all([get(`?season=${year - 1}`), get(`?season=${year - 1}&seasontype=3`)]);
    events = [...(prev.events ?? []), ...(prevPost.events ?? []), ...events];
  }
  const seen = new Set<string>();
  const games = events
    .filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)))
    .map((e) => toGame(sport, e))
    .sort((a, b) => a.date.localeCompare(b.date));

  // The schedule feed has no score for games in progress (it fills in at the final).
  // When a game is live, take its live data from the current scoreboard.
  if (games.some(isLiveE)) {
    const board = await fetchScoreboard(sport).catch(() => undefined);
    const live = new Map((board?.games ?? []).map((g) => [g.id, g]));
    return games.map((g) => {
      const b = live.get(g.id);
      return b ? { ...b, seasonType: g.seasonType ?? b.seasonType, week: g.week ?? b.week } : g;
    });
  }
  return games;
}

export type RosterAthlete = {
  id: string;
  displayName: string;
  shortName?: string;
  jersey?: string;
  position?: { abbreviation: string; displayName?: string };
  displayHeight?: string;
  displayWeight?: string;
  age?: number;
  experience?: { years: number };
  injuries?: { status: string; date: string }[];
  status?: { name: string };
};
export type RosterGroup = { title: string; players: RosterAthlete[] };

const GROUP_TITLE: Record<string, string> = {
  offense: 'Offense',
  defense: 'Defense',
  specialTeam: 'Special teams',
  injuredReserveOrOut: 'Injured reserve / out',
  suspended: 'Suspended',
  practiceSquad: 'Practice squad',
};

export async function fetchRoster(sport: Sport, espnId: string): Promise<RosterGroup[]> {
  const res = await getJson<{ athletes: (RosterAthlete | { position: string; items: RosterAthlete[] })[] }>(`${site(sport)}/teams/${espnId}/roster`);
  const pick = (a: RosterAthlete): RosterAthlete => ({
    id: a.id,
    displayName: a.displayName,
    shortName: a.shortName,
    jersey: a.jersey,
    position: a.position,
    displayHeight: a.displayHeight,
    displayWeight: a.displayWeight,
    age: a.age,
    experience: a.experience,
    injuries: a.injuries?.map(({ status, date }) => ({ status, date })),
    status: a.status,
  });
  const list = res.athletes ?? [];
  if (list.length && 'items' in list[0]) {
    return (list as { position: string; items: RosterAthlete[] }[])
      .filter((g) => g.items.length)
      .map((g) => ({ title: GROUP_TITLE[g.position] ?? g.position, players: g.items.map(pick) }));
  }
  // Basketball returns one flat list. Group it by position.
  const flat = (list as RosterAthlete[]).map(pick);
  const groups = new Map<string, RosterAthlete[]>();
  for (const a of flat) {
    const k = a.position?.displayName ?? 'Other';
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  return [...groups.entries()].map(([title, players]) => ({ title: `${title}s`.replace(/ss$/, 's'), players }));
}

/** Injuries from the roster feed: status and date only. */
export function rosterInjuries(groups: RosterGroup[]): Injury[] {
  return groups
    .flatMap((g) => g.players)
    .filter((p) => p.injuries?.length)
    .map((p) => ({
      id: p.id,
      status: p.injuries![0].status,
      date: p.injuries![0].date,
      athlete: { id: p.id, displayName: p.displayName, position: p.position },
    }));
}

export type TeamStatCategory = { name: string; displayName: string; stats: { name: string; displayName: string; abbreviation: string; displayValue: string; rank?: string }[] };
export async function fetchTeamStats(sport: Sport, espnId: string): Promise<TeamStatCategory[]> {
  const res = await getJson<{
    results?: { stats?: { categories?: { name: string; displayName: string; stats: (StatItem & { rankDisplayValue?: string })[] }[] } };
  }>(`${site(sport)}/teams/${espnId}/statistics`);
  // ESPN repeats some stats inside a category (NFL receivingYards, MLB pitching losses). Keep the first.
  const unique = <T extends { name: string }>(list: T[]) => list.filter((x, i) => list.findIndex((y) => y.name === x.name) === i);
  return (res.results?.stats?.categories ?? []).map((c) => ({
    name: c.name,
    displayName: c.displayName,
    stats: unique(c.stats ?? []).map((s) => ({
      name: s.name,
      displayName: s.displayName ?? s.name,
      abbreviation: s.abbreviation ?? '',
      displayValue: s.displayValue ?? String(s.value ?? ''),
      rank: s.rankDisplayValue,
    })),
  }));
}

/** ESPN numbers seasons by the year they end in (NBA 2026-27 = 2027). */
export function seasonYear(sport: Sport, d = new Date()): number {
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  if (sport === 'nba' || sport === 'nhl') return m >= 9 ? y + 1 : y;
  if (sport === 'nfl') return m <= 2 ? y - 1 : y;
  return m <= 2 ? y - 1 : y; // MLB
}

export type Leader = { category: string; label: string; athleteId: string; displayValue: string; value: number };

/** Season leaders for one team. Athlete names come from the roster, so no extra calls are needed. */
export async function fetchTeamLeaders(sport: Sport, espnId: string): Promise<Leader[]> {
  type Res = {
    categories?: { name: string; displayName: string; leaders?: { displayValue: string; value: number; athlete?: { $ref: string } }[] }[];
  };
  const get = (year: number) =>
    getJson<Res>(`${core(sport)}/seasons/${year}/types/2/teams/${espnId}/leaders`).catch((e) => {
      if (e instanceof HttpError && e.status === 404) return {} as Res;
      throw e;
    });
  const y = seasonYear(sport);
  let res = await get(y);
  // Before a season starts, show the previous season.
  if (!res.categories?.some((c) => c.leaders?.length)) res = await get(y - 1);
  return (res.categories ?? []).flatMap((c) => {
    const l = c.leaders?.[0];
    const id = l?.athlete?.$ref.match(/athletes\/(\d+)/)?.[1];
    return l && id ? [{ category: c.name, label: c.displayName, athleteId: id, displayValue: l.displayValue, value: l.value }] : [];
  });
}

// ---------- Standings ----------
export type StandingRow = {
  teamId: string;
  abbr: string;
  name: string;
  stats: Record<string, { value?: number; display: string }>;
};
export type StandingGroup = { name: string; abbr: string; rows: StandingRow[] };
export type StandingConf = { name: string; abbr: string; divisions: StandingGroup[] };

type RawStandNode = {
  name: string;
  abbreviation: string;
  children?: RawStandNode[];
  standings?: { entries: { team: { id: string; abbreviation: string; displayName: string }; stats: (StatItem & { type?: string; summary?: string })[] }[] };
};

export async function fetchStandings(sport: Sport): Promise<StandingConf[]> {
  const res = await getJson<RawStandNode>(`https://site.api.espn.com/apis/v2/sports/${SPORTS[sport].espn}/standings?level=3`);
  const toRow = (e: NonNullable<RawStandNode['standings']>['entries'][number]): StandingRow => ({
    teamId: e.team.id,
    abbr: e.team.abbreviation,
    name: e.team.displayName,
    stats: Object.fromEntries((e.stats ?? []).map((s) => [s.name, { value: s.value, display: s.displayValue ?? s.summary ?? String(s.value ?? '') }])),
  });
  return (res.children ?? []).map((conf) => ({
    name: conf.name,
    abbr: conf.abbreviation,
    divisions: (conf.children ?? [conf]).map((d) => ({ name: d.name, abbr: d.abbreviation, rows: (d.standings?.entries ?? []).map(toRow) })),
  }));
}

// ---------- Game summary ----------
export type BoxCategory = { name: string; labels: string[]; totals?: string[]; athletes: { id: string; name: string; jersey?: string; starter?: boolean; stats: string[] }[] };
export type TeamBox = { teamId: string; abbr: string; categories: BoxCategory[] };
export type ScoringPlay = { id: string; text: string; type?: string; period: string; clock?: string; teamId?: string; awayScore: number; homeScore: number };
export type GameLeader = { teamId: string; category: string; athleteId: string; name: string; displayValue: string };
export type PickOdds = {
  provider: string;
  details?: string;
  overUnder?: number;
  spread?: number;
  overOdds?: number;
  underOdds?: number;
  home: { moneyLine?: number; spreadOdds?: number };
  away: { moneyLine?: number; spreadOdds?: number };
};
export type Summary = {
  game: EGame;
  teamStats: { label: string; away: string; home: string }[];
  box: TeamBox[];
  scoring: ScoringPlay[];
  leaders: GameLeader[];
  odds?: PickOdds;
  series?: { title: string; summary: string; games: EGame[] };
  attendance?: number;
};

type RawSummary = {
  header: { id: string; competitions: (RawCompetition & { id: string })[]; season?: { type?: number }; week?: number };
  gameInfo?: { venue?: { fullName?: string }; attendance?: number };
  boxscore?: {
    teams?: { team: { id: string; abbreviation: string }; statistics: (StatItem & { label?: string; stats?: StatItem[] })[] }[];
    players?: {
      team: { id: string; abbreviation: string };
      statistics: {
        name?: string;
        text?: string;
        type?: string;
        labels: string[];
        totals?: string[];
        athletes?: { athlete: { id: string; displayName: string; jersey?: string }; starter?: boolean; stats: string[]; didNotPlay?: boolean }[];
      }[];
    }[];
  };
  scoringPlays?: { id: string; text: string; type?: { text?: string; abbreviation?: string }; period?: { number: number; displayValue?: string }; clock?: { displayValue?: string }; team?: { id: string }; awayScore: number; homeScore: number }[];
  plays?: { id: string; text: string; scoringPlay?: boolean; period?: { number: number; type?: string; displayValue?: string }; team?: { id: string }; awayScore: number; homeScore: number }[];
  leaders?: { team: { id: string }; leaders?: { name: string; displayName: string; leaders?: { displayValue: string; athlete: { id: string; displayName: string } }[] }[] }[];
  pickcenter?: {
    provider?: { name?: string };
    details?: string;
    overUnder?: number;
    spread?: number;
    overOdds?: number;
    underOdds?: number;
    homeTeamOdds?: { moneyLine?: number; spreadOdds?: number };
    awayTeamOdds?: { moneyLine?: number; spreadOdds?: number };
  }[];
  seasonseries?: { title?: string; summary?: string; events?: (RawCompetition & { id: string; date: string; statusType?: RawStatus['type'] })[] }[];
};

const CATEGORY_TITLE: Record<string, string> = {
  passing: 'Passing',
  rushing: 'Rushing',
  receiving: 'Receiving',
  fumbles: 'Fumbles',
  defensive: 'Defense',
  interceptions: 'Interceptions',
  kickReturns: 'Kick returns',
  puntReturns: 'Punt returns',
  kicking: 'Kicking',
  punting: 'Punting',
  batting: 'Batting',
  pitching: 'Pitching',
};

const MLB_TEAM_STATS: Record<string, [string, string][]> = {
  batting: [
    ['hits', 'Hits'],
    ['homeRuns', 'Home runs'],
    ['RBIs', 'RBI'],
    ['walks', 'Walks'],
    ['strikeouts', 'Strikeouts'],
    ['stolenBases', 'Stolen bases'],
    ['runnersLeftOnBase', 'Left on base'],
  ],
  pitching: [['pitches', 'Pitches thrown']],
  fielding: [['errors', 'Errors']],
};

export async function fetchSummary(sport: Sport, eventId: string): Promise<Summary> {
  const d = await getJson<RawSummary>(`${site(sport)}/summary?event=${eventId}`);
  const comp = d.header.competitions[0];
  const game = toGame(sport, { id: d.header.id, date: comp.date ?? '', competitions: [comp], season: d.header.season, week: d.header.week ? { number: d.header.week } : undefined });
  if (!game.venue && d.gameInfo?.venue?.fullName) game.venue = d.gameInfo.venue.fullName;

  // Team stats. Baseball nests stats in groups (batting, pitching, fielding) that reuse names
  // such as `hits`, so pick named stats from each group. Other sports list stats flat.
  const [ta, th] = [game.away.id, game.home.id].map((id) => d.boxscore?.teams?.find((t) => t.team.id === id));
  const flat = (t?: typeof ta): StatItem[] => {
    const out = new Map<string, StatItem>();
    for (const s of t?.statistics ?? []) {
      if (!s.stats) {
        if (!out.has(s.name)) out.set(s.name, s);
        continue;
      }
      for (const [name, label] of MLB_TEAM_STATS[s.name] ?? []) {
        const x = s.stats.find((y) => y.name === name);
        if (x) out.set(`${s.name}.${name}`, { ...x, name: `${s.name}.${name}`, label });
      }
    }
    return [...out.values()];
  };
  const awayStats = flat(ta);
  const homeStats = new Map(flat(th).map((s) => [s.name, s]));
  const teamStats = awayStats
    .filter((s) => homeStats.has(s.name))
    .map((s) => ({ label: s.label ?? s.displayName ?? s.abbreviation ?? s.name, away: s.displayValue ?? '', home: homeStats.get(s.name)!.displayValue ?? '' }));

  const box: TeamBox[] = (d.boxscore?.players ?? []).map((p) => ({
    teamId: p.team.id,
    abbr: p.team.abbreviation,
    categories: (p.statistics ?? [])
      .filter((c) => c.athletes?.length)
      .map((c, i) => ({
        name: CATEGORY_TITLE[c.name ?? c.type ?? ''] ?? (sport === 'mlb' ? (i === 0 ? 'Batting' : 'Pitching') : sport === 'nba' ? 'Players' : (c.text ?? c.name ?? 'Stats')),
        labels: c.labels ?? [],
        totals: c.totals,
        athletes: (c.athletes ?? [])
          .filter((a) => !a.didNotPlay && a.stats?.length)
          .map((a) => ({ id: a.athlete.id, name: a.athlete.displayName, jersey: a.athlete.jersey, starter: a.starter, stats: a.stats })),
      })),
  }));

  const pLabel = (n: number, extra?: string) => (sport === 'mlb' ? `${extra ?? ''} ${n}`.trim() : n > 4 ? 'OT' : `Q${n}`);
  const scoring: ScoringPlay[] = d.scoringPlays?.length
    ? d.scoringPlays.map((p) => ({
        id: p.id,
        text: p.text,
        type: p.type?.abbreviation ?? p.type?.text,
        period: pLabel(p.period?.number ?? 0),
        clock: p.clock?.displayValue,
        teamId: p.team?.id,
        awayScore: p.awayScore,
        homeScore: p.homeScore,
      }))
    : sport === 'mlb'
      ? (d.plays ?? [])
          .filter((p) => p.scoringPlay)
          .map((p) => ({
            id: p.id,
            text: p.text,
            period: pLabel(p.period?.number ?? 0, p.period?.type),
            teamId: p.team?.id,
            awayScore: p.awayScore,
            homeScore: p.homeScore,
          }))
      : [];

  // A category has no `leaders` array when nobody qualifies (for example, a team with zero sacks).
  const leaders: GameLeader[] = (d.leaders ?? []).flatMap((t) =>
    (t.leaders ?? []).flatMap((cat) =>
      (cat.leaders ?? [])
        .filter((l) => l.athlete)
        .slice(0, 1)
        .map((l) => ({ teamId: t.team.id, category: cat.displayName, athleteId: l.athlete.id, name: l.athlete.displayName, displayValue: l.displayValue })),
    ),
  );

  const pc = d.pickcenter?.[0];
  const odds: PickOdds | undefined = pc
    ? {
        provider: pc.provider?.name ?? 'Sportsbook',
        details: pc.details,
        overUnder: pc.overUnder,
        spread: pc.spread,
        overOdds: pc.overOdds,
        underOdds: pc.underOdds,
        home: { moneyLine: pc.homeTeamOdds?.moneyLine, spreadOdds: pc.homeTeamOdds?.spreadOdds },
        away: { moneyLine: pc.awayTeamOdds?.moneyLine, spreadOdds: pc.awayTeamOdds?.spreadOdds },
      }
    : undefined;

  const ss = d.seasonseries?.[0];
  const series = ss?.events?.length
    ? {
        title: ss.title ?? 'Season series',
        summary: ss.summary ?? '',
        games: ss.events.map((e) =>
          toGame(sport, { id: e.id, date: e.date, competitions: [{ ...e, status: e.statusType ? { type: e.statusType } : undefined }] }),
        ),
      }
    : undefined;

  return { game, teamStats, box, scoring, leaders, odds, series, attendance: d.gameInfo?.attendance };
}

// ---------- Athlete ----------
export type Athlete = {
  id: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  jersey?: string;
  position?: string;
  team?: { id: string; abbreviation: string; displayName: string };
  displayHeight?: string;
  displayWeight?: string;
  age?: number;
  displayDOB?: string;
  displayBirthPlace?: string;
  displayDraft?: string;
  displayExperience?: string;
  college?: string;
  bats?: string;
  throws?: string;
};
export type StatTable = { title: string; labels: string[]; rows: { label: string; sub?: string; stats: string[] }[] };
export type AthleteGame = { eventId: string; date: string; atVs: string; opponent: string; result?: string; score?: string; stats: string[] };
export type AthleteDetail = { athlete: Athlete; summary?: StatTable; recent?: { labels: string[]; games: AthleteGame[] }; seasons?: StatTable };

export async function fetchAthlete(sport: Sport, id: string): Promise<AthleteDetail> {
  type RawAthlete = {
    athlete: Athlete & {
      position?: { abbreviation: string };
      college?: { name?: string };
      team?: Athlete['team'];
      bats?: { displayValue?: string };
      throws?: { displayValue?: string };
    };
  };
  type RawOverview = {
    statistics?: { labels: string[]; splits: { displayName: string; stats: string[] }[] };
    gameLog?: {
      statistics?: { labels: string[]; events: { eventId: string; stats: string[] }[] }[];
      events?: Record<string, { id: string; atVs: string; gameDate: string; score?: string; gameResult?: string; opponent?: { abbreviation: string } }>;
    };
  };
  type RawStats = {
    categories?: { displayName: string; labels: string[]; statistics?: { season: { displayName: string }; teamSlug?: string; stats: string[] }[] }[];
    teams?: Record<string, { abbreviation: string }>;
  };
  const [a, o, s] = await Promise.all([
    getJson<RawAthlete>(`${web(sport)}/athletes/${id}`),
    getJson<RawOverview>(`${web(sport)}/athletes/${id}/overview`).catch(() => ({}) as RawOverview),
    getJson<RawStats>(`${web(sport)}/athletes/${id}/stats`).catch(() => ({}) as RawStats),
  ]);
  const r = a.athlete;
  const athlete: Athlete = {
    id: r.id,
    displayName: r.displayName,
    firstName: r.firstName,
    lastName: r.lastName,
    jersey: r.jersey,
    position: r.position?.abbreviation,
    team: r.team ? { id: r.team.id, abbreviation: r.team.abbreviation, displayName: r.team.displayName } : undefined,
    displayHeight: r.displayHeight,
    displayWeight: r.displayWeight,
    age: r.age,
    displayDOB: r.displayDOB,
    displayBirthPlace: r.displayBirthPlace,
    displayDraft: r.displayDraft,
    displayExperience: r.displayExperience,
    college: r.college?.name,
    bats: r.bats?.displayValue,
    throws: r.throws?.displayValue,
  };

  const summary: StatTable | undefined = o.statistics?.splits?.length
    ? { title: 'Stats', labels: o.statistics.labels, rows: o.statistics.splits.map((sp) => ({ label: sp.displayName, stats: sp.stats })) }
    : undefined;

  const log = o.gameLog?.statistics?.[0];
  const recent = log
    ? {
        labels: log.labels,
        games: (log.events ?? []).slice(0, 5).map((ev) => {
          const meta = o.gameLog?.events?.[ev.eventId];
          return {
            eventId: ev.eventId,
            date: meta?.gameDate ?? '',
            atVs: meta?.atVs ?? '',
            opponent: meta?.opponent?.abbreviation ?? '',
            result: meta?.gameResult,
            score: meta?.score,
            stats: ev.stats,
          };
        }),
      }
    : undefined;

  const cat = s.categories?.[0];
  const seasons: StatTable | undefined = cat?.statistics?.length
    ? {
        title: cat.displayName,
        labels: cat.labels,
        rows: [...cat.statistics].reverse().map((st) => ({
          label: st.season.displayName,
          sub: st.teamSlug ? s.teams?.[st.teamSlug]?.abbreviation : undefined,
          stats: st.stats,
        })),
      }
    : undefined;

  return { athlete, summary, recent, seasons };
}
