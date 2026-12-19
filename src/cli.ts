import fs from "node:fs";
import path from "node:path";
import { repairJson } from "./repair.js";

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log(`jsonmend v0.1.0 — Repair malformed or truncated LLM JSON outputs

Usage:
  jsonmend <file> [--report] [--json]
  cat broken.txt | jsonmend --stdin [--report] [--json]
  jsonmend --demo [--json]`);
    return;
  }

  let raw: string;
  if (args.includes("--demo")) {
    raw = "Sure! Here is the JSON:\n```json\n{\n  // user profile\n  user: 'alice',\n  active: True,\n  tags: ['ai', 'cli',],\n```\n";
  } else if (args.includes("--stdin")) {
    raw = fs.readFileSync(0, "utf8");
  } else {
    const fileArg = args.find((a) => !a.startsWith("-"));
    if (!fileArg) {
      console.error("Error: provide <file>, --stdin, or --demo");
      process.exitCode = 2;
      return;
    }
    raw = fs.readFileSync(path.resolve(fileArg), "utf8");
  }

  const res = repairJson(raw);
  if (args.includes("--json")) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(res.repaired);
    if (args.includes("--report") || args.includes("--demo")) {
      console.error(`\njsonmend: ${res.valid ? "VALID" : "FAILED"} | ${res.repairs.length} repair(s): ${res.repairs.join("; ")}`);
    }
  }
  if (!res.valid) process.exitCode = 1;
}

main();
