import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { colors, radius, space } from '../lib/theme';

// OpenStreetMap search works without location permission, unlike the native geocoder.
async function searchPlaces(query, lang) {
  const url =
    'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8' +
    `&featureType=settlement&accept-language=${lang}&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'SALAWATI-mobile/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.map((p) => {
    const a = p.address || {};
    return {
      id: String(p.place_id),
      latitude: Number(p.lat),
      longitude: Number(p.lon),
      city: a.city || a.town || a.village || a.municipality || p.name,
      region: a.state || a.region || '',
      country: a.country || '',
      countryCode: (a.country_code || '').toUpperCase(),
    };
  });
}

export default function CitySearch({ visible, onClose }) {
  const { t, lang, setLocation } = useApp();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const run = async () => {
    if (query.trim().length < 2) return;
    setLoading(true);
    setError(false);
    try {
      setResults(await searchPlaces(query.trim(), lang));
    } catch {
      setError(true);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const pick = (place) => {
    setLocation({
      latitude: place.latitude,
      longitude: place.longitude,
      city: place.city,
      country: place.country,
      countryCode: place.countryCode,
      manual: true,
    });
    setQuery('');
    setResults(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{t.searchCity}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>
          <View style={styles.inputRow}>
            <Ionicons name="search" size={18} color={colors.textFaint} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={run}
              placeholder="Casablanca, Paris, Alger…"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              returnKeyType="search"
              autoFocus
            />
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Pressable onPress={run} hitSlop={8}>
                <Text style={styles.searchBtn}>{t.search}</Text>
              </Pressable>
            )}
          </View>
          {results?.length === 0 && (
            <Text style={styles.empty}>{error ? t.locationError : t.noResults}</Text>
          )}
          {results?.map((p) => (
            <Pressable key={p.id} onPress={() => pick(p)} style={styles.result}>
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.city}>{p.city}</Text>
                <Text style={styles.sub}>{[p.region, p.country].filter(Boolean).join(', ')}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: '#0B2420', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: space.lg, paddingTop: space.xl, minHeight: 360,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.lg },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.glassStrong,
    borderRadius: radius.md, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.border,
    marginBottom: space.md,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  searchBtn: { color: colors.primary, fontWeight: '700' },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: space.lg },
  result: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  city: { color: colors.text, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.textMuted, fontSize: 13 },
});
