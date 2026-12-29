import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Card, Screen, Title } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { KAABA, distanceKm, qiblaBearing } from '../../lib/prayer';
import { colors, space } from '../../lib/theme';

const SIZE = 300;
const C = SIZE / 2;
const ALIGN_TOLERANCE = 5;

// Smallest signed difference between two angles, in -180..180.
const angleDiff = (a, b) => ((a - b + 540) % 360) - 180;

function Dial({ qibla, west }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const rad = ((qibla - 90) * Math.PI) / 180;
  const kx = C + Math.cos(rad) * (C - 46);
  const ky = C + Math.sin(rad) * (C - 46);
  return (
    <Svg width={SIZE} height={SIZE}>
      <Circle cx={C} cy={C} r={C - 2} fill="rgba(255,255,255,0.04)" stroke={colors.border} strokeWidth={2} />
      {ticks.map((deg) => {
        const major = deg % 30 === 0;
        const a = ((deg - 90) * Math.PI) / 180;
        const r1 = C - 8;
        const r2 = C - (major ? 22 : 14);
        return (
          <Line
            key={deg}
            x1={C + Math.cos(a) * r1}
            y1={C + Math.sin(a) * r1}
            x2={C + Math.cos(a) * r2}
            y2={C + Math.sin(a) * r2}
            stroke={major ? colors.text : colors.textFaint}
            strokeWidth={major ? 2 : 1}
          />
        );
      })}
      {[['N', 0], ['E', 90], ['S', 180], [west, 270]].map(([label, deg]) => {
        const a = ((deg - 90) * Math.PI) / 180;
        return (
          <SvgText
            key={label}
            x={C + Math.cos(a) * (C - 38)}
            y={C + Math.sin(a) * (C - 38) + 6}
            fill={label === 'N' ? colors.danger : colors.text}
            fontSize={18}
            fontWeight="bold"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}
      {/* Qibla direction: a line from the centre to the Kaaba marker */}
      <Line x1={C} y1={C} x2={kx} y2={ky} stroke={colors.primary} strokeWidth={3} strokeDasharray="6 6" />
      <G x={kx - 14} y={ky - 14}>
        <Path d="M2 8 L14 2 L26 8 L26 24 L2 24 Z" fill="#111" stroke={colors.primary} strokeWidth={2} />
        <Path d="M2 12 L26 12" stroke={colors.primary} strokeWidth={2} />
      </G>
      <Circle cx={C} cy={C} r={6} fill={colors.primary} />
    </Svg>
  );
}

export default function Qibla() {
  const { t, lang, location } = useApp();
  const focused = useIsFocused();
  const [heading, setHeading] = useState(null);
  const [accuracy, setAccuracy] = useState(3);
  const [unavailable, setUnavailable] = useState(Platform.OS === 'web');
  const rotation = useRef(new Animated.Value(0)).current;
  const unwrapped = useRef(0);
  const wasAligned = useRef(false);

  const qibla = location ? qiblaBearing(location) : null;

  useEffect(() => {
    if (!focused || Platform.OS === 'web') return;
    let sub;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setUnavailable(true);
          return;
        }
        sub = await Location.watchHeadingAsync(
          (h) => {
            const value = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
            setHeading(value);
            setAccuracy(h.accuracy);
          },
          () => setUnavailable(true)
        );
        if (cancelled) sub.remove();
      } catch {
        setUnavailable(true);
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [focused]);

  // Rotate the dial opposite to the heading, taking the short way round (no 359° -> 0° spin).
  useEffect(() => {
    if (heading == null) return;
    const target = -heading;
    const current = unwrapped.current;
    unwrapped.current = current + angleDiff(target, current);
    Animated.timing(rotation, {
      toValue: unwrapped.current,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [heading, rotation]);

  const offset = heading != null && qibla != null ? angleDiff(qibla, heading) : null;
  const aligned = offset != null && Math.abs(offset) <= ALIGN_TOLERANCE;

  useEffect(() => {
    if (aligned && !wasAligned.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    wasAligned.current = aligned;
  }, [aligned]);

  const spin = rotation.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'], extrapolate: 'extend' });

  return (
    <Screen>
      <Title>{t.qiblaTitle}</Title>
      {!location ? (
        <Card>
          <Text style={styles.muted}>{t.noLocationBody}</Text>
        </Card>
      ) : (
        <>
          <View style={styles.compassWrap}>
            <Ionicons name="caret-down" size={34} color={aligned ? colors.success : colors.text} style={styles.pointer} />
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Dial qibla={qibla} west={lang === 'fr' ? 'O' : 'W'} />
            </Animated.View>
          </View>

          <Text style={[styles.status, aligned && { color: colors.success }]}>
            {unavailable ? t.compassUnavailable : aligned ? `✓ ${t.qiblaFacing}` : t.qiblaTurn}
          </Text>
          {!unavailable && offset != null && !aligned && (
            <Text style={styles.offset}>
              {offset > 0 ? '↻' : '↺'} {Math.abs(Math.round(offset))}°
            </Text>
          )}

          <View style={styles.infoRow}>
            <Card style={styles.infoCard}>
              <Text style={styles.infoValue}>{Math.round(qibla)}°</Text>
              <Text style={styles.infoLabel}>{t.qiblaFromNorth}</Text>
            </Card>
            <Card style={styles.infoCard}>
              <Text style={styles.infoValue}>{Math.round(distanceKm(location, KAABA)).toLocaleString()} km</Text>
              <Text style={styles.infoLabel}>{t.distanceToKaaba}</Text>
            </Card>
          </View>

          <Text style={styles.hint}>
            {accuracy <= 1 && !unavailable ? t.calibrate : t.keepFlat}
          </Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  compassWrap: { alignItems: 'center', marginTop: space.lg, marginBottom: space.lg },
  pointer: { marginBottom: -8, zIndex: 1 },
  status: { color: colors.text, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  offset: { color: colors.textMuted, fontSize: 15, textAlign: 'center', marginTop: space.xs },
  infoRow: { flexDirection: 'row', gap: space.lg, marginTop: space.xl },
  infoCard: { flex: 1, alignItems: 'center' },
  infoValue: { color: colors.primary, fontSize: 22, fontWeight: '700' },
  infoLabel: { color: colors.textMuted, fontSize: 12, marginTop: 4, textAlign: 'center' },
  hint: { color: colors.textFaint, fontSize: 13, textAlign: 'center' },
  muted: { color: colors.textMuted },
});
