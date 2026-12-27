import { Pressable, StyleSheet, View } from 'react-native';

import type { Article } from '@/api/espn';
import { useColors } from '@/theme/team-theme';

import { I, Icon, openLink, Pill, Txt } from './ui';
import { relativeTime } from '@/lib/format';

const TYPE_LABEL: Record<string, string> = { Recap: 'RECAP', Preview: 'PREVIEW', HeadlineNews: 'NEWS', Story: 'STORY', Media: 'VIDEO' };

/**
 * Headline-only link. Article photos and summaries are copyrighted, so the app shows
 * just the headline, type, and time, and opens the full story on the publisher's site.
 */
export function ArticleCard({ a }: { a: Article }) {
  const c = useColors();
  const url = a.links?.web?.href;
  return (
    <Pressable
      disabled={!url}
      onPress={() => url && openLink(url)}
      style={({ pressed }) => [styles.article, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pill label={TYPE_LABEL[a.type] ?? a.type.toUpperCase()} />
          <Txt size={12} muted>
            {relativeTime(a.published)} · ESPN
          </Txt>
        </View>
        <Txt size={16} weight="800" numberOfLines={3}>
          {a.headline}
        </Txt>
      </View>
      <Icon name={a.type === 'Media' ? I.play : I.link} size={18} color={c.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  article: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
