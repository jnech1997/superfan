import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ColorValue,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Sport } from '@/constants/sports';
import { getTeam } from '@/constants/teams';
import { contrast, mix, readableOn } from '@/lib/color';
import { headshotUrl, teamLogoUrl } from '@/lib/images';
import { useColors, useSport } from '@/theme/team-theme';

// ---------- Text ----------
type TxtProps = TextProps & {
  muted?: boolean;
  accent?: boolean;
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: string;
  center?: boolean;
  mono?: boolean;
};
export function Txt({ muted, accent, size = 15, weight, color, center, mono, style, ...rest }: TxtProps) {
  const c = useColors();
  return (
    <Text
      {...rest}
      style={[
        {
          color: color ?? (accent ? c.accent : muted ? c.muted : c.text),
          fontSize: size,
          fontWeight: weight,
          textAlign: center ? 'center' : undefined,
          fontVariant: mono ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}

// ---------- Icon ----------
export type IconName = { ios: SymbolViewProps['name'] & string; android: string };
export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: ColorValue }) {
  const c = useColors();
  return (
    <SymbolView
      name={name as SymbolViewProps['name']}
      size={size}
      tintColor={color ?? c.text}
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

export const I = {
  home: { ios: 'house.fill', android: 'home' },
  swap: { ios: 'arrow.triangle.2.circlepath', android: 'sync_alt' },
  scores: { ios: 'sportscourt.fill', android: 'scoreboard' },
  team: { ios: 'person.3.fill', android: 'groups' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  news: { ios: 'newspaper.fill', android: 'newspaper' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  back: { ios: 'chevron.left', android: 'chevron_left' },
  star: { ios: 'star.fill', android: 'star' },
  starEmpty: { ios: 'star', android: 'star_outline' },
  bell: { ios: 'bell', android: 'notifications' },
  bellOn: { ios: 'bell.fill', android: 'notifications_active' },
  play: { ios: 'play.rectangle.fill', android: 'play_circle' },
  trade: { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  injury: { ios: 'cross.case.fill', android: 'medical_services' },
  tv: { ios: 'tv', android: 'tv' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events' },
  palette: { ios: 'paintpalette.fill', android: 'palette' },
  ticket: { ios: 'ticket.fill', android: 'confirmation_number' },
  link: { ios: 'arrow.up.right.square', android: 'open_in_new' },
  mic: { ios: 'mic.fill', android: 'mic' },
} satisfies Record<string, IconName>;

// ---------- Layout ----------
export function Screen({
  children,
  onRefresh,
  padded = true,
}: {
  children: ReactNode;
  onRefresh?: () => Promise<unknown>;
  padded?: boolean;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: padded ? 14 : 0, paddingBottom: insets.bottom + 32, gap: 14 }}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.accent}
            colors={[c.accent]}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await onRefresh();
              } finally {
                setRefreshing(false);
              }
            }}
          />
        ) : undefined
      }>
      {children}
    </ScrollView>
  );
}

export function Card({
  title,
  right,
  children,
  style,
  icon,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
}) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>
      {title ? (
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            {icon ? <Icon name={icon} size={16} color={c.accent} /> : null}
            <Txt size={13} weight="700" muted style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
              {title}
            </Txt>
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Divider() {
  const c = useColors();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginVertical: 2 }} />;
}

export function PressRow({
  onPress,
  children,
  chevron = true,
  style,
}: {
  onPress: () => void;
  children: ReactNode;
  chevron?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }, style]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{children}</View>
      {chevron ? <Icon name={I.chevron} size={14} color={c.muted} /> : null}
    </Pressable>
  );
}

