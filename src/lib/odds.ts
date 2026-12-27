import type { OddsLine, PartnerGame } from '@/api/nhl';

export type SideOdds = { moneyline?: number; puckLine?: { line: string; price: number }; implied?: number };
export type GameOdds = { home: SideOdds; away: SideOdds; total?: { line: string; over?: number; under?: number } };

const find = (lines: OddsLine[], d: string) => lines.find((l) => l.description === d);

/** American odds to raw implied probability (still includes the bookmaker margin). */
export function impliedProb(american: number): number {
  return american < 0 ? -american / (-american + 100) : 100 / (american + 100);
}

export const fmtAmerican = (v?: number) => (v == null ? '–' : v > 0 ? `+${v}` : `${v}`);

export function parseOdds(g: PartnerGame): GameOdds {
  const side = (lines: OddsLine[]): SideOdds => {
    const ml = find(lines, 'MONEY_LINE_2_WAY');
    const pl = find(lines, 'PUCK_LINE');
    return { moneyline: ml?.value, puckLine: pl ? { line: pl.qualifier, price: pl.value } : undefined };
  };
  const home = side(g.homeTeam.odds);
  const away = side(g.awayTeam.odds);

  // Remove the bookmaker margin so the two win chances add up to 100%.
  if (home.moneyline != null && away.moneyline != null) {
    const h = impliedProb(home.moneyline);
    const a = impliedProb(away.moneyline);
    home.implied = h / (h + a);
    away.implied = a / (h + a);
  }

  // The feed lists the over on one team and the under on the other.
  const ou = [...g.homeTeam.odds, ...g.awayTeam.odds].filter((l) => l.description === 'OVER_UNDER');
  const over = ou.find((l) => l.qualifier.startsWith('O'));
  const under = ou.find((l) => l.qualifier.startsWith('U'));
  const total = over || under ? { line: (over ?? under)!.qualifier.slice(1), over: over?.value, under: under?.value } : undefined;

  return { home, away, total };
}
