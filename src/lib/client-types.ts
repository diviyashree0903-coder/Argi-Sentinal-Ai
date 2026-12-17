import type { Assessment } from "./engine";
import type { Farm, Scan, SensorReading } from "./types";

export interface ZoneIntel {
  id: string;
  name: string;
  crop: string;
  stage: string;
  polygon: [number, number][];
  device?: { id: string; name: string; online: boolean; battery: number; ageMin: number | null; virtual: boolean };
  reading?: SensorReading;
  satellite: { date?: string; cloud?: number; source?: string; ndvi?: number | null; ndre?: number | null; ndmi?: number | null };
  assessment: Assessment & { label: string };
}

export interface WeatherT {
  source: string;
  live: boolean;
  fetchedAt: string;
  current: { temp: number; humidity: number; wind: number; rain: number; code: number };
  hourly: { time: string; temp: number; humidity: number; rainProb: number; rain: number }[];
  daily: { date: string; tMax: number; tMin: number; rain: number; rainProb: number; humidity: number; wind: number; code: number; label?: string }[];
}

export interface Intel {
  farm: Farm;
  score: number | null;
  weather: WeatherT;
  zones: ZoneIntel[];
  openRecommendations: number;
  recentScans: (Scan & { zoneName?: string })[];
}
