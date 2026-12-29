import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Background, Button } from '../components/ui';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../lib/i18n';
import { colors, radius, space } from '../lib/theme';

export default function Welcome() {
  const { t, lang, setLang, setName, locateWithGps, locating } = useApp();
  const insets = useSafeAreaInsets();
  const [value, setValue] = useState('');
  const trimmed = value.trim();

  const start = async () => {
    if (!trimmed) return;
    // Ask for location here so the prayer times are ready on the first screen.
    // If it's refused, the home screen offers a city search instead.
    await locateWithGps();
    setName(trimmed);
  };

  return (
    <Background>
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.langRow}>
          {LANGUAGES.map((l) => (
            <Pressable key={l.code} onPress={() => setLang(l.code)}>
              <Text style={[styles.lang, lang === l.code && styles.langActive]}>{l.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.hero}>
          <View style={styles.logo}>
            <Ionicons name="moon" size={44} color={colors.primary} />
          </View>
          <Text style={styles.arabic}>صلواتي</Text>
          <Text style={styles.title}>{t.welcomeTitle}</Text>
          <Text style={styles.subtitle}>{t.welcomeSubtitle}</Text>
        </View>

        <View>
          <Text style={styles.label}>{t.yourName}</Text>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={t.namePlaceholder}
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={start}
            maxLength={30}
          />
          {locating ? (
            <View style={styles.locating}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.locatingText}>{t.locating}</Text>
            </View>
          ) : (
            <Button title={t.start} icon="arrow-forward" onPress={start} disabled={!trimmed} />
          )}
          <Text style={styles.note}>
            <Ionicons name="lock-closed-outline" size={12} /> {t.noAccount}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Background>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: space.xl, justifyContent: 'space-between' },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.lg },
  lang: { color: colors.textFaint, fontSize: 14, fontWeight: '600' },
  langActive: { color: colors.primary },
  hero: { alignItems: 'center' },
  logo: {
    width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, marginBottom: space.lg,
  },
  arabic: { color: colors.primary, fontSize: 34, marginBottom: space.sm },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: colors.textMuted, fontSize: 16, textAlign: 'center', marginTop: space.md, lineHeight: 22 },
  label: { color: colors.textMuted, fontSize: 14, marginBottom: space.sm, marginLeft: space.xs },
  input: {
    backgroundColor: colors.glassStrong, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md,
    color: colors.text, fontSize: 18, paddingHorizontal: space.lg, paddingVertical: 14, marginBottom: space.lg,
  },
  locating: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.sm, paddingVertical: 14 },
  locatingText: { color: colors.textMuted },
  note: { color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: space.lg },
});
