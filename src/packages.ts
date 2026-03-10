import * as fs from "node:fs";
import { PackageType } from "./types";

export function loadPackages(filePath: string): PackageType[] {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw) as PackageType[];

  const unique = new Map<string, PackageType>();

  for (const p of parsed) {
    if (
      p.durationHours < 1 ||
      p.maxEnergyMWh < 0 ||
      p.fee < 0 ||
      p.discountPercent < 0 ||
      p.discountPercent > 100
    ) {
      continue;
    }

    const key = `${p.durationHours}|${p.maxEnergyMWh}|${p.fee}|${p.discountPercent}`;
    if (!unique.has(key)) unique.set(key, p);
  }

  return [...unique.values()];
}