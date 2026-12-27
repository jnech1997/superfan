/**
 * React Query hooks. Each hook sets how often its data refreshes.
 * Live data polls fast; slow-changing data polls rarely.
 * Polling pauses while the app is in the background (see focusManager in _layout).
 * NHL hooks use the NHL API. Hooks that take a `sport` use ESPN and include the sport in the query key.
 */
import { useQuery } from '@tanstack/react-query';

import type { Sport } from '@/constants/sports';

import * as espn from './espn';
import * as nhl from './nhl';

const SEC = 1000;
const MIN = 60 * SEC;

const anyLive = (games?: nhl.Game[]) => !!games?.some((g) => nhl.isLive(g.gameState) || g.gameState === 'PRE');

export function useScores(date?: string) {
  return useQuery({
    queryKey: ['scores', date ?? 'now'],
    queryFn: () => nhl.fetchScores(date),
    refetchInterval: (q) => (anyLive(q.state.data?.games) ? 15 * SEC : 2 * MIN),
  });
}

export function useSchedule(abbr?: string) {
  return useQuery({
    queryKey: ['schedule', abbr],
    queryFn: () => nhl.fetchTeamSchedule(abbr!),
    enabled: !!abbr,
    refetchInterval: (q) => (anyLive(q.state.data?.games) ? 20 * SEC : 10 * MIN),
  });
}

export function useStandings() {
  return useQuery({ queryKey: ['standings'], queryFn: nhl.fetchStandings, refetchInterval: 5 * MIN, staleTime: 2 * MIN });
}

export function useRoster(abbr?: string) {
  return useQuery({ queryKey: ['roster', abbr], queryFn: () => nhl.fetchRoster(abbr!), enabled: !!abbr, staleTime: 30 * MIN });
}

export function useClubStats(abbr?: string) {
  return useQuery({
    queryKey: ['clubStats', abbr],
    queryFn: () => nhl.fetchClubStats(abbr!),
    enabled: !!abbr,
    refetchInterval: 10 * MIN,
    staleTime: 5 * MIN,
  });
}

export function useGameLanding(id?: number | string) {
  return useQuery({
    queryKey: ['landing', String(id)],
    queryFn: () => nhl.fetchGameLanding(id!),
    enabled: !!id,
    refetchInterval: (q) => {
      const s = q.state.data?.gameState;
      if (nhl.isLive(s) || s === 'PRE') return 15 * SEC;
      if (s === 'FINAL') return 2 * MIN; // Stats are finalized for a short time after the game.
      if (s === 'OFF') return false;
      return 5 * MIN;
    },
  });
}

export function useBoxscore(id?: number | string, live = false) {
  return useQuery({
    queryKey: ['boxscore', String(id)],
    queryFn: () => nhl.fetchBoxscore(id!),
    enabled: !!id,
    refetchInterval: live ? 30 * SEC : false,
  });
}

export function useRightRail(id?: number | string, live = false) {
  return useQuery({
    queryKey: ['rightRail', String(id)],
    queryFn: () => nhl.fetchRightRail(id!),
    enabled: !!id,
    refetchInterval: live ? 30 * SEC : false,
  });
}

export function useOdds() {
  return useQuery({ queryKey: ['odds'], queryFn: () => nhl.fetchOdds('US'), refetchInterval: 5 * MIN, staleTime: 2 * MIN });
}

export function usePlayer(id?: number | string) {
  return useQuery({ queryKey: ['player', String(id)], queryFn: () => nhl.fetchPlayer(id!), enabled: !!id, staleTime: 10 * MIN });
}

// ---------- ESPN: all sports ----------
export function useNews(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['news', sport, espnId ?? 'league'],
    queryFn: () => espn.fetchNews(sport, espnId),
    refetchInterval: 10 * MIN,
    staleTime: 5 * MIN,
  });
}

export function useTransactions(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['transactions', sport, espnId ?? 'league'],
    queryFn: () => espn.fetchTransactions(sport, espnId, espnId ? 40 : 100),
    refetchInterval: 30 * MIN,
    staleTime: 15 * MIN,
  });
}

/** Hockey reads the league injury feed. Other sports read injury status from the roster (the NFL feed is very large). */
export function useInjuries(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['injuries', sport, espnId],
    queryFn: async () =>
      sport === 'nhl' ? espn.fetchTeamInjuries(sport, espnId!) : espn.rosterInjuries(await espn.fetchRoster(sport, espnId!)),
    enabled: !!espnId,
    refetchInterval: 30 * MIN,
    staleTime: 15 * MIN,
  });
}

const anyLiveE = (games?: espn.EGame[]) =>
  !!games?.some((g) => espn.isLiveE(g) || (espn.isUpcomingE(g) && new Date(g.date).getTime() - Date.now() < 15 * MIN));

export function useEspnScores(sport: Sport, q: espn.ScoreQuery) {
  return useQuery({
    queryKey: ['espn', sport, 'scores', q.date ?? '', q.week ?? '', q.seasonType ?? ''],
    queryFn: () => espn.fetchScoreboard(sport, q),
    refetchInterval: (query) => (anyLiveE(query.state.data?.games) ? 15 * SEC : 2 * MIN),
  });
}

export function useEspnSchedule(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'schedule', espnId],
    queryFn: () => espn.fetchTeamSchedule(sport, espnId!),
    enabled: !!espnId,
    refetchInterval: (q) => (anyLiveE(q.state.data) ? 20 * SEC : 10 * MIN),
  });
}

export function useEspnTeamInfo(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'teamInfo', espnId],
    queryFn: () => espn.fetchTeamInfo(sport, espnId!),
    enabled: !!espnId,
    refetchInterval: 5 * MIN,
    staleTime: 2 * MIN,
  });
}

export function useEspnRoster(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'roster', espnId],
    queryFn: () => espn.fetchRoster(sport, espnId!),
    enabled: !!espnId,
    staleTime: 30 * MIN,
  });
}

export function useEspnTeamStats(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'teamStats', espnId],
    queryFn: () => espn.fetchTeamStats(sport, espnId!),
    enabled: !!espnId,
    refetchInterval: 10 * MIN,
    staleTime: 5 * MIN,
  });
}

export function useEspnLeaders(sport: Sport, espnId?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'leaders', espnId],
    queryFn: () => espn.fetchTeamLeaders(sport, espnId!),
    enabled: !!espnId,
    refetchInterval: 10 * MIN,
    staleTime: 5 * MIN,
  });
}

export function useEspnStandings(sport: Sport) {
  return useQuery({
    queryKey: ['espn', sport, 'standings'],
    queryFn: () => espn.fetchStandings(sport),
    refetchInterval: 5 * MIN,
    staleTime: 2 * MIN,
  });
}

export function useEspnSummary(sport: Sport, id?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'summary', id],
    queryFn: () => espn.fetchSummary(sport, id!),
    enabled: !!id,
    refetchInterval: (q) => {
      const g = q.state.data?.game;
      if (espn.isLiveE(g)) return 15 * SEC;
      if (espn.isFinalE(g)) return false;
      return 5 * MIN;
    },
  });
}

export function useEspnAthlete(sport: Sport, id?: string) {
  return useQuery({
    queryKey: ['espn', sport, 'athlete', id],
    queryFn: () => espn.fetchAthlete(sport, id!),
    enabled: !!id,
    staleTime: 10 * MIN,
  });
}
