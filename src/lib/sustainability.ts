import "server-only";
import { db } from "./db";

/**
 * Sustainability estimates. Assumptions (documented and shown in the UI):
 *  - Baseline irrigation = the same depth applied to the whole farm instead of only the treated zone share.
 *  - Baseline treatment = blanket application over the whole farm.
 *  - Water cost ₹0.05/L (pumping energy), blanket spray cost ₹1,800/acre per application. Configure for your locality.
 */
export const ASSUMPTIONS = {
  waterCostPerLitre: 0.05,
  sprayCostPerAcre: 1800,
  notes: [
    "Water savings compare zone-targeted irrigation with applying the same depth across the whole farm.",
    "Chemical savings compare spot or zone treatment with a blanket application over the whole farm.",
    "Costs use configurable local defaults (₹0.05 per litre pumped, ₹1,800 per acre per spray).",
    "All savings are estimates, not measured outcomes.",
  ],
};

export function sustainability(farmId: string) {
  const d = db();
  const farm = d.farms.find((f) => f.id === farmId)!;
  const iv = d.interventions.filter((i) => i.farmId === farmId);
  const irr = iv.filter((i) => i.type === "irrigation" && i.waterLitres);
  const water = irr.reduce((a, i) => a + (i.waterLitres ?? 0), 0);
  const baseline = irr.reduce((a, i) => a + (i.waterLitres ?? 0) / Math.max(0.05, i.areaShare ?? 1), 0);
  const treatments = iv.filter((i) => i.type === "treatment");
  const treatedShare = treatments.length ? treatments.reduce((a, i) => a + (i.areaShare ?? 1), 0) / treatments.length : 0;
  const chemicalFree = treatments.filter((t) => !t.chemicalUsed || /none/i.test(t.chemicalUsed)).length;
  const avoidedSprayAcres = treatments.reduce((a, t) => a + farm.sizeAcres * (1 - (t.areaShare ?? 1)), 0);
  const recovery = iv.filter((i) => i.healthBefore != null && i.healthAfter != null).map((i) => ({ action: i.action, before: i.healthBefore!, after: i.healthAfter! }));
  return {
    recordedWaterLitres: water,
    estimatedWaterSavedLitres: Math.round(baseline - water),
    targetedTreatmentCoverage: treatedShare,
    treatments: treatments.length,
    chemicalFreeTreatments: chemicalFree,
    estimatedCostSaving: Math.round((baseline - water) * ASSUMPTIONS.waterCostPerLitre + avoidedSprayAcres * ASSUMPTIONS.sprayCostPerAcre),
    chemicalLog: treatments.map((t) => ({ at: t.at, action: t.action, chemical: t.chemicalUsed ?? "Not recorded", areaShare: t.areaShare })),
    recovery,
    assumptions: ASSUMPTIONS,
  };
}
