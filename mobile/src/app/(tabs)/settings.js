import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import CitySearch from '../../components/CitySearch';
import { Card, Chip, OptionSheet, Row, Screen, SectionLabel, Title } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { formatHijri } from '../../lib/hijri';
import { LANGUAGES } from '../../lib/i18n';
import { sendTestNotification } from '../../lib/notifications';
import { FARD_KEYS, METHODS, PRAYER_KEYS, methodLabel, resolveMethodId } from '../../lib/prayer';
import { colors, radius, space } from '../../lib/theme';

const REMINDERS = [0, 5, 10, 15, 20, 30];

function Stepper({ value, onChange, min = -30, max = 30 }) {
  const step = (d) => {
    const next = Math.min(max, Math.max(min, value + d));
    if (next !== value) {
      Haptics.selectionAsync();
      onChange(next);
    }
  };
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => step(-1)} hitSlop={8} style={styles.stepBtn}>
        <Ionicons name="remove" size={18} color={colors.text} />
      </Pressable>
      <Text style={styles.stepValue}>{value > 0 ? `+${value}` : value}</Text>
      <Pressable onPress={() => step(1)} hitSlop={8} style={styles.stepBtn}>
        <Ionicons name="add" size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

export default function Settings() {
  const app = useApp();
  const { t, name, lang, location, settings, scheduledCount, locating } = app;
  const n = settings.notifications;
  const [nameDraft, setNameDraft] = useState(name);
  const [sheet, setSheet] = useState(null); // 'method' | 'madhab' | 'reminder'
  const [searchOpen, setSearchOpen] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => setNameDraft(name), [name]);

  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== name) app.setName(trimmed);
    else setNameDraft(name);
  };

  const refreshGps = async () => {
    setMessage(null);
    const err = await app.locateWithGps();
    if (err) setMessage(t[err]);
  };

  const test = async () => {
    const ok = await sendTestNotification(t);
    setMessage(ok ? t.testSent : t.notifDenied);
  };

  const confirmReset = () =>
    Alert.alert(t.resetConfirmTitle, t.resetConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.confirm, style: 'destructive', onPress: app.resetAll },
    ]);

  const effectiveMethod = resolveMethodId(settings, location);
  const methodValue =
    settings.method === 'auto' ? `${t.methodAuto.split(' (')[0]} · ${methodLabel(effectiveMethod).split(' (')[0]}` : methodLabel(settings.method);

  return (
    <Screen>
      <Title>{t.settingsTitle}</Title>

      <SectionLabel>{t.profile}</SectionLabel>
      <Card style={styles.group}>
        <View style={styles.nameRow}>
          <Ionicons name="person-outline" size={20} color={colors.primary} />
          <TextInput
            value={nameDraft}
            onChangeText={setNameDraft}
            onBlur={saveName}
            onSubmitEditing={saveName}
            style={styles.nameInput}
            placeholder={t.namePlaceholder}
            placeholderTextColor={colors.textFaint}
            maxLength={30}
            returnKeyType="done"
          />
          <Ionicons name="pencil" size={16} color={colors.textFaint} />
        </View>
        <View style={styles.chipRow}>
          <Ionicons name="language-outline" size={20} color={colors.primary} />
          <Text style={styles.inlineLabel}>{t.language}</Text>
          {LANGUAGES.map((l) => (
            <Chip key={l.code} label={l.label} active={lang === l.code} onPress={() => app.setLang(l.code)} />
          ))}
        </View>
      </Card>

      <SectionLabel>{t.location}</SectionLabel>
      <Card style={styles.group}>
        <Row
          icon={location?.manual ? 'location-outline' : 'navigate-outline'}
          label={t.currentLocation}
          value={location ? location.city || `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}` : '—'}
        />
        <Row icon="locate-outline" label={locating ? t.locating : t.refreshLocation} onPress={locating ? undefined : refreshGps} />
        <Row icon="search-outline" label={t.searchCity} onPress={() => setSearchOpen(true)} last />
      </Card>

      <SectionLabel>{t.calculation}</SectionLabel>
      <Card style={styles.group}>
        <Row icon="calculator-outline" label={t.method} value={methodValue} onPress={() => setSheet('method')} />
        <Row
          icon="partly-sunny-outline"
          label={t.madhab}
          value={settings.madhab === 'hanafi' ? t.hanafi : 'Standard'}
          onPress={() => setSheet('madhab')}
        />
        <View style={[styles.adjustRow, styles.rowBorder]}>
          <Ionicons name="moon-outline" size={20} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: space.md }}>
            <Text style={styles.inlineLabel}>{t.hijriAdjust}</Text>
            <Text style={styles.hint}>{formatHijri(new Date(), t, settings.hijriAdjust)}</Text>
          </View>
          <Stepper value={settings.hijriAdjust} min={-2} max={2} onChange={(v) => app.updateSettings({ hijriAdjust: v })} />
        </View>
        <Text style={[styles.inlineLabel, { marginTop: space.md, marginBottom: space.xs }]}>{t.adjustments}</Text>
        {PRAYER_KEYS.map((k, i) => (
          <View key={k} style={[styles.adjustRow, i < PRAYER_KEYS.length - 1 && styles.rowBorder]}>
            <Text style={[styles.inlineLabel, { flex: 1 }]}>{t.prayers[k]}</Text>
            <Stepper
              value={settings.adjustments[k]}
              onChange={(v) => app.updateSettings({ adjustments: { ...settings.adjustments, [k]: v } })}
            />
          </View>
        ))}
      </Card>

      <SectionLabel>{t.notifications}</SectionLabel>
      <Card style={styles.group}>
        <Row
          icon="notifications-outline"
          label={t.notifEnabled}
          switchValue={n.enabled}
          onSwitch={(v) => app.updateNotifications({ enabled: v })}
        />
        {n.enabled && (
          <>
            <Text style={[styles.inlineLabel, { marginTop: space.md }]}>{t.notifPerPrayer}</Text>
            <View style={[styles.chipWrap, styles.rowBorder]}>
              {FARD_KEYS.map((k) => (
                <Chip
                  key={k}
                  label={t.prayers[k]}
                  active={n.perPrayer[k]}
                  onPress={() => app.updateNotifications({ perPrayer: { ...n.perPrayer, [k]: !n.perPrayer[k] } })}
                />
              ))}
            </View>
            <Row
              icon="alarm-outline"
              label={t.reminderBefore}
              value={n.reminderMinutes ? `${n.reminderMinutes} ${t.minutesBefore}` : t.off}
              onPress={() => setSheet('reminder')}
            />
            <Row
              icon="book-outline"
              label={t.fridayReminder}
              switchValue={n.friday}
              onSwitch={(v) => app.updateNotifications({ friday: v })}
            />
            <Row icon="paper-plane-outline" label={t.testNotification} onPress={test} last />
            {scheduledCount != null && (
              <Text style={styles.hint}>{scheduledCount} {t.scheduled}</Text>
            )}
          </>
        )}
      </Card>

      <SectionLabel>{t.display}</SectionLabel>
      <Card style={styles.group}>
        <View style={styles.chipRow}>
          <Ionicons name="time-outline" size={20} color={colors.primary} />
          <Text style={[styles.inlineLabel, { flex: 1 }]}>{t.timeFormat}</Text>
          <Chip label={t.h24} active={settings.timeFormat === '24h'} onPress={() => app.updateSettings({ timeFormat: '24h' })} />
          <Chip label={t.h12} active={settings.timeFormat === '12h'} onPress={() => app.updateSettings({ timeFormat: '12h' })} />
        </View>
      </Card>

      {message && <Text style={styles.message}>{message}</Text>}

      <Pressable onPress={confirmReset} style={styles.reset}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={styles.resetText}>{t.resetApp}</Text>
      </Pressable>
      <Text style={styles.version}>SALAWATI 1.0.0</Text>

      <OptionSheet
        visible={sheet === 'method'}
        title={t.method}
        selected={settings.method}
        options={[{ value: 'auto', label: `${t.methodAuto} — ${methodLabel(resolveMethodId({ method: 'auto' }, location))}` },
          ...METHODS.map((m) => ({ value: m.id, label: m.label }))]}
        onSelect={(v) => app.updateSettings({ method: v })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'madhab'}
        title={t.madhab}
        selected={settings.madhab}
        options={[{ value: 'shafi', label: t.shafi }, { value: 'hanafi', label: t.hanafi }]}
        onSelect={(v) => app.updateSettings({ madhab: v })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'reminder'}
        title={t.reminderBefore}
        selected={n.reminderMinutes}
        options={REMINDERS.map((m) => ({ value: m, label: m ? `${m} ${t.minutesBefore}` : t.off }))}
        onSelect={(v) => app.updateNotifications({ reminderMinutes: v })}
        onClose={() => setSheet(null)}
      />
      <CitySearch visible={searchOpen} onClose={() => setSearchOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { paddingVertical: space.xs },
  nameRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  nameInput: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 10 },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingVertical: space.md },
  inlineLabel: { color: colors.text, fontSize: 15, marginLeft: space.xs },
  hint: { color: colors.textFaint, fontSize: 12, marginLeft: space.xs, marginTop: 2, marginBottom: space.sm },
  adjustRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepBtn: {
    width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.border,
  },
  stepValue: { color: colors.text, fontSize: 15, fontWeight: '600', minWidth: 30, textAlign: 'center', fontVariant: ['tabular-nums'] },
  message: { color: colors.primary, textAlign: 'center', marginBottom: space.lg },
  reset: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.md },
  resetText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
  version: { color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: space.sm },
});
