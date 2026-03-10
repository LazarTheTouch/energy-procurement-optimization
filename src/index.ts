import * as path from "node:path";
import { loadCsvNumeric } from "./csv";
import { loadPackages } from "./packages";
import { solve } from "./solver";
import { validateInputs } from "./utils";

async function main() {
  const pricesPath = process.argv[2] ?? path.join(process.cwd(), "data/prices.csv");
  const demandPath = process.argv[3] ?? path.join(process.cwd(), "data/demand.csv");
  const packagesPath = process.argv[4] ?? path.join(process.cwd(), "data/packages.json");

  const [{ timestamps: priceTs, values: prices }, { timestamps: demandTs, values: demands }] =
    await Promise.all([
      loadCsvNumeric(pricesPath, "price"),
      loadCsvNumeric(demandPath, "demandMWh"),
    ]);

  const packages = loadPackages(packagesPath);

  validateInputs(priceTs, demandTs, prices, demands);

  const result = solve(prices, demands, packages);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});