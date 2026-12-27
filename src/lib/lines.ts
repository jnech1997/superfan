/**
 * Estimate forward lines and defense pairs from one game's box score.
 * No free public API publishes official line combinations, so this ranks players
 * by time on ice (TOI) at each position. It is a good approximation, not the official lines.
 */
import type { BoxGoalie, BoxSkater } from '@/api/nhl';
import { toiSeconds } from './format';

export type Slot = { pos: 'LW' | 'C' | 'RW' | 'D'; player?: BoxSkater };
export type EstimatedLines = { forwards: Slot[][]; defense: Slot[][]; starter?: BoxGoalie; backup?: BoxGoalie };

const byToi = (a: BoxSkater, b: BoxSkater) => toiSeconds(b.toi) - toiSeconds(a.toi);

export function estimateLines(fwds: BoxSkater[], dmen: BoxSkater[], goalies: BoxGoalie[]): EstimatedLines {
  const sorted = [...fwds].sort(byToi);
  const nLines = Math.min(4, Math.ceil(sorted.length / 3));
  const lines: Slot[][] = Array.from({ length: nLines }, () => [{ pos: 'LW' }, { pos: 'C' }, { pos: 'RW' }]);
  const used = new Set<number>();
  const posMap = { L: 'LW', C: 'C', R: 'RW' } as const;

  // Pass 1: put each player in the highest open slot of their own position.
  for (const p of sorted) {
    const pos = posMap[p.position as keyof typeof posMap];
    const slot = lines.flat().find((s) => s.pos === pos && !s.player);
    if (slot) {
      slot.player = p;
      used.add(p.playerId);
    }
  }
  // Pass 2: off-position players fill the open slots, highest TOI first.
  for (const p of sorted) {
    if (used.has(p.playerId)) continue;
    const slot = lines.flat().find((s) => !s.player);
    if (!slot) break;
    slot.player = p;
    used.add(p.playerId);
  }

  const d = [...dmen].sort(byToi);
  const defense: Slot[][] = [];
  for (let i = 0; i < d.length; i += 2) {
    defense.push([
      { pos: 'D', player: d[i] },
      { pos: 'D', player: d[i + 1] },
    ]);
  }

  const g = [...goalies].sort((a, b) => toiSeconds(b.toi) - toiSeconds(a.toi));
  const starter = goalies.find((x) => x.starter) ?? g[0];
  const backup = goalies.find((x) => x.playerId !== starter?.playerId);
  return { forwards: lines, defense, starter, backup };
}
