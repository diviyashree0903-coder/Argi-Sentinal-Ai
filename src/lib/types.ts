export type Role = "farmer" | "expert" | "manager" | "admin";
export type LatLng = [number, number];

export interface User {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  passwordHash: string;
  role: Role;
  language: string;
  state?: string;
  district?: string;
  demo: boolean;
  onboarded: boolean;
  emailVerified: boolean;
  preferences: {
    diseaseAlerts: boolean;
    weatherAlerts: boolean;
    irrigationReminders: boolean;
    nutrientMonitoring: boolean;
    lowBandwidth: boolean;
  };
  createdAt: string;
  disabled?: boolean;
}

export interface SatelliteObservation {
  date: string;
  ndvi: number | null;
  ndre: number | null;
  ndmi: number | null;
  cloud: number; // percent
  source: "sentinel-2" | "simulated";
}

export interface Zone {
  id: string;
  farmId: string;
  name: string;
  crop: string;
  variety?: string;
  sowingDate?: string;
  harvestDate?: string;
  stage: string;
  polygon: LatLng[];
  // Baseline profile used by the simulator for zones without live sensors
  profile: { moisture: number; airTemp: number; humidity: number; ph: number; ec: number; ndvi: number; ndre: number; ndmi: number };
  satellite: SatelliteObservation[];
}

export interface Scenario {
  moisture: number; // delta %
  temp: number; // delta °C
  disease: number; // 0..1 boost
  offline: boolean;
  rain: number; // mm next 24h
  recovery: number; // 0..1
}

export interface Farm {
  id: string;
  ownerId: string;
  name: string;
  place: string;
  location: { lat: number; lng: number };
  sizeAcres: number;
  unit: "acres" | "hectares";
  irrigation: string;
  soilType: string;
  boundary: LatLng[];
  demo: boolean;
  scenario: Scenario;
  createdAt: string;
}

export interface SensorDevice {
  id: string;
  farmId: string;
  zoneId: string;
  name: string;
  hardware: string;
  apiKeyHash: string;
  virtual: boolean;
  battery: number;
  calibration: { calibratedAt: string; method: string };
  thresholds: { moistureMin: number; moistureMax: number; tempMax: number };
  createdAt: string;
}

export interface SensorReading {
  id: string;
  deviceId: string;
  zoneId: string;
  ts: string;
  soilMoisture: number;
  soilTemp: number;
  airTemp: number;
  humidity: number;
  ph: number;
  ec: number;
  rainfall: number;
  battery: number;
  origin: "measured" | "simulated";
}

export interface ScanFeatures {
  width: number;
  height: number;
  brightness: number; // 0..255
  sharpness: number; // laplacian variance
  greenRatio: number; // share of plant-like green pixels
  yellowRatio: number;
  brownRatio: number;
  darkSpotRatio: number;
  plantCoverage: number; // share of pixels that look like foliage
}

export interface ScanResult {
  status: "ok" | "uncertain";
  modelVersion: string;
  modelKind: "heuristic-demo" | "trained";
  category: string;
  stressType: StressType;
  confidence: number;
  severity: "none" | "low" | "moderate" | "high" | null;
  symptoms: string[];
  possibleCauses: string[];
  alternatives: { name: string; note: string }[];
  nextSteps: string[];
  prevention: string[];
  qualityIssues: string[];
}

export interface Scan {
  id: string;
  userId: string;
  farmId: string;
  zoneId: string;
  crop: string;
  notes?: string;
  thumbnail: string; // small data URL
  features: ScanFeatures;
  result: ScanResult;
  review?: { expertId: string; expertName: string; status: "approved" | "corrected"; diagnosis?: string; note: string; at: string };
  createdAt: string;
}

export type StressType =
  | "healthy"
  | "disease"
  | "pest"
  | "water"
  | "nutrient"
  | "heat"
  | "mixed"
  | "unknown";

export interface Recommendation {
  id: string;
  farmId: string;
  zoneId: string;
  title: string;
  detail: string;
  category: "inspect" | "irrigation" | "nutrient" | "disease" | "pest" | "monitor" | "expert" | "heat";
  priority: "low" | "medium" | "high" | "critical";
  cost: "none" | "low" | "medium";
  source: "engine" | "expert";
  status: "open" | "done" | "dismissed";
  createdAt: string;
  completedAt?: string;
  recoveryNote?: string;
  key: string; // dedupe key
}

export interface Notification {
  id: string;
  userId: string;
  category: "critical" | "disease" | "pest" | "moisture" | "rain" | "heat" | "sensor" | "expert" | "irrigation" | "system";
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  key?: string;
}

export interface Consultation {
  id: string;
  farmerId: string;
  farmId: string;
  zoneId?: string;
  scanId?: string;
  expertId?: string;
  subject: string;
  status: "open" | "in_review" | "resolved";
  scheduledFor?: string;
  messages: { from: string; fromName: string; role: Role; text: string; at: string }[];
  createdAt: string;
}

export interface Intervention {
  id: string;
  farmId: string;
  zoneId: string;
  recommendationId?: string;
  action: string;
  type: "irrigation" | "treatment" | "inspection" | "soil-test" | "other";
  waterLitres?: number;
  chemicalUsed?: string;
  areaShare?: number; // share of farm treated 0..1
  at: string;
  healthBefore?: number;
  healthAfter?: number;
}

export interface RefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  family: string;
  expiresAt: string;
  revokedAt?: string;
  replacedBy?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  meta?: Record<string, unknown>;
  ip?: string;
  at: string;
}

export interface ResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  at: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  farmId: string;
  language: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  at: string;
}

export interface DB {
  version: number;
  users: User[];
  refresh_tokens: RefreshToken[];
  reset_tokens: ResetToken[];
  farms: Farm[];
  farm_zones: Zone[];
  sensor_devices: SensorDevice[];
  sensor_readings: SensorReading[];
  crop_scans: Scan[];
  recommendations: Recommendation[];
  interventions: Intervention[];
  consultations: Consultation[];
  notifications: Notification[];
  chat_sessions: ChatSession[];
  audit_logs: AuditLog[];
  contact_messages: ContactMessage[];
}
