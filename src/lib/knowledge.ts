/**
 * Crop knowledge base used by the rule-based engine.
 * Thresholds are illustrative defaults for the hackathon MVP and must be
 * calibrated with local agronomists and sensor-specific calibration curves.
 */
export interface CropProfile {
  name: string;
  moisture: [number, number]; // volumetric soil moisture % comfortable band
  heatMax: number; // °C air temperature above which heat stress is likely
  ph: [number, number];
  fungalHumidity: number; // % RH above which fungal risk rises
  fungalTemp: [number, number];
  ndviHealthy: number; // expected NDVI for mid-season canopy
  diseases: { name: string; type: "fungal" | "bacterial" | "viral" | "pest"; signs: string }[];
  stages: string[];
}

const STAGES = ["Germination", "Vegetative", "Flowering", "Fruiting / grain fill", "Maturity"];

export const CROPS: Record<string, CropProfile> = {
  Tomato: {
    name: "Tomato", moisture: [28, 45], heatMax: 35, ph: [6.0, 7.0], fungalHumidity: 80, fungalTemp: [18, 29], ndviHealthy: 0.7, stages: STAGES,
    diseases: [
      { name: "Early blight", type: "fungal", signs: "Brown concentric-ring lesions on older leaves" },
      { name: "Late blight", type: "fungal", signs: "Water-soaked grey-green patches, white growth under leaf in humid weather" },
      { name: "Septoria leaf spot", type: "fungal", signs: "Many small circular spots with dark borders" },
      { name: "Tomato leaf curl virus", type: "viral", signs: "Upward curling, yellowing leaf margins, stunting" },
    ],
  },
  Rice: {
    name: "Rice", moisture: [45, 70], heatMax: 35, ph: [5.5, 7.0], fungalHumidity: 85, fungalTemp: [22, 30], ndviHealthy: 0.75, stages: ["Seedling", "Tillering", "Panicle initiation", "Heading / flowering", "Ripening"],
    diseases: [
      { name: "Rice blast", type: "fungal", signs: "Diamond-shaped lesions with grey centres" },
      { name: "Brown spot", type: "fungal", signs: "Oval brown spots with yellow halo" },
      { name: "Bacterial leaf blight", type: "bacterial", signs: "Yellowing that starts at leaf tips and margins" },
      { name: "Stem borer", type: "pest", signs: "Dead hearts, white heads" },
    ],
  },
  Potato: {
    name: "Potato", moisture: [30, 45], heatMax: 30, ph: [5.0, 6.5], fungalHumidity: 85, fungalTemp: [10, 25], ndviHealthy: 0.7, stages: STAGES,
    diseases: [
      { name: "Late blight", type: "fungal", signs: "Dark water-soaked lesions, rapid spread in cool humid weather" },
      { name: "Early blight", type: "fungal", signs: "Target-like brown lesions on lower leaves" },
    ],
  },
  Maize: {
    name: "Maize", moisture: [25, 40], heatMax: 35, ph: [5.8, 7.0], fungalHumidity: 85, fungalTemp: [18, 27], ndviHealthy: 0.72, stages: STAGES,
    diseases: [
      { name: "Northern leaf blight", type: "fungal", signs: "Long cigar-shaped grey-green lesions" },
      { name: "Common rust", type: "fungal", signs: "Brick-red pustules on both leaf surfaces" },
      { name: "Fall armyworm", type: "pest", signs: "Ragged holes in whorl leaves, frass" },
    ],
  },
  Cotton: {
    name: "Cotton", moisture: [22, 38], heatMax: 38, ph: [5.8, 8.0], fungalHumidity: 85, fungalTemp: [20, 30], ndviHealthy: 0.68, stages: STAGES,
    diseases: [
      { name: "Alternaria leaf spot", type: "fungal", signs: "Brown spots with concentric rings" },
      { name: "Pink bollworm", type: "pest", signs: "Rosette flowers, damaged bolls" },
      { name: "Whitefly", type: "pest", signs: "Sticky honeydew, yellowing, sooty mould" },
    ],
  },
  Wheat: {
    name: "Wheat", moisture: [25, 40], heatMax: 32, ph: [6.0, 7.5], fungalHumidity: 80, fungalTemp: [12, 25], ndviHealthy: 0.7, stages: STAGES,
    diseases: [
      { name: "Yellow rust", type: "fungal", signs: "Yellow stripes of pustules along veins" },
      { name: "Leaf rust", type: "fungal", signs: "Orange-brown scattered pustules" },
    ],
  },
  Sugarcane: {
    name: "Sugarcane", moisture: [35, 55], heatMax: 38, ph: [6.0, 7.5], fungalHumidity: 85, fungalTemp: [22, 32], ndviHealthy: 0.75, stages: ["Germination", "Tillering", "Grand growth", "Maturity", "Harvest"],
    diseases: [
      { name: "Red rot", type: "fungal", signs: "Drying of leaves, red internal stalk tissue" },
      { name: "Early shoot borer", type: "pest", signs: "Dead hearts in young crop" },
    ],
  },
  Chilli: {
    name: "Chilli", moisture: [28, 42], heatMax: 35, ph: [6.0, 7.0], fungalHumidity: 80, fungalTemp: [20, 30], ndviHealthy: 0.66, stages: STAGES,
    diseases: [
      { name: "Anthracnose (fruit rot)", type: "fungal", signs: "Sunken dark lesions on fruit" },
      { name: "Leaf curl complex", type: "viral", signs: "Curled, puckered leaves; vectored by thrips/whitefly" },
      { name: "Thrips", type: "pest", signs: "Silvery scarring, upward curling" },
    ],
  },
  Banana: {
    name: "Banana", moisture: [35, 55], heatMax: 38, ph: [5.5, 7.0], fungalHumidity: 85, fungalTemp: [22, 30], ndviHealthy: 0.75, stages: ["Establishment", "Vegetative", "Shooting", "Bunch development", "Harvest"],
    diseases: [
      { name: "Sigatoka leaf spot", type: "fungal", signs: "Streaks that become dark spots with grey centres" },
      { name: "Fusarium wilt", type: "fungal", signs: "Yellowing of older leaves, split pseudostem" },
    ],
  },
  Groundnut: {
    name: "Groundnut", moisture: [22, 38], heatMax: 35, ph: [5.5, 7.0], fungalHumidity: 85, fungalTemp: [20, 30], ndviHealthy: 0.65, stages: STAGES,
    diseases: [
      { name: "Early leaf spot", type: "fungal", signs: "Brown spots with yellow halo on upper surface" },
      { name: "Late leaf spot", type: "fungal", signs: "Dark spots, darker on lower surface" },
      { name: "Leaf miner", type: "pest", signs: "Mines and folded leaflets" },
    ],
  },
};

export const CROP_NAMES = Object.keys(CROPS);
export const crop = (name: string): CropProfile => CROPS[name] ?? CROPS.Tomato;

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "ta", name: "தமிழ் (Tamil)" },
  { code: "kn", name: "ಕನ್ನಡ (Kannada)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "hi", name: "हिन्दी (Hindi)" },
  { code: "ml", name: "മലയാളം (Malayalam)" },
];
