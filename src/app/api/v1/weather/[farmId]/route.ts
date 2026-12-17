import { farmFor, ok, route } from "@/lib/api";
import { crop } from "@/lib/knowledge";
import { db } from "@/lib/db";
import { getWeather, WEATHER_CODES } from "@/lib/weather";

export const GET = route(async (_req, { user, params }) => {
  const farm = farmFor(user, params.farmId);
  const w = await getWeather(farm.location.lat, farm.location.lng);
  const zones = db().farm_zones.filter((z) => z.farmId === farm.id);
  const insights: { level: "info" | "warning" | "critical"; title: string; body: string }[] = [];
  const hot = w.daily.filter((d) => zones.some((z) => d.tMax + farm.scenario.temp > crop(z.crop).heatMax));
  if (hot.length) insights.push({ level: "warning", title: "Heat stress warning", body: `Max temperature exceeds crop thresholds on ${hot.length} day(s): ${hot.map((d) => d.date).join(", ")}. Irrigate early morning and avoid midday field work.` });
  const fungal = w.daily.filter((d) => d.humidity >= 80 && (d.tMax + d.tMin) / 2 >= 18 && (d.tMax + d.tMin) / 2 <= 30);
  if (fungal.length) insights.push({ level: fungal.length >= 3 ? "critical" : "warning", title: "Fungal-favourable conditions", body: `${fungal.length} day(s) with humidity ≥80% and mild temperatures. Scout for leaf spots and blights. This is a risk condition, not a diagnosis.` });
  const rainy = w.daily.slice(0, 3).reduce((a, d) => a + d.rain, 0);
  insights.push(rainy >= 15
    ? { level: "info", title: "Irrigation planning", body: `${rainy.toFixed(0)} mm expected over 3 days. Consider postponing irrigation and checking drainage.` }
    : { level: "info", title: "Irrigation planning", body: `Only ${rainy.toFixed(0)} mm expected over 3 days. Follow sensor-based irrigation for each zone.` });
  if (w.daily.some((d) => d.wind >= 20)) insights.push({ level: "warning", title: "Windy days ahead", body: "Avoid spraying on days with wind above 15 km/h to prevent drift." });
  return ok({ weather: { ...w, currentLabel: WEATHER_CODES[w.current.code] ?? "—", daily: w.daily.map((d) => ({ ...d, label: WEATHER_CODES[d.code] ?? "—" })) }, insights });
});
