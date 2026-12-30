/**
 * Diffs two saved eval reports without calling the provider.
 *
 *   pnpm eval:translate:compare <baseline.json> <candidate.json>
 *
 * With one argument, compares it against baseline.json.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compareReports, printComparison, type RunReport } from "./report.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const paths = process.argv.slice(2);

if (!paths.length || paths.length > 2) {
  console.error(
    "usage: pnpm eval:translate:compare [baseline.json] <candidate.json>"
  );
  process.exit(1);
}

const [baselinePath, candidatePath] =
  paths.length === 2 ? paths : [join(HERE, "baseline.json"), paths[0]];
const read = (path: string) =>
  JSON.parse(readFileSync(path, "utf8")) as RunReport;

printComparison(compareReports(read(baselinePath), read(candidatePath)));
