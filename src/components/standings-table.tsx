import { StyleSheet, View } from 'react-native';

import { t, type Standing } from '@/api/nhl';
import { useColors } from '@/theme/team-theme';

import { TeamBadge, Txt } from './ui';

type RankKey = 'divisionSequence' | 'conferenceSequence' | 'leagueSequence' | 'wildcardSequence';

const COLS: { label: string; get: (s: Standing) => string | number; w: number }[] = [
  { label: 'GP', get: (s) => s.gamesPlayed, w: 30 },
  { label: 'W', get: (s) => s.wins, w: 28 },
  { label: 'L', get: (s) => s.losses, w: 28 },
  { label: 'OT', get: (s) => s.otLosses, w: 28 },
  { label: 'PTS', get: (s) => s.points, w: 36 },
  { label: 'DIFF', get: (s) => (s.goalDifferential > 0 ? `+${s.goalDifferential}` : s.goalDifferential), w: 40 },
];

export function StandingsTable({
  rows,
  highlight,
  rankKey,
  cutAfter,
}: {
  rows: Standing[];
  highlight?: string;
  rankKey: RankKey;
  /** Draw a playoff cut line after this row index. */
  cutAfter?: number;
}) {
  const c = useColors();
  return (
    <View>
      <View style={styles.row}>
        <Txt size={11} muted weight="700" style={{ flex: 1 }}>
          TEAM
        </Txt>
        {COLS.map((col) => (
          <Txt key={col.label} size={11} muted weight="700" style={{ width: col.w }} center>
            {col.label}
          </Txt>
        ))}
      </View>
      {rows.map((s, i) => {
        const abbr = t(s.teamAbbrev);
        const mine = abbr === highlight;
        return (
          <View key={abbr}>
            <View style={[styles.row, mine && { backgroundColor: c.cardAlt, borderRadius: 8 }]}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Txt size={12} muted mono style={{ width: 18 }}>
                  {s[rankKey] || i + 1}
                </Txt>
                <TeamBadge abbr={abbr} size={20} />
                <Txt size={14} weight={mine ? '800' : '600'} accent={mine}>
                  {abbr}
                </Txt>
                {s.clinchIndicator ? (
                  <Txt size={10} muted weight="700">
                    {s.clinchIndicator}
                  </Txt>
                ) : null}
              </View>
              {COLS.map((col) => (
                <Txt key={col.label} size={14} mono center style={{ width: col.w }} weight={col.label === 'PTS' ? '800' : '400'}>
                  {col.get(s)}
                </Txt>
              ))}
            </View>
            {cutAfter === i ? <View style={[styles.cut, { borderColor: c.accent }]} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4 },
  cut: { borderTopWidth: 1.5, borderStyle: 'dashed', marginVertical: 2 },
});
