import { describe, expect, it } from "vitest";
import { repairJsonl } from "../src/index.js";

describe("jsonmend v0.2.0 — JSONL batch repair", () => {
  it("repairs malformed JSONL records line-by-line", () => {
    const raw = `{"ok":true}\n{name: 'alice', active: True,}\n{id: 1, label: 'x'\n`;
    const res = repairJsonl(raw);
    expect(res.total).toBe(3);
    expect(res.repairedCount).toBe(2);
    expect(res.failedCount).toBe(0);
    expect(JSON.parse(res.lines[1])).toEqual({ name: "alice", active: true });
    expect(JSON.parse(res.lines[2])).toEqual({ id: 1, label: "x" });
  });
});
