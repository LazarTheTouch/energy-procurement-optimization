import * as fs from "node:fs";
import * as readline from "node:readline";

export async function loadCsvNumeric(
  filePath: string,
  valueColumn: string
): Promise<{ timestamps: string[]; values: Float64Array }> {
  const timestamps: string[] = [];
  const values: number[] = [];

  const rl = readline.createInterface({
    input: fs.createReadStream(filePath),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  let tsIdx = -1;
  let valIdx = -1;

  for await (const line of rl) {
    if (!line.trim()) continue;

    const parts = line.split(",");

    if (isHeader) {
      isHeader = false;
      tsIdx = parts.indexOf("timestamp");
      valIdx = parts.indexOf(valueColumn);

      if (tsIdx === -1 || valIdx === -1) {
        throw new Error(
          `Invalid CSV header in ${filePath}. Missing timestamp or ${valueColumn}`
        );
      }
      continue;
    }

    timestamps.push(parts[tsIdx]);
    values.push(Number(parts[valIdx]));
  }

  return {
    timestamps,
    values: Float64Array.from(values),
  };
}