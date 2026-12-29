import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import CitySearch from '../../components/CitySearch';
import { Button, Card, Screen, SectionLabel, useNow } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { dhikrOfTheDay } from '../../data/adhkar';
import { formatHijri } from '../../lib/hijri';
import { PRAYER_NAMES_AR } from '../../lib/i18n';
import { FARD_KEYS, PRAYER_KEYS, dateKey, formatCountdown, formatTime, getPrayerState } from '../../lib/prayer';
import { colors, radius, space } from '../../lib/theme';

function ProgressRing({ progress, size = 168, stroke = 10, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - progress)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

function computeStreak(tracker, today) {
  const complete = (d) => FARD_KEYS.every((k) => tracker[dateKey(d)]?.[k]);
  const d = new Date(today);
  // Today still counts as "in progress": the streak runs up to yesterday if today isn't finished.
  if (!complete(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (complete(d)) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export default function Home() {
  const app = useApp();
  const { t, name, lang, location, settings, tracker, togglePrayed, updateNotifications, locateWithGps, locating } = app;
  const now = useNow(1000);
  const [searchOpen, setSearchOpen] = useState(false);
  const [error, setError] = useState(null);

  const state = useMemo(
    () => (location ? getPrayerState(now, location, settings) : null),
    // Recompute once a minute (or when inputs change), the countdown uses `now` directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location, settings, Math.floor(now.getTime() / 60000)]
  );

  const todayKey = dateKey(now);
  const done = tracker[todayKey] || {};
  const doneCount = FARD_KEYS.filter((k) => done[k]).length;
  const streak = useMemo(() => computeStreak(tracker, now), [tracker, todayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const dhikr = dhikrOfTheDay(now);
  const fmt = settings.timeFormat;

  const gregorian = `${t.weekdays[now.getDay()]} ${now.getDate()} ${t.months[now.getMonth()]}`;
  const hijri = formatHijri(now, t, settings.hijriAdjust);

  const locate = async () => {
    setError(null);
    const err = await locateWithGps();
    if (err) setError(t[err]);
  };

  const onToggle = (key) => {
    Haptics.selectionAsync();
    togglePrayed(key);
  };

  const toggleBell = (key) => {
    Haptics.selectionAsync();
    updateNotifications({ perPrayer: { ...settings.notifications.perPrayer, [key]: !settings.notifications.perPrayer[key] } });
  };

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const count = FARD_KEYS.filter((k) => tracker[dateKey(d)]?.[k]).length;
    return { d, count };
  });

  return (
    <Screen
      refreshControl={
        location && !location.manual ? (
          <RefreshControl refreshing={locating} onRefresh={locate} tintColor={colors.primary} colors={[colors.primary]} />
        ) : undefined
      }
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{t.greeting},</Text>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
        </View>
        <Text style={styles.bismillah}>صلواتي</Text>
      </View>

      <View style={styles.dates}>
        <Text style={styles.dateText}>{gregorian}</Text>
        <Text style={styles.hijriText}>{hijri}</Text>
        {location && (
          <Pressable onPress={() => setSearchOpen(true)} style={styles.locationRow} hitSlop={8}>
            <Ionicons name={location.manual ? 'location-outline' : 'navigate'} size={14} color={colors.textMuted} />
            <Text style={styles.locationText} numberOfLines={1}>
              {[location.city, location.country].filter(Boolean).join(', ') ||
                `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`}
            </Text>
          </Pressable>
        )}
      </View>

      {!state ? (
        <Card style={{ alignItems: 'center' }}>
          <Ionicons name="location-outline" size={40} color={colors.primary} />
          <Text style={styles.ctaTitle}>{t.noLocationTitle}</Text>
          <Text style={styles.ctaBody}>{t.noLocationBody}</Text>
          {error && <Text style={styles.error}>{error}</Text>}
          <Button title={t.useMyLocation} icon="navigate" onPress={locate} disabled={locating} style={{ alignSelf: 'stretch', marginBottom: space.sm }} />
          <Button title={t.chooseCity} icon="search" variant="ghost" onPress={() => setSearchOpen(true)} style={{ alignSelf: 'stretch' }} />
        </Card>
      ) : (
        <>
          <Card style={styles.nextCard}>
            <ProgressRing progress={state.progress}>
              <Text style={styles.nextLabel}>{t.nextPrayer}</Text>
              <Text style={styles.nextName}>{t.prayers[state.next]}</Text>
              <Text style={styles.nextAr}>{PRAYER_NAMES_AR[state.next]}</Text>
            </ProgressRing>
            <View style={styles.nextInfo}>
              <Text style={styles.countdown}>{formatCountdown(state.nextTime - now)}</Text>
              <Text style={styles.nextAt}>
                {state.isTomorrow ? `${t.tomorrow} · ` : ''}
                {formatTime(state.nextTime, fmt)}
              </Text>
            </View>
          </Card>

          <Card style={{ paddingVertical: space.sm }}>
            {PRAYER_KEYS.map((key, i) => {
              const time = state.today[key];
              const isFard = key !== 'sunrise';
              const isCurrent = state.current === key && now >= time;
              const isNext = !state.isTomorrow && state.next === key;
              const passed = time <= now;
              const bell = settings.notifications.enabled && settings.notifications.perPrayer[key];
              return (
                <View
                  key={key}
                  style={[styles.prayerRow, i < PRAYER_KEYS.length - 1 && styles.rowBorder, isCurrent && styles.currentRow]}
                >
                  {isFard ? (
                    <Pressable
                      onPress={() => onToggle(key)}
                      disabled={!passed}
                      hitSlop={10}
                      accessibilityLabel={t.markPrayed}
                    >
                      <Ionicons
                        name={done[key] ? 'checkmark-circle' : 'ellipse-outline'}
                        size={24}
                        color={done[key] ? colors.success : passed ? colors.textMuted : 'rgba(255,255,255,0.18)'}
                      />
                    </Pressable>
                  ) : (
                    <Ionicons name="sunny-outline" size={22} color={colors.textFaint} />
                  )}
                  <View style={{ flex: 1, marginLeft: space.md }}>
                    <Text style={[styles.prayerName, isNext && { color: colors.primary }, !isFard && { color: colors.textMuted }]}>
                      {t.prayers[key]}
                    </Text>
                  </View>
                  <Text style={styles.prayerAr}>{PRAYER_NAMES_AR[key]}</Text>
                  <Text style={[styles.prayerTime, isNext && { color: colors.primary }, !isFard && { color: colors.textMuted }]}>
                    {formatTime(time, fmt)}
                  </Text>
                  {isFard ? (
                    <Pressable onPress={() => toggleBell(key)} hitSlop={10} style={{ marginLeft: space.md }}>
                      <Ionicons
                        name={bell ? 'notifications' : 'notifications-off-outline'}
                        size={20}
                        color={bell ? colors.primary : colors.textFaint}
                      />
                    </Pressable>
                  ) : (
                    <View style={{ width: 20, marginLeft: space.md }} />
                  )}
                </View>
              );
            })}
          </Card>

          <View style={styles.statsRow}>
            <Card style={styles.statCard}>
              <Text style={styles.statValue}>{doneCount}/5</Text>
              <Text style={styles.statLabel}>{t.todayProgress}</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statValue}>🔥 {streak}</Text>
              <Text style={styles.statLabel}>{t.streak} · {streak === 1 ? t.day : t.days}</Text>
            </Card>
          </View>

          <Card>
            <SectionLabel>{t.last7Days}</SectionLabel>
            <View style={styles.weekRow}>
              {last7.map(({ d, count }) => (
                <View key={dateKey(d)} style={{ alignItems: 'center', flex: 1 }}>
                  <View style={styles.weekBarTrack}>
                    <View style={[styles.weekBarFill, { height: `${(count / 5) * 100}%`, backgroundColor: count === 5 ? colors.success : colors.primary }]} />
                  </View>
                  <Text style={[styles.weekDay, dateKey(d) === todayKey && { color: colors.primary }]}>
                    {t.weekdaysShort[d.getDay()]}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <SectionLabel>{t.nightTimes}</SectionLabel>
            <View style={styles.nightRow}>
              <Ionicons name="moon-outline" size={18} color={colors.textMuted} />
              <Text style={styles.nightLabel}>{t.middleOfNight}</Text>
              <Text style={styles.nightTime}>{formatTime(state.today.middleOfNight, fmt)}</Text>
            </View>
            <View style={styles.nightRow}>
              <Ionicons name="star-outline" size={18} color={colors.textMuted} />
              <Text style={styles.nightLabel}>{t.lastThird}</Text>
              <Text style={styles.nightTime}>{formatTime(state.today.lastThird, fmt)}</Text>
            </View>
          </Card>
        </>
      )}

      {now.getDay() === 5 && (
        <Card style={{ borderColor: colors.primary }}>
          <Text style={styles.jumuah}>🤲 {t.jumuah}</Text>
          <Text style={styles.dhikrMeaning}>{t.jumuahBody}</Text>
        </Card>
      )}

      <Card>
        <SectionLabel>{t.dhikrOfDay}</SectionLabel>
        <Text style={styles.dhikrAr}>{dhikr.ar}</Text>
        <Text style={styles.dhikrTr}>{dhikr.tr}</Text>
        <Text style={styles.dhikrMeaning}>{lang === 'fr' ? dhikr.fr : dhikr.en}</Text>
        <Text style={styles.dhikrSrc}>{dhikr.src}</Text>
      </Card>

      <CitySearch visible={searchOpen} onClose={() => setSearchOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: space.md },
  greeting: { color: colors.textMuted, fontSize: 15 },
  name: { color: colors.text, fontSize: 28, fontWeight: '700' },
  bismillah: { color: colors.primary, fontSize: 26 },
  dates: { marginBottom: space.lg },
  dateText: { color: colors.text, fontSize: 15, fontWeight: '600', textTransform: 'capitalize' },
  hijriText: { color: colors.primary, fontSize: 14, marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.sm },
  locationText: { color: colors.textMuted, fontSize: 13, flexShrink: 1 },
  ctaTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: space.md },
  ctaBody: { color: colors.textMuted, textAlign: 'center', marginVertical: space.md, lineHeight: 20 },
  error: { color: colors.danger, marginBottom: space.md },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: 'rgba(27,77,62,0.35)' },
  nextLabel: { color: colors.textMuted, fontSize: 12 },
  nextName: { color: colors.text, fontSize: 24, fontWeight: '700' },
  nextAr: { color: colors.primary, fontSize: 18 },
  nextInfo: { flex: 1 },
  countdown: { color: colors.text, fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  nextAt: { color: colors.textMuted, fontSize: 15, marginTop: space.xs },
  prayerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: space.xs, borderRadius: radius.sm },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  currentRow: { backgroundColor: 'rgba(193,154,107,0.12)' },
  prayerName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  prayerAr: { color: colors.textFaint, fontSize: 15, marginRight: space.md },
  prayerTime: { color: colors.text, fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'], minWidth: 54, textAlign: 'right' },
  statsRow: { flexDirection: 'row', gap: space.lg },
  statCard: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '700' },
  statLabel: { color: colors.textMuted, fontSize: 12, marginTop: 4, textAlign: 'center' },
  weekRow: { flexDirection: 'row', marginTop: space.sm },
  weekBarTrack: { width: 14, height: 56, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'flex-end', overflow: 'hidden' },
  weekBarFill: { width: '100%', borderRadius: 7 },
  weekDay: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  nightRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 },
  nightLabel: { color: colors.text, flex: 1, fontSize: 15 },
  nightTime: { color: colors.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  jumuah: { color: colors.primary, fontSize: 17, fontWeight: '700', marginBottom: space.xs },
  dhikrAr: { color: colors.text, fontSize: 24, textAlign: 'right', lineHeight: 40, marginTop: space.xs },
  dhikrTr: { color: colors.primary, fontSize: 14, fontStyle: 'italic', marginTop: space.sm },
  dhikrMeaning: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: space.sm },
  dhikrSrc: { color: colors.textFaint, fontSize: 12, marginTop: space.sm },
});