export function Pill({ label, color, filled }: { label: string; color?: string; filled?: boolean }) {
  const c = useColors();
  const col = color ?? c.accent;
  return (
    <View style={[styles.pill, { borderColor: col, backgroundColor: filled ? col : 'transparent' }]}>
      <Txt size={11} weight="800" color={filled ? '#fff' : col}>
        {label}
      </Txt>
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={[styles.segment, { backgroundColor: c.cardAlt, borderColor: c.border }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(o.value);
            }}
            style={[styles.segmentItem, active && { backgroundColor: c.primary }]}>
            <Txt size={13} weight="700" center color={active ? c.onPrimary : c.muted} numberOfLines={1}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- States ----------
export function Loading({ label }: { label?: string }) {
  const c = useColors();
  return (
    <View style={{ padding: 24, alignItems: 'center', gap: 8 }}>
      <ActivityIndicator color={c.accent} />
      {label ? <Txt muted size={13}>{label}</Txt> : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const c = useColors();
  return (
    <View style={{ padding: 20, alignItems: 'center', gap: 10 }}>
      <Txt weight="700">Could not load data</Txt>
      <Txt muted size={13} center>
        {error instanceof Error ? error.message : 'Check your connection.'}
      </Txt>
      {onRetry ? (
        <Pressable onPress={onRetry} style={[styles.button, { backgroundColor: c.primary }]}>
          <Txt color={c.onPrimary} weight="700">
            Try again
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <Txt muted size={14} center style={{ padding: 16 }}>
      {children}
    </Txt>
  );
}

// ---------- Team and player bits ----------
/**
 * Team logo. Shows the abbreviation in the team's colors until the logo loads, or if it fails.
 * Set `plate` when the logo sits on a team-colored background: a logo in the same color would disappear.
 */
export function TeamBadge({ abbr, size = 32, sport, plate }: { abbr: string; size?: number; sport?: Sport; plate?: boolean }) {
  const c = useColors();
  const current = useSport();
  const team = getTeam(sport ?? current, abbr);
  const uri = team ? teamLogoUrl(team, c.dark && !plate) : undefined;
  const [loadedUri, setLoadedUri] = useState<string>();
  const loaded = !!uri && loadedUri === uri;
  const fill = team?.primary ?? '#555555';
  const ring = team?.secondary ?? '#999999';
  // A ring that matches the fill is invisible. Use a neutral ring then.
  const ringColor = contrast(ring, fill) < 1.5 ? readableOn(fill) : ring;
  const logoSize = plate ? size * 0.8 : size;
  return (
    <View
      accessible
      accessibilityLabel={team?.name ?? abbr}
      style={[
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
        loaded
          ? { backgroundColor: plate ? '#ffffff' : 'transparent' }
          : { backgroundColor: fill, borderWidth: Math.max(1.5, size * 0.07), borderColor: ringColor },
      ]}>
      {loaded ? null : (
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{ color: readableOn(fill), fontWeight: '900', fontSize: size * (abbr.length > 3 ? 0.24 : 0.3), letterSpacing: -0.3 }}>
          {abbr}
        </Text>
      )}
      {uri ? (
        <Image
          source={uri}
          recyclingKey={uri}
          contentFit="contain"
          onLoad={() => setLoadedUri(uri)}
          style={{ position: 'absolute', width: logoSize, height: logoSize }}
        />
      ) : null}
    </View>
  );
}

/** Player headshot on the team color. Shows the jersey number (or initials) until the photo loads, or if there is none. */
export function PlayerAvatar({
  id,
  name,
  number,
  teamAbbr,
  size = 40,
}: {
  id?: string | number;
  name: string;
  number?: number;
  teamAbbr?: string;
  size?: number;
}) {
  const c = useColors();
  const sport = useSport();
  const team = getTeam(sport, teamAbbr);
  const uri = id != null ? headshotUrl(sport, id) : undefined;
  const [loadedUri, setLoadedUri] = useState<string>();
  const loaded = !!uri && loadedUri === uri;
  const fill = team ? mix(team.primary, c.card, 0.15) : c.cardAlt;
  const initials = name
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-zÀ-ÿ]/g, '')[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const label = number != null ? `${number}` : initials;
  return (
    <View
      accessible
      accessibilityLabel={name}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {loaded ? null : (
        <Text allowFontScaling={false} style={{ color: readableOn(fill), fontWeight: '900', fontSize: size * (label.length > 2 ? 0.32 : 0.4) }}>
          {label}
        </Text>
      )}
      {uri ? (
        <Image source={uri} recyclingKey={uri} contentFit="cover" onLoad={() => setLoadedUri(uri)} style={StyleSheet.absoluteFill} />
      ) : null}
    </View>
  );
}

export function LiveDot({ size = 8 }: { size?: number }) {
  const c = useColors();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.25, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.live, opacity }} />;
}

export function ResultBadge({ r }: { r: 'W' | 'L' | 'OTL' | 'T' }) {
  const c = useColors();
  const col = r === 'W' ? c.win : r === 'L' ? c.loss : c.otl;
  return (
    <View style={[styles.result, { backgroundColor: col }]}>
      <Txt size={10} weight="900" color="#fff">
        {r === 'OTL' ? 'OT' : r}
      </Txt>
    </View>
  );
}

export function StatBox({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  const c = useColors();
  return (
    <View style={[styles.statBox, { backgroundColor: c.cardAlt }]}>
      <Txt size={20} weight="800" mono>
        {value}
      </Txt>
      <Txt size={11} muted weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </Txt>
      {sub ? (
        <Txt size={11} accent weight="700">
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

export function LinkButton({ label, url, icon }: { label: string; url: string; icon?: IconName }) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => openLink(url)}
      style={({ pressed }) => [styles.linkBtn, { borderColor: c.border, backgroundColor: c.cardAlt, opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon ?? I.link} size={16} color={c.accent} />
      <Txt size={14} weight="600" style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </Txt>
      <Icon name={I.link} size={13} color={c.muted} />
    </Pressable>
  );
}

/** Link URLs come from API responses. Use HTTPS (ESPN still sends some http links) and ignore all other schemes. */
export function openLink(rawUrl: string) {
  const url = rawUrl.replace(/^http:\/\//i, 'https://');
  if (!/^https:\/\//i.test(url)) return;
  Haptics.selectionAsync().catch(() => {});
  openBrowserAsync(url).catch(() => {});
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
  pill: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 3, borderWidth: StyleSheet.hairlineWidth },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 9, paddingHorizontal: 4 },
  button: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  result: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  statBox: { flex: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', gap: 2, minWidth: 54 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
});
