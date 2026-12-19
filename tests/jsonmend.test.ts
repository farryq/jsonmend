import { describe, expect, it } from "vitest";
import { repairJson } from "../src/index.js";

describe("jsonmend v0.1.0", () => {
  it("repairs fenced, commented, single-quoted, unquoted-key, Python-literal & truncated LLM JSON", () => {
    const broken = `Here is the payload:\n\`\`\`json\n{\n  // comment\n  name: 'Alice',\n  ok: True,\n  meta: None,\n  items: ['a', 'b',],\n`;
    const res = repairJson(broken);
    expect(res.valid).toBe(true);
    expect(res.value).toEqual({
      name: "Alice",
      ok: true,
      meta: null,
      items: ["a", "b"],
    });
    expect(res.repairs.length).toBeGreaterThanOrEqual(4);
  });
});
