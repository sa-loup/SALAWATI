import { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Card, Chip, Screen, Title } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { TASBIH_PRESETS } from '../../data/adhkar';
import { dateKey } from '../../lib/prayer';
import { colors, space } from '../../lib/theme';

const TARGETS = [33, 99, 100, 0]; // 0 = no target
const RING = 250;
const STROKE = 12;

export default function Tasbih() {
  const { t, tasbih, addTasbih } = useApp();
  const [presetId, setPresetId] = useState(TASBIH_PRESETS[0].id);
  const preset = TASBIH_PRESETS.find((p) => p.id === presetId);
  const [target, setTarget] = useState(preset.target);
  const [count, setCount] = useState(0);
  const [rounds, setRounds] = useState(0);
  const scale = useRef(new Animated.Value(1)).current;

  const pickPreset = (p) => {
    setPresetId(p.id);
    setTarget(p.target);
    setCount(0);
    setRounds(0);
  };

  const tap = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.96, duration: 60, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 90, useNativeDriver: true }),
    ]).start();
    addTasbih(1);
    const next = count + 1;
    if (target && next >= target) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRounds((r) => r + 1);
      setCount(0);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCount(next);
    }
  };

  const reset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCount(0);
    setRounds(0);
  };

  const r = (RING - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const progress = target ? count / target : 0;
  const justFinished = target && count === 0 && rounds > 0;

  return (
    <Screen>
      <Title>{t.tasbihTitle}</Title>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {TASBIH_PRESETS.map((p) => (
          <Chip key={p.id} label={p.tr} active={p.id === presetId} onPress={() => pickPreset(p)} />
        ))}
      </ScrollView>

      <Text style={styles.arabic}>{preset.ar}</Text>

      <Pressable onPress={tap} style={styles.tapArea} accessibilityLabel={t.tapToCount}>
        <Animated.View style={{ transform: [{ scale }], width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
            <Circle cx={RING / 2} cy={RING / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={STROKE} fill="rgba(27,77,62,0.35)" />
            {target > 0 && (
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={r}
                stroke={colors.primary}
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${c} ${c}`}
                strokeDashoffset={c * (1 - progress)}
                transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              />
            )}
          </Svg>
          <Text style={styles.count}>{justFinished ? '✓' : count}</Text>
          <Text style={styles.countSub}>
            {justFinished ? t.completed : target ? `/ ${target}` : t.tapToCount}
          </Text>
        </Animated.View>
      </Pressable>

      <View style={styles.targetRow}>
        <Text style={styles.targetLabel}>{t.target}</Text>
        {TARGETS.map((n) => (
          <Chip key={n} label={n ? String(n) : t.infinite} active={target === n} onPress={() => { setTarget(n); setCount(0); }} />
        ))}
      </View>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{rounds}</Text>
          <Text style={styles.statLabel}>{t.rounds}</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{tasbih.byDate[dateKey(new Date())] || 0}</Text>
          <Text style={styles.statLabel}>{t.todayTotal}</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{tasbih.total}</Text>
          <Text style={styles.statLabel}>{t.allTime}</Text>
        </Card>
      </View>

      <Pressable onPress={reset} style={styles.reset} hitSlop={8}>
        <Ionicons name="refresh" size={18} color={colors.textMuted} />
        <Text style={styles.resetText}>{t.reset}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { gap: space.sm, paddingBottom: space.sm },
  arabic: { color: colors.primary, fontSize: 30, textAlign: 'center', marginTop: space.lg },
  tapArea: { alignItems: 'center', marginVertical: space.xl },
  count: { color: colors.text, fontSize: 64, fontWeight: '700', fontVariant: ['tabular-nums'] },
  countSub: { color: colors.textMuted, fontSize: 16 },
  targetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, marginBottom: space.xl },
  targetLabel: { color: colors.textMuted, marginRight: space.xs },
  stats: { flexDirection: 'row', gap: space.md },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: space.sm },
  statValue: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  reset: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  resetText: { color: colors.textMuted, fontSize: 15 },
});
