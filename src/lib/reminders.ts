/**
 * Local game reminders. No server is needed: the phone schedules them.
 * iOS keeps at most 64 pending local notifications, so bulk scheduling is capped.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { t, type Game } from '@/api/nhl';
import { SPORTS, type Sport } from '@/constants/sports';
import { timeOf } from './format';

/** The facts a reminder needs. Any sport's game converts to this. */
export type ReminderGame = { id: number; sport: Sport; startTimeUTC: string; label: string };

export const REMINDER_MINUTES = 30;
const MAX_BULK = 40;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('games', {
      name: 'Game reminders',
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return req.granted;
}

export async function scheduledGameIds(): Promise<Set<number>> {
  if (Platform.OS === 'web') return new Set();
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return new Set(all.map((n) => Number(n.content.data?.gameId)).filter(Boolean));
}

/** Convert an NHL API game. */
export function nhlReminder(g: Game): ReminderGame {
  const away = t(g.awayTeam.commonName ?? g.awayTeam.name) || g.awayTeam.abbrev;
  const home = t(g.homeTeam.commonName ?? g.homeTeam.name) || g.homeTeam.abbrev;
  return { id: g.id, sport: 'nhl', startTimeUTC: g.startTimeUTC, label: `${away} @ ${home}` };
}

/** Returns false if the reminder time has already passed. */
export async function scheduleReminder(g: ReminderGame): Promise<boolean> {
  const cfg = SPORTS[g.sport];
  const fireAt = new Date(new Date(g.startTimeUTC).getTime() - REMINDER_MINUTES * 60 * 1000);
  if (fireAt.getTime() <= Date.now()) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: `game-${g.id}`,
    content: {
      title: `${cfg.emoji} ${cfg.start} in ${REMINDER_MINUTES} min`,
      body: `${g.label} · ${timeOf(g.startTimeUTC)}`,
      data: { gameId: g.id, sport: g.sport, url: `/game/${g.id}` },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: 'games',
    },
  });
  return true;
}

export async function cancelReminder(gameId: number) {
  await Notifications.cancelScheduledNotificationAsync(`game-${gameId}`);
}

/** Schedule reminders for the next upcoming games. Returns how many were scheduled. */
export async function scheduleAll(games: ReminderGame[]): Promise<number> {
  const existing = await scheduledGameIds();
  let n = 0;
  for (const g of games.slice(0, MAX_BULK)) {
    if (existing.has(g.id)) continue;
    if (await scheduleReminder(g)) n++;
  }
  return n;
}

/** Cancel every reminder (all sports). */
export async function cancelAll() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
