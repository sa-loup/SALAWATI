import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { detectLanguage, translations } from '../lib/i18n';
import { dateKey } from '../lib/prayer';
import { rescheduleNotifications } from '../lib/notifications';

const STORAGE_KEY = 'salawati:v1';

export const DEFAULT_SETTINGS = {
  method: 'auto',
  madhab: 'shafi',
  timeFormat: '24h',
  hijriAdjust: 0,
  adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  notifications: {
    enabled: true,
    reminderMinutes: 0,
    friday: true,
    perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  },
};

const initialState = () => ({
  name: '',
  lang: detectLanguage(),
  settings: DEFAULT_SETTINGS,
  location: null, // { latitude, longitude, city, country, countryCode, manual }
  tracker: {}, // { 'YYYY-MM-DD': { fajr: true, ... } }
  tasbih: { total: 0, byDate: {} },
});

// Older saves may predate some settings: fill the gaps with defaults.
function merge(saved) {
  const base = initialState();
  const s = saved.settings || {};
  return {
    ...base,
    ...saved,
    settings: {
      ...DEFAULT_SETTINGS,
      ...s,
      adjustments: { ...DEFAULT_SETTINGS.adjustments, ...s.adjustments },
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...s.notifications,
        perPrayer: { ...DEFAULT_SETTINGS.notifications.perPrayer, ...s.notifications?.perPrayer },
      },
    },
    tasbih: { ...base.tasbih, ...saved.tasbih },
  };
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(initialState);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [scheduledCount, setScheduledCount] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setState(merge(JSON.parse(raw))))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const t = translations[state.lang] || translations.fr;

  // Keep the local notification queue in sync with location and settings,
  // and top it up whenever the app comes back to the foreground.
  const scheduleInputs = useRef();
  scheduleInputs.current = { location: state.location, settings: state.settings, t };
  const reschedule = useCallback(async () => {
    const { location, settings, t: tr } = scheduleInputs.current;
    const count = await rescheduleNotifications({ location, settings, t: tr });
    setScheduledCount(count);
    return count;
  }, []);

  useEffect(() => {
    if (!ready || !state.name) return;
    const timer = setTimeout(reschedule, 600);
    return () => clearTimeout(timer);
  }, [ready, state.name, state.location, state.settings, state.lang, reschedule]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && scheduleInputs.current.location) reschedule();
    });
    return () => sub.remove();
  }, [reschedule]);

  const setName = useCallback((name) => setState((s) => ({ ...s, name })), []);
  const setLang = useCallback((lang) => setState((s) => ({ ...s, lang })), []);
  const setLocation = useCallback((location) => setState((s) => ({ ...s, location })), []);
  const updateSettings = useCallback(
    (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    []
  );
  const updateNotifications = useCallback(
    (patch) =>
      setState((s) => ({
        ...s,
        settings: { ...s.settings, notifications: { ...s.settings.notifications, ...patch } },
      })),
    []
  );

  const togglePrayed = useCallback((key, date = new Date()) => {
    const dk = dateKey(date);
    setState((s) => {
      const day = { ...s.tracker[dk], [key]: !s.tracker[dk]?.[key] };
      return { ...s, tracker: { ...s.tracker, [dk]: day } };
    });
  }, []);

  const addTasbih = useCallback((n = 1) => {
    const dk = dateKey(new Date());
    setState((s) => ({
      ...s,
      tasbih: {
        total: s.tasbih.total + n,
        byDate: { ...s.tasbih.byDate, [dk]: (s.tasbih.byDate[dk] || 0) + n },
      },
    }));
  }, []);

  // Returns null on success, or an error message key.
  const locateWithGps = useCallback(async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return 'locationDenied';
      const pos =
        (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ||
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const { latitude, longitude } = pos.coords;
      let place = {};
      try {
        [place = {}] = await Location.reverseGeocodeAsync({ latitude, longitude });
      } catch {}
      setLocation({
        latitude,
        longitude,
        city: place.city || place.subregion || place.region || '',
        country: place.country || '',
        countryCode: place.isoCountryCode || '',
        manual: false,
      });
      return null;
    } catch {
      return 'locationError';
    } finally {
      setLocating(false);
    }
  }, [setLocation]);

  const resetAll = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    setState(initialState());
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      ready,
      locating,
      scheduledCount,
      t,
      setName,
      setLang,
      setLocation,
      updateSettings,
      updateNotifications,
      togglePrayed,
      addTasbih,
      locateWithGps,
      reschedule,
      resetAll,
    }),
    [state, ready, locating, scheduledCount, t, setName, setLang, setLocation, updateSettings,
      updateNotifications, togglePrayed, addTasbih, locateWithGps, reschedule, resetAll]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
