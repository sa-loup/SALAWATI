import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Screen, Title } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { toHijri } from '../../lib/hijri';
import { PRAYER_KEYS, dateKey, formatTime, getPrayerTimes } from '../../lib/prayer';
import { colors, radius, space } from '../../lib/theme';

const SHORT = { fajr: 'Fajr', sunrise: '☀', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Magh.', isha: 'Isha' };

export default function Calendar() {
  const { t, location, settings } = useApp();
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const days = useMemo(() => {
    if (!location) return [];
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
      return { d, times: getPrayerTimes(d, location, settings), hijri: toHijri(d, settings.hijriAdjust) };
    });
  }, [month, location, settings]);

  const shift = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));

  // Hijri months covered by the visible Gregorian month, e.g. "Jumada al-Ula – Jumada al-Akhirah 1448".
  const hijriSpan = useMemo(() => {
    if (!days.length) return '';
    const a = days[0].hijri;
    const b = days[days.length - 1].hijri;
    const name = (h) => t.hijriMonths[h.month - 1];
    return a.month === b.month ? `${name(a)} ${a.year}` : `${name(a)} – ${name(b)} ${b.year}`;
  }, [days, t]);

  const todayKey = dateKey(today);
  const fmt = settings.timeFormat === '12h' ? '12h' : '24h';

  return (
    <Screen>
      <Title>{t.calendarTitle}</Title>

      <View style={styles.monthBar}>
        <Pressable onPress={() => shift(-1)} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.monthName}>{t.months[month.getMonth()]} {month.getFullYear()}</Text>
          <Text style={styles.hijriSpan}>{hijriSpan}</Text>
        </View>
        <Pressable onPress={() => shift(1)} hitSlop={12}>
          <Ionicons name="chevron-forward" size={24} color={colors.text} />
        </Pressable>
      </View>

      {!location ? (
        <Card><Text style={{ color: colors.textMuted }}>{t.noLocationBody}</Text></Card>
      ) : (
        <Card style={{ paddingHorizontal: space.sm, paddingVertical: space.sm }}>
          <View style={[styles.row, styles.headRow]}>
            <Text style={[styles.dateCell, styles.head]}>{t.dateCol}</Text>
            {PRAYER_KEYS.map((k) => (
              <Text key={k} style={[styles.cell, styles.head]}>{SHORT[k]}</Text>
            ))}
          </View>
          {days.map(({ d, times, hijri }) => {
            const isToday = dateKey(d) === todayKey;
            const isFriday = d.getDay() === 5;
            return (
              <View key={d.getDate()} style={[styles.row, isToday && styles.todayRow]}>
                <View style={styles.dateCell}>
                  <Text style={[styles.dayNum, isFriday && { color: colors.primary }]}>
                    {t.weekdaysShort[d.getDay()]} {d.getDate()}
                  </Text>
                  <Text style={styles.hijriDay}>{hijri.day}</Text>
                </View>
                {PRAYER_KEYS.map((k) => (
                  <Text key={k} style={[styles.cell, k === 'sunrise' && { color: colors.textFaint }]}>
                    {formatTime(times[k], fmt).replace(/ (AM|PM)$/, '')}
                  </Text>
                ))}
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg },
  monthName: { color: colors.text, fontSize: 18, fontWeight: '700', textTransform: 'capitalize' },
  hijriSpan: { color: colors.primary, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderRadius: radius.sm },
  headRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, marginBottom: 2 },
  todayRow: { backgroundColor: 'rgba(193,154,107,0.18)' },
  head: { color: colors.primary, fontWeight: '700', fontSize: 11 },
  dateCell: { width: 58, paddingLeft: 4 },
  dayNum: { color: colors.text, fontSize: 12, fontWeight: '600' },
  hijriDay: { color: colors.textFaint, fontSize: 10 },
  cell: { flex: 1, color: colors.text, fontSize: 12, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
