import { isFinal, isLive, type Game, type PeriodDescriptor } from '@/api/nhl';

export function ordinal(n: number): string {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

export function periodLabel(p?: PeriodDescriptor): string {
  if (!p) return '';
  if (p.periodType === 'SO') return 'SO';
  if (p.periodType === 'OT') {
    const reg = p.maxRegulationPeriods ?? 3;
    const ot = p.number - reg;
    return ot > 1 ? `${ot}OT` : 'OT';
  }
  return ordinal(p.number);
}

export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const dateOf = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }) =>
  new Date(iso).toLocaleDateString([], opts);

export function relativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return dateOf(iso, { month: 'short', day: 'numeric' });
}

/** "7:00 PM", "2nd 12:34", "2nd INT", "Final/OT", "Postponed". */
export function gameStatus(g: Game): string {
  if (g.gameScheduleState && g.gameScheduleState !== 'OK') {
    return g.gameScheduleState === 'PPD' ? 'Postponed' : g.gameScheduleState === 'CNCL' ? 'Cancelled' : g.gameScheduleState;
  }
  if (isLive(g.gameState)) {
    const p = periodLabel(g.periodDescriptor);
    if (g.clock?.inIntermission) return `${p} INT`;
    if (g.periodDescriptor?.periodType === 'SO') return 'Shootout';
    return `${p} ${g.clock?.timeRemaining ?? ''}`.trim();
  }
  if (isFinal(g.gameState)) {
    const last = g.gameOutcome?.lastPeriodType ?? g.periodDescriptor?.periodType;
    return last && last !== 'REG' ? `Final/${last}` : 'Final';
  }
  if (g.gameState === 'PRE') return `Pregame · ${timeOf(g.startTimeUTC)}`;
  return timeOf(g.startTimeUTC);
}

export type Result = 'W' | 'L' | 'OTL';

/** Result of a finished game from the point of view of `abbr`. */
export function resultFor(g: Game, abbr: string): Result | undefined {
  if (!isFinal(g.gameState)) return undefined;
  const us = g.homeTeam.abbrev === abbr ? g.homeTeam : g.awayTeam;
  const them = g.homeTeam.abbrev === abbr ? g.awayTeam : g.homeTeam;
  if ((us.score ?? 0) > (them.score ?? 0)) return 'W';
  const last = g.gameOutcome?.lastPeriodType ?? g.periodDescriptor?.periodType;
  return last && last !== 'REG' ? 'OTL' : 'L';
}

export function opponentOf(g: Game, abbr: string) {
  const home = g.homeTeam.abbrev === abbr;
  return { opp: home ? g.awayTeam : g.homeTeam, us: home ? g.homeTeam : g.awayTeam, home };
}

/** "18:42" (seconds) */
export function mmss(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const toiSeconds = (toi?: string) => {
  if (!toi) return 0;
  const [m, s] = toi.split(':').map(Number);
  return m * 60 + (s || 0);
};

export const pct = (v: number | undefined, digits = 1) => (v == null ? '–' : `${(v * 100).toFixed(digits)}%`);
export const svPct = (v: number | undefined) => (v == null ? '–' : v.toFixed(3).replace(/^0/, ''));
export const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
export const height = (inches: number) => `${Math.floor(inches / 12)}'${inches % 12}"`;

export function age(birthDate: string): number {
  const b = new Date(birthDate);
  const now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a;
}

/** YYYY-MM-DD in local time. */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function seasonLabel(season: number): string {
  const s = String(season);
  return `${s.slice(0, 4)}-${s.slice(6)}`;
}
