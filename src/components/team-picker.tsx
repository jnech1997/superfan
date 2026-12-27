import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SPORT_ORDER, SPORTS, type Sport } from '@/constants/sports';
import { getTeam, TEAMS_BY_SPORT } from '@/constants/teams';
import { useTeamTheme } from '@/theme/team-theme';

import { Screen, Segmented, TeamBadge, Txt } from './ui';

/**
 * Pick a sport, then a team. One team is saved per sport.
 * Badges pass `sport` because the browsed sport can differ from the active one.
 */
export function TeamPicker({ initialSport }: { initialSport?: Sport }) {
  const { sport: activeSport, teams, team, setTeam, setSport, colors: c } = useTeamTheme();
  const [sport, setBrowse] = useState<Sport>(initialSport ?? activeSport);
  const saved = SPORT_ORDER.filter((s) => teams[s]);

  const close = (first: boolean) => {
    // On first launch the root layout swaps this screen for the tabs by itself.
    if (!first && router.canGoBack()) router.back();
  };

  const pick = (abbr: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const first = !team;
    setTeam(sport, abbr);
    close(first);
  };

  const switchTo = (s: Sport) => {
    Haptics.selectionAsync().catch(() => {});
    if (setSport(s)) close(false);
  };

  return (
    <Screen>
      {saved.length > 1 || (saved.length === 1 && saved[0] !== activeSport) ? (
        <View style={{ gap: 8 }}>
          <Txt size={13} weight="800" muted style={{ letterSpacing: 0.8 }}>
            YOUR TEAMS · TAP TO SWITCH
          </Txt>
          <View style={styles.grid}>
            {saved.map((s) => {
              const t = getTeam(s, teams[s]);
              if (!t) return null;
              const active = s === activeSport;
              return (
                <Pressable
                  key={s}
                  onPress={() => switchTo(s)}
                  style={({ pressed }) => [
                    styles.savedTile,
                    { backgroundColor: c.card, borderColor: active ? c.accent : c.border, borderWidth: active ? 2 : StyleSheet.hairlineWidth, opacity: pressed ? 0.7 : 1 },
                  ]}>
                  <TeamBadge abbr={t.abbr} sport={s} size={34} />
                  <View style={{ flexShrink: 1 }}>
                    <Txt size={11} muted weight="700">
                      {SPORTS[s].emoji} {SPORTS[s].league}
                    </Txt>
                    <Txt size={13} weight="800" numberOfLines={1}>
                      {t.short}
                    </Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Segmented<Sport>
        value={sport}
        onChange={setBrowse}
        options={SPORT_ORDER.map((s) => ({ value: s, label: `${SPORTS[s].emoji} ${SPORTS[s].league}` }))}
      />
      <Txt muted size={14}>
        The whole app takes on your team’s colors. Save one team per sport and switch any time.
      </Txt>
      {SPORTS[sport].divisions.map((div) => (
        <View key={div} style={{ gap: 8 }}>
          <Txt size={13} weight="800" muted style={{ letterSpacing: 0.8 }}>
            {div.toUpperCase()}
          </Txt>
          <View style={styles.grid}>
            {TEAMS_BY_SPORT[sport]
              .filter((t) => t.division === div)
              .map((t) => {
                const selected = teams[sport] === t.abbr;
                return (
                  <Pressable
                    key={t.abbr}
                    onPress={() => pick(t.abbr)}
                    style={({ pressed }) => [
                      styles.tile,
                      {
                        backgroundColor: c.card,
                        borderColor: selected ? c.accent : c.border,
                        borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}>
                    <View style={[styles.stripe, { backgroundColor: t.primary }]}>
                      <View style={{ flex: 1 }} />
                      <View style={{ height: 4, backgroundColor: t.secondary }} />
                    </View>
                    <TeamBadge abbr={t.abbr} sport={sport} size={44} />
                    <Txt size={12} weight="700" center numberOfLines={1}>
                      {t.short}
                    </Txt>
                  </Pressable>
                );
              })}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '23%', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', gap: 6, overflow: 'hidden' },
  savedTile: { width: '48%', borderRadius: 14, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  stripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 8 },
});
