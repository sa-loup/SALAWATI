// Gregorian -> Hijri. Uses the Umm al-Qura calendar from Intl when the JS engine
// supports it, otherwise falls back to the tabular (arithmetic) Islamic calendar.

let umalqura;
try {
  umalqura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
} catch {
  umalqura = null;
}

function fromIntl(date) {
  if (!umalqura?.formatToParts) return null;
  try {
    const parts = umalqura.formatToParts(date);
    const get = (type) => Number(parts.find((p) => p.type === type)?.value);
    const result = { day: get('day'), month: get('month'), year: get('year') };
    // Engines without the calendar silently return Gregorian values.
    if (result.year > 1300 && result.year < 1700 && result.month >= 1 && result.month <= 12) {
      return result;
    }
  } catch {}
  return null;
}

function tabular(date) {
  const jd = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) + 2440588;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { day, month, year };
}

export function toHijri(date, adjustDays = 0) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  if (adjustDays) d.setDate(d.getDate() + adjustDays);
  return fromIntl(d) || tabular(d);
}

export function formatHijri(date, t, adjustDays = 0) {
  const h = toHijri(date, adjustDays);
  return `${h.day} ${t.hijriMonths[h.month - 1]} ${h.year}`;
}

export const _tabular = tabular;
