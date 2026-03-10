import { Candidate, Output, PackageType, PurchasedPackage } from "./types";
import { computeWindowMax, prefixSum, windowSum } from "./utils";

function generateCandidates(
  prices: Float64Array,
  demands: Float64Array,
  packageTypes: PackageType[],
  topPerType = 150
): Candidate[] {
  const n = prices.length;
  const demandPref = prefixSum(demands);
  const candidates: Candidate[] = [];

  const groupedByDuration = new Map<number, PackageType[]>();
  for (const pkg of packageTypes) {
    if (!groupedByDuration.has(pkg.durationHours)) {
      groupedByDuration.set(pkg.durationHours, []);
    }
    groupedByDuration.get(pkg.durationHours)!.push(pkg);
  }

  for (const [duration, pkgs] of groupedByDuration) {
    if (duration > n) continue;

    const maxPriceByStart = computeWindowMax(prices, duration);

    for (const pkg of pkgs) {
      const discount = pkg.discountPercent / 100;
      const local: Candidate[] = [];

      for (let start = 0; start + duration <= n; start++) {
        const totalWindowDemand = windowSum(demandPref, start, start + duration);
        if (totalWindowDemand <= 0) continue;

        const usable = Math.min(pkg.maxEnergyMWh, totalWindowDemand);
        if (usable <= 0) continue;

        const estimatedGrossSaving = usable * maxPriceByStart[start] * discount;
        const estimatedNetSaving = estimatedGrossSaving - pkg.fee;

        if (estimatedNetSaving > 0) {
          local.push({
            startIndex: start,
            pkg,
            estimatedNetSaving,
          });
        }
      }

      local.sort((a, b) => b.estimatedNetSaving - a.estimatedNetSaving);
      candidates.push(...local.slice(0, topPerType));
    }
  }

  candidates.sort((a, b) => b.estimatedNetSaving - a.estimatedNetSaving);
  return candidates;
}

function evaluateCandidate(
  candidate: Candidate,
  prices: Float64Array,
  residualDemand: Float64Array
): {
  saving: number;
  allocatedEnergy: number;
  picks: Array<{ index: number; amount: number }>;
} {
  const { startIndex, pkg } = candidate;
  const end = startIndex + pkg.durationHours;
  const discount = pkg.discountPercent / 100;

  const hours: Array<{ index: number; price: number; demand: number }> = [];

  for (let i = startIndex; i < end; i++) {
    if (residualDemand[i] > 0) {
      hours.push({
        index: i,
        price: prices[i],
        demand: residualDemand[i],
      });
    }
  }

  hours.sort((a, b) => b.price - a.price);

  let remaining = pkg.maxEnergyMWh;
  let grossSaving = 0;
  const picks: Array<{ index: number; amount: number }> = [];

  for (const hour of hours) {
    if (remaining <= 0) break;

    const take = Math.min(remaining, hour.demand);
    if (take <= 0) continue;

    picks.push({ index: hour.index, amount: take });
    grossSaving += take * hour.price * discount;
    remaining -= take;
  }

  const allocatedEnergy = pkg.maxEnergyMWh - remaining;
  const saving = grossSaving - pkg.fee;

  return { saving, allocatedEnergy, picks };
}

export function solve(
  prices: Float64Array,
  demands: Float64Array,
  packageTypes: PackageType[]
): Output {
  const n = prices.length;
  const residualDemand = Float64Array.from(demands);

  let baseCost = 0;
  let totalDemandMWh = 0;

  for (let i = 0; i < n; i++) {
    baseCost += prices[i] * demands[i];
    totalDemandMWh += demands[i];
  }

  const candidates = generateCandidates(prices, demands, packageTypes, 150);

  const purchased: PurchasedPackage[] = [];
  let totalFeesPaid = 0;
  let energyCoveredByPackagesMWh = 0;
  let totalSavings = 0;

  for (const candidate of candidates) {
    const result = evaluateCandidate(candidate, prices, residualDemand);

    if (result.saving <= 0 || result.allocatedEnergy <= 0) {
      continue;
    }

    for (const pick of result.picks) {
      residualDemand[pick.index] -= pick.amount;
      if (residualDemand[pick.index] < 1e-9) {
        residualDemand[pick.index] = 0;
      }
    }

    purchased.push({
      startIndex: candidate.startIndex,
      durationHours: candidate.pkg.durationHours,
      maxEnergyMWh: candidate.pkg.maxEnergyMWh,
      fee: candidate.pkg.fee,
      discountPercent: candidate.pkg.discountPercent,
      allocatedEnergyMWh: result.allocatedEnergy,
      realizedSaving: result.saving,
    });

    totalFeesPaid += candidate.pkg.fee;
    energyCoveredByPackagesMWh += result.allocatedEnergy;
    totalSavings += result.saving;
  }

  let spotEnergyMWh = 0;
  for (let i = 0; i < n; i++) {
    spotEnergyMWh += residualDemand[i];
  }

  const totalCost = baseCost - totalSavings;

  return {
    totalCost: Number(totalCost.toFixed(2)),
    packagesPurchased: purchased.map((p) => ({
      startIndex: p.startIndex,
      durationHours: p.durationHours,
      maxEnergyMWh: p.maxEnergyMWh,
      fee: p.fee,
      discountPercent: p.discountPercent,
    })),
    statistics: {
      totalDemandMWh: Number(totalDemandMWh.toFixed(2)),
      energyCoveredByPackagesMWh: Number(energyCoveredByPackagesMWh.toFixed(2)),
      spotEnergyMWh: Number(spotEnergyMWh.toFixed(2)),
      totalFeesPaid: Number(totalFeesPaid.toFixed(2)),
      totalSavings: Number(totalSavings.toFixed(2)),
    },
  };
}