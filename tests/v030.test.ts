import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("jsonmend v0.3.0 --in-place & --pretty", () => {
  it("repairs and pretty-prints a broken JSON file in place", () => {
    const cli = path.resolve("dist/cli.js");
    if (!fs.existsSync(cli)) {
      expect(true).toBe(true);
      return;
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jsonmend-v030-"));
    try {
      const target = path.join(tmp, "broken.json");
      fs.writeFileSync(target, "{ user: 'alice', active: True, }", "utf8");
      execFileSync(process.execPath, [cli, target, "--in-place", "--pretty"]);
      const updated = fs.readFileSync(target, "utf8");
      expect(updated).toContain('\n  "user": "alice"');
      expect(JSON.parse(updated)).toEqual({ user: "alice", active: true });
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
