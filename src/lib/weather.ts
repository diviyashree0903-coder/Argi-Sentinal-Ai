import "server-only";

export interface Weather {
  source: string;
  live: boolean;
  fetchedAt: string;
  current: { temp: number; humidity: number; wind: number; rain: number; code: number };
  hourly: { time: string; temp: number; humidity: number; rainProb: number; rain: number }[];
  daily: { date: string; tMax: number; tMin: number; rain: number; rainProb: number; humidity: number; wind: number; code: number }[];
}

const cache = new Map<string, { at: number; data: Weather }>();
const TTL = 30 * 60 * 1000;

export async function getWeather(lat: number, lng: number): Promise<Weather> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code` +
      `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max,weather_code` +
      `&forecast_days=7&timezone=auto`;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    const res = await fetch(url, { signal: ctl.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!res.ok) throw new Error("weather " + res.status);
    const j = await res.json();
    const nowIdx = Math.max(0, (j.hourly.time as string[]).findIndex((t: string) => new Date(t).getTime() >= Date.now() - 3600000));
    const data: Weather = {
      source: "Open-Meteo forecast API",
      live: true,
      fetchedAt: new Date().toISOString(),
      current: {
        temp: j.current.temperature_2m,
        humidity: j.current.relative_humidity_2m,
        wind: j.current.wind_speed_10m,
        rain: j.current.precipitation,
        code: j.current.weather_code,
      },
      hourly: (j.hourly.time as string[]).slice(nowIdx, nowIdx + 24).map((t, k) => ({
        time: t,
        temp: j.hourly.temperature_2m[nowIdx + k],
        humidity: j.hourly.relative_humidity_2m[nowIdx + k],
        rainProb: j.hourly.precipitation_probability[nowIdx + k] ?? 0,
        rain: j.hourly.precipitation[nowIdx + k] ?? 0,
      })),
      daily: (j.daily.time as string[]).map((t, k) => ({
        date: t,
        tMax: j.daily.temperature_2m_max[k],
        tMin: j.daily.temperature_2m_min[k],
        rain: j.daily.precipitation_sum[k] ?? 0,
        rainProb: j.daily.precipitation_probability_max[k] ?? 0,
        humidity: j.daily.relative_humidity_2m_mean?.[k] ?? 70,
        wind: j.daily.wind_speed_10m_max[k],
        code: j.daily.weather_code[k],
      })),
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    return simulatedWeather();
  }
}

/** Fallback used when the network or API is unavailable. Clearly labelled as simulated. */
export function simulatedWeather(): Weather {
  const t0 = Date.now();
  const hourly = Array.from({ length: 24 }, (_, k) => {
    const d = new Date(t0 + k * 3600000);
    const di = Math.sin(((d.getHours() - 8) / 24) * Math.PI * 2);
    return { time: d.toISOString().slice(0, 16), temp: Math.round((28 + di * 4) * 10) / 10, humidity: Math.round(70 - di * 12), rainProb: k > 14 && k < 20 ? 55 : 15, rain: k > 15 && k < 18 ? 1.2 : 0 };
  });
  const daily = Array.from({ length: 7 }, (_, k) => ({
    date: new Date(t0 + k * 86400000).toISOString().slice(0, 10),
    tMax: 31 + (k % 3),
    tMin: 22 + (k % 2),
    rain: [0, 2, 8, 14, 3, 0, 0][k],
    rainProb: [10, 35, 60, 75, 40, 15, 10][k],
    humidity: [68, 74, 84, 88, 80, 70, 66][k],
    wind: [9, 11, 14, 16, 12, 8, 7][k],
    code: [1, 2, 61, 63, 3, 1, 0][k],
  }));
  return { source: "Simulated weather (offline fallback – Demo Data)", live: false, fetchedAt: new Date().toISOString(), current: { temp: hourly[0].temp, humidity: hourly[0].humidity, wind: 9, rain: 0, code: 1 }, hourly, daily };
}

export const WEATHER_CODES: Record<number, string> = {
  0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers", 95: "Thunderstorm", 96: "Thunderstorm, hail", 99: "Thunderstorm, hail",
};
