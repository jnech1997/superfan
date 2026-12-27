import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useReminders } from '@/components/game';
import { Card, I, LinkButton, PressRow, Screen, Segmented, TeamBadge, Txt } from '@/components/ui';
import { SPORT_ORDER, SPORTS, type Sport } from '@/constants/sports';
import * as reminders from '@/lib/reminders';
import { useTeamTheme, type SchemePref } from '@/theme/team-theme';

export default function Settings() {
  const { team, sport, sportConfig, setSport, schemePref, setSchemePref, colors: c } = useTeamTheme();
  const pickSport = (s: Sport) => {
    // No team saved for that sport yet: choose one first.
    if (!setSport(s)) router.push({ pathname: '/team-picker', params: { sport: s } });
  };
  const qc = useQueryClient();
  const { data: ids } = useReminders();

  return (
    <Screen>
      <Card title="Sport">
        <Segmented<Sport>
          value={sport}
          onChange={pickSport}
          options={SPORT_ORDER.map((s) => ({ value: s, label: `${SPORTS[s].emoji} ${SPORTS[s].league}` }))}
        />
        <Txt muted size={12}>
          The app keeps one team per sport. Switch here or with the {sportConfig.emoji} button at the top left.
        </Txt>
      </Card>

      <Card title={`Your ${sportConfig.league} team`}>
        <PressRow onPress={() => router.push('/team-picker')}>
          {team ? <TeamBadge abbr={team.abbr} size={40} /> : null}
          <View style={{ flex: 1 }}>
            <Txt weight="800" size={17}>
              {team?.name ?? 'None'}
            </Txt>
            <Txt muted size={13}>
              Change team · the theme follows
            </Txt>
          </View>
        </PressRow>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[c.primary, c.secondary, c.accent].map((col, i) => (
            <View key={i} style={{ flex: 1, height: 28, borderRadius: 8, backgroundColor: col, borderWidth: 1, borderColor: c.border }} />
          ))}
        </View>
      </Card>

      <Card title="Appearance" icon={I.palette}>
        <Segmented<SchemePref>
          value={schemePref}
          onChange={setSchemePref}
          options={[
            { value: 'system', label: 'Auto' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </Card>

      <Card title="Game reminders" icon={I.bell}>
        <Txt>
          {ids?.size
            ? `${ids.size} reminder${ids.size === 1 ? '' : 's'} scheduled (all sports), ${reminders.REMINDER_MINUTES} minutes before each game starts.`
            : 'No reminders scheduled. Tap the bell on any upcoming game.'}
        </Txt>
        {ids?.size ? (
          <PressRow
            chevron={false}
            onPress={async () => {
              await reminders.cancelAll();
              qc.invalidateQueries({ queryKey: ['reminders'] });
            }}>
            <Txt color={c.loss} weight="700">
              Cancel all reminders
            </Txt>
          </PressRow>
        ) : null}
      </Card>

      <Card title="Data & refresh">
        <Txt size={14}>• Live scores and game center: every 15 seconds during games.</Txt>
        <Txt size={14}>• Schedule and scoreboard: every 2–10 minutes.</Txt>
        <Txt size={14}>• Standings, stats, odds: every 5–10 minutes.</Txt>
        <Txt size={14}>• News, trades, injuries: every 10–30 minutes.</Txt>
        <Txt size={14}>• Pull down on any screen to refresh now.</Txt>
        <Txt muted size={12}>
          Polling stops while the app is in the background, and data refreshes when you open the app again.
        </Txt>
      </Card>

      <Card title="Sources">
        {sport === 'nhl' ? (
          <>
            <LinkButton label="NHL public stats API (scores, stats, odds)" url="https://www.nhl.com" />
            <LinkButton label="ESPN (news, trades, injuries)" url="https://www.espn.com/nhl/" />
          </>
        ) : (
          <LinkButton label={`ESPN (${sportConfig.league} scores, stats, news, odds)`} url={`https://www.espn.com/${sport}/`} />
        )}
        <Txt muted size={12}>
          Superfan is an unofficial fan app. It is not affiliated with the NHL, NFL, NBA, MLB, their teams, ESPN, or any sportsbook. Team names, logos, and player photos belong to their owners. This build is for personal use only. News items link to the original sources. Odds are for information only.
        </Txt>
      </Card>
    </Screen>
  );
}
