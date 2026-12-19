import fs from "node:fs";
import path from "node:path";
import { repairJson, repairJsonl } from "./repair.js";

function argVal(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log(`jsonmend v0.2.0 — Repair malformed or truncated LLM JSON & JSONL outputs

Usage:
  jsonmend <file> [--jsonl] [--check] [--out <file>] [--report] [--json]
  cat broken.txt | jsonmend --stdin [--jsonl] [--report] [--json]
  jsonmend --demo [--json]`);
    return;
  }

  const outPath = argVal(args, "--out") ?? argVal(args, "--output");
  let raw: string;
  if (args.includes("--demo")) {
    raw = "Sure! Here is the JSON:\n```json\n{\n  // user profile\n  user: 'alice',\n  active: True,\n  tags: ['ai', 'cli',],\n```\n";
  } else if (args.includes("--stdin")) {
    raw = fs.readFileSync(0, "utf8");
  } else {
    const flagsWithValues = new Set(["--out", "--output"]);
    const fileArg = args.find((a, i) => !a.startsWith("-") && !flagsWithValues.has(args[i - 1] ?? ""));
    if (!fileArg) {
      console.error("Error: provide <file>, --stdin, or --demo");
      process.exitCode = 2;
      return;
    }
    raw = fs.readFileSync(path.resolve(fileArg), "utf8");
  }

  if (args.includes("--jsonl")) {
    const jl = repairJsonl(raw);
    const content = jl.lines.join("\n");
    if (outPath) {
      const dest = path.resolve(outPath);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content + "\n", "utf8");
      console.log(`Repaired ${jl.repairedCount}/${jl.total} JSONL line(s) (${jl.failedCount} failed) -> ${outPath}`);
    } else {
      console.log(content);
      if (args.includes("--report")) {
        console.error(`jsonmend jsonl: ${jl.total} line(s) | ${jl.repairedCount} repaired | ${jl.failedCount} failed`);
      }
    }
    if (jl.failedCount > 0) process.exitCode = 1;
    return;
  }

  const res = repairJson(raw);
  if (outPath) {
    const dest = path.resolve(outPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, res.repaired + "\n", "utf8");
    console.log(`Wrote repaired JSON (${res.repairs.length} repair(s)) to ${outPath}`);
  } else if (args.includes("--json")) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(res.repaired);
    if (args.includes("--report") || args.includes("--demo")) {
      console.error(`\njsonmend: ${res.valid ? "VALID" : "FAILED"} | ${res.repairs.length} repair(s): ${res.repairs.join("; ")}`);
    }
  }
  if (!res.valid || (args.includes("--check") && res.repairs.length > 0)) process.exitCode = 1;
}

main();
