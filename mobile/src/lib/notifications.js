import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { fill } from './i18n';
import { FARD_KEYS, formatTime, getPrayerTimes } from './prayer';

const CHANNEL_ID = 'prayers';

// iOS keeps at most 64 pending local notifications, Android has no such tight cap.
const DAYS_AHEAD = Platform.OS === 'ios' ? 5 : 14;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Prayer times',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    vibrationPattern: [0, 300, 200, 300],
    lightColor: '#C19A6B',
  });
}

export async function ensurePermission({ ask = true } = {}) {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

function at(date, content) {
  return Notifications.scheduleNotificationAsync({
    content: { sound: 'default', ...content },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });
}

// Clears and rebuilds every pending notification. Returns how many were scheduled.
export async function rescheduleNotifications({ location, settings, t }) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const n = settings.notifications;
    if (!location || !n.enabled) return 0;
    if (!(await ensurePermission({ ask: true }))) return 0;
    await ensureChannel();

    const now = Date.now();
    const city = location.city || '';
    const jobs = [];

    for (let i = 0; i < DAYS_AHEAD; i++) {
      const day = new Date();
      day.setDate(day.getDate() + i);
      const times = getPrayerTimes(day, location, settings);

      for (const key of FARD_KEYS) {
        if (!n.perPrayer[key]) continue;
        const time = times[key];
        const prayer = t.prayers[key];
        if (time.getTime() > now) {
          jobs.push(at(time, {
            title: `🕌 ${fill(t.notifTitle, { prayer })}`,
            body: fill(t.notifBody, { time: formatTime(time, settings.timeFormat), city }).replace(/ · $/, ''),
            data: { prayer: key },
          }));
        }
        if (n.reminderMinutes > 0) {
          const before = new Date(time.getTime() - n.reminderMinutes * 60000);
          if (before.getTime() > now) {
            jobs.push(at(before, {
              title: `⏳ ${fill(t.reminderTitle, { prayer, min: n.reminderMinutes })}`,
              body: t.reminderBody,
              data: { prayer: key, reminder: true },
            }));
          }
        }
      }

      if (n.friday && day.getDay() === 5) {
        const morning = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0);
        if (morning.getTime() > now) {
          jobs.push(at(morning, { title: `🤲 ${t.jumuah}`, body: t.jumuahBody }));
        }
      }
    }

    await Promise.all(jobs);
    return jobs.length;
  } catch (e) {
    console.warn('Notification scheduling failed', e);
    return 0;
  }
}

export async function sendTestNotification(t) {
  if (!(await ensurePermission())) return false;
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: t.testTitle, body: t.testBody, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}
