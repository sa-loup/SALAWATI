import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '../lib/theme';

export function Background({ children }) {
  return (
    <LinearGradient colors={[colors.bgTop, colors.bgBottom]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0.7 }} style={{ flex: 1 }}>
      <View style={styles.glowGold} pointerEvents="none" />
      {children}
    </LinearGradient>
  );
}

// Scrollable page body with safe-area padding at the top.
export function Screen({ children, scroll = true, contentStyle, refreshControl }) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl };
  return (
    <Background>
      {scroll ? (
        <ScrollView contentContainerStyle={[pad, contentStyle]} showsVerticalScrollIndicator={false} refreshControl={refreshControl} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
    </Background>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children, style }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function SectionLabel({ children }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Button({ title, onPress, icon, variant = 'primary', disabled, style }) {
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonGhost,
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={primary ? colors.bgBottom : colors.text} />}
      <Text style={[styles.buttonText, { color: primary ? colors.bgBottom : colors.text }]}>{title}</Text>
    </Pressable>
  );
}

// A settings row: label on the left, value / switch / chevron on the right.
export function Row({ label, value, onPress, switchValue, onSwitch, icon, last }) {
  const content = (
    <View style={[styles.row, !last && styles.rowBorder]}>
      {icon && <Ionicons name={icon} size={20} color={colors.primary} style={{ marginRight: space.md }} />}
      <Text style={styles.rowLabel}>{label}</Text>
      {onSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitch}
          trackColor={{ false: 'rgba(255,255,255,0.2)', true: colors.secondaryLight }}
          thumbColor={switchValue ? colors.primary : '#ccc'}
        />
      ) : (
        <>
          {value != null && <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>}
          {onPress && <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />}
        </>
      )}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: colors.bgBottom }]}>{label}</Text>
    </Pressable>
  );
}

// Bottom sheet listing options; calls onSelect(value) and closes.
export function OptionSheet({ visible, title, options, selected, onSelect, onClose }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <Text style={styles.sheetTitle}>{title}</Text>
        <ScrollView style={{ maxHeight: 420 }}>
          {options.map((o) => (
            <Pressable key={String(o.value)} onPress={() => { onSelect(o.value); onClose(); }} style={styles.sheetOption}>
              <Text style={[styles.sheetOptionText, o.value === selected && { color: colors.primary, fontWeight: '700' }]}>{o.label}</Text>
              {o.value === selected && <Ionicons name="checkmark" size={20} color={colors.primary} />}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

// Re-renders every `interval` ms and returns the current Date.
export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

const styles = StyleSheet.create({
  glowGold: {
    position: 'absolute', top: -120, left: -100, width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(166,124,82,0.10)',
  },
  card: {
    backgroundColor: colors.glass, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: space.lg, marginBottom: space.lg,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginBottom: space.lg },
  sectionLabel: {
    color: colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 1.2,
    textTransform: 'uppercase', marginBottom: space.sm, marginLeft: space.xs,
  },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
    paddingVertical: 14, paddingHorizontal: space.xl, borderRadius: radius.md,
  },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonGhost: { backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.border },
  buttonText: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, minHeight: 52 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { color: colors.text, fontSize: 15, flex: 1 },
  rowValue: { color: colors.textMuted, fontSize: 14, maxWidth: '55%', marginRight: space.xs, textAlign: 'right' },
  chip: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999,
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: '#0B2420', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg, paddingTop: space.xl,
  },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: space.md },
  sheetOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  sheetOptionText: { color: colors.text, fontSize: 15, flex: 1, marginRight: space.sm },
});
