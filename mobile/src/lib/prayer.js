import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';

export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const FARD_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

// Built-in adhan methods plus regional ones that adhan doesn't ship.
export const METHODS = [
  { id: 'MuslimWorldLeague', label: 'Muslim World League (18° / 17°)' },
  { id: 'Morocco', label: 'Maroc – Habous (19° / 17°)' },
  { id: 'Algeria', label: 'Algérie (18° / 17°)' },
  { id: 'Tunisia', label: 'Tunisie (18° / 18°)' },
  { id: 'France', label: 'France – UOIF (12° / 12°)' },
  { id: 'Egyptian', label: 'Egyptian General Authority (19.5° / 17.5°)' },
  { id: 'UmmAlQura', label: 'Umm al-Qura, Makkah' },
  { id: 'Karachi', label: 'University of Islamic Sciences, Karachi' },
  { id: 'NorthAmerica', label: 'ISNA – North America (15° / 15°)' },
  { id: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
  { id: 'Dubai', label: 'Dubai' },
  { id: 'Kuwait', label: 'Kuwait' },
  { id: 'Qatar', label: 'Qatar' },
  { id: 'Singapore', label: 'Singapore / Malaysia / Indonesia' },
  { id: 'Turkey', label: 'Diyanet, Turkey' },
  { id: 'Tehran', label: 'Institute of Geophysics, Tehran' },
];

const CUSTOM_ANGLES = {
  Morocco: [19, 17],
  Algeria: [18, 17],
  Tunisia: [18, 18],
  France: [12, 12],
};

const COUNTRY_METHOD = {
  MA: 'Morocco', DZ: 'Algeria', TN: 'Tunisia',
  SA: 'UmmAlQura', AE: 'Dubai', KW: 'Kuwait', QA: 'Qatar',
  EG: 'Egyptian', LY: 'Egyptian', SD: 'Egyptian',
  PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi',
  TR: 'Turkey', IR: 'Tehran',
  SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore',
  US: 'NorthAmerica', CA: 'NorthAmerica',
  GB: 'MoonsightingCommittee',
};

export function resolveMethodId(settings, location) {
  if (settings.method && settings.method !== 'auto') return settings.method;
  return COUNTRY_METHOD[location?.countryCode?.toUpperCase()] || 'MuslimWorldLeague';
}

export function methodLabel(id) {
  return METHODS.find((m) => m.id === id)?.label ?? id;
}

function buildParams(settings, location) {
  const id = resolveMethodId(settings, location);
  let params;
  if (CUSTOM_ANGLES[id]) {
    const [fajr, isha] = CUSTOM_ANGLES[id];
    params = new CalculationParameters('Other', fajr, isha);
  } else {
    params = (CalculationMethod[id] || CalculationMethod.MuslimWorldLeague)();
  }
  params.madhab = settings.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const coords = new Coordinates(location.latitude, location.longitude);
  params.highLatitudeRule = HighLatitudeRule.recommended(coords);
  const adj = settings.adjustments || {};
  for (const key of PRAYER_KEYS) {
    params.adjustments[key] = (params.adjustments[key] || 0) + (adj[key] || 0);
  }
  return { params, coords };
}

// Returns { fajr, sunrise, dhuhr, asr, maghrib, isha, middleOfNight, lastThird } as Date objects.
export function getPrayerTimes(date, location, settings) {
  if (!location) return null;
  const { params, coords } = buildParams(settings, location);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const pt = new PrayerTimes(coords, day, params);
  const sunnah = new SunnahTimes(pt);
  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    middleOfNight: sunnah.middleOfTheNight,
    lastThird: sunnah.lastThirdOfTheNight,
  };
}

// Figures out the previous and next prayer around `now`, rolling over to tomorrow after Isha.
export function getPrayerState(now, location, settings) {
  const today = getPrayerTimes(now, location, settings);
  if (!today) return null;

  let next = PRAYER_KEYS.find((k) => today[k] > now);
  let nextTime;
  let isTomorrow = false;
  if (next) {
    nextTime = today[next];
  } else {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    next = 'fajr';
    nextTime = getPrayerTimes(tomorrow, location, settings).fajr;
    isTomorrow = true;
  }

  let current = [...PRAYER_KEYS].reverse().find((k) => today[k] <= now);
  let currentTime = current ? today[current] : null;
  if (!current) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    current = 'isha';
    currentTime = getPrayerTimes(yesterday, location, settings).isha;
  }

  const total = nextTime - currentTime;
  const progress = total > 0 ? Math.min(1, Math.max(0, (now - currentTime) / total)) : 0;
  return { today, next, nextTime, isTomorrow, current, currentTime, progress };
}

export const KAABA = { latitude: 21.4225, longitude: 39.8262 };

export function qiblaBearing(location) {
  return Qibla(new Coordinates(location.latitude, location.longitude));
}

export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const pad = (n) => String(n).padStart(2, '0');

export function formatTime(date, format = '24h') {
  if (!date) return '--:--';
  const h = date.getHours();
  const m = pad(date.getMinutes());
  if (format === '12h') {
    const suffix = h < 12 ? 'AM' : 'PM';
    return `${h % 12 || 12}:${m} ${suffix}`;
  }
  return `${pad(h)}:${m}`;
}

export function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
