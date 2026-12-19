export interface RepairResult {
  valid: boolean;
  repaired: string;
  value?: unknown;
  repairs: string[];
  error?: string;
}

function stripOutsideStrings(input: string, fn: (seg: string) => string): string {
  let out = "";
  let inStr: string | null = null;
  let escaped = false;
  let buf = "";

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inStr) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === inStr) {
        inStr = null;
      }
      continue;
    }
    if (ch === '"') {
      if (buf) {
        out += fn(buf);
        buf = "";
      }
      inStr = '"';
      out += ch;
    } else {
      buf += ch;
    }
  }
  if (buf) out += fn(buf);
  return out;
}

export function repairJson(input: string): RepairResult {
  const repairs: string[] = [];
  let s = input.trim();

  // Fast path: already valid JSON
  try {
    const value: unknown = JSON.parse(s);
    return { valid: true, repaired: JSON.stringify(value, null, 2), value, repairs };
  } catch {
    // continue repairing
  }

  // 1. Strip Markdown code fences
  const fenceMatch = s.match(/```(?:json|jsonc|javascript|js|ts)?\s*\r?\n([\s\S]*?)(?:\r?\n```|$)/i);
  if (fenceMatch) {
    s = fenceMatch[1].trim();
    repairs.push("Stripped Markdown code fence");
  }

  // 2. Trim leading/trailing conversational prose around outermost { ... } or [ ... ]
  const firstObj = s.indexOf("{");
  const firstArr = s.indexOf("[");
  const startIdx =
    firstObj >= 0 && firstArr >= 0 ? Math.min(firstObj, firstArr) : Math.max(firstObj, firstArr);
  if (startIdx > 0) {
    s = s.slice(startIdx).trim();
    repairs.push("Removed leading prose before JSON start");
  }

  // 3. Remove // line comments and /* block comments */ outside strings
  const beforeComments = s;
  s = stripOutsideStrings(s, (seg) =>
    seg.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1")
  );
  if (s !== beforeComments) repairs.push("Removed JS/JSONC comments");

  // 4. Replace smart quotes
  const beforeSmart = s;
  s = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  if (s !== beforeSmart) repairs.push("Normalized smart quotes");

  // 5. Replace single-quoted strings with double-quoted strings
  const beforeSingle = s;
  s = s.replace(/'((?:\\.|[^'\\])*)'/g, (_, inner: string) => `"${inner.replace(/(?<!\\)"/g, '\\"')}"`);
  if (s !== beforeSingle) repairs.push("Converted single quotes to double quotes");

  // 6. Replace Python literals outside strings
  const beforePy = s;
  s = stripOutsideStrings(s, (seg) =>
    seg.replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false").replace(/\bNone\b/g, "null")
  );
  if (s !== beforePy) repairs.push("Converted Python True/False/None literals");

  // 7. Quote unquoted object keys outside strings
  const beforeKeys = s;
  s = stripOutsideStrings(s, (seg) =>
    seg.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3')
  );
  if (s !== beforeKeys) repairs.push("Quoted unquoted object keys");

  // 8. Strip trailing commas before } or ]
  const beforeCommas = s;
  s = stripOutsideStrings(s, (seg) => seg.replace(/,(\s*[}\]])/g, "$1"));
  if (s !== beforeCommas) repairs.push("Removed trailing commas");

  // 9. Try parsing before bracket closing
  try {
    const value: unknown = JSON.parse(s);
    return { valid: true, repaired: JSON.stringify(value, null, 2), value, repairs };
  } catch {
    // try closing truncated brackets/strings
  }

  // 10. Balance unclosed string & brackets for truncated LLM outputs
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") stack.push("}");
    else if (ch === "[") stack.push("]");
    else if ((ch === "}" || ch === "]") && stack[stack.length - 1] === ch) stack.pop();
  }

  let closed = s;
  if (inStr) {
    closed += '"';
    repairs.push("Closed truncated string");
  }
  closed = closed.replace(/,\s*$/, "");
  if (stack.length > 0) {
    closed += stack.reverse().join("");
    repairs.push(`Appended missing closing delimiter(s): ${stack.join("")}`);
  }

  try {
    const value: unknown = JSON.parse(closed);
    return { valid: true, repaired: JSON.stringify(value, null, 2), value, repairs };
  } catch (err) {
    return {
      valid: false,
      repaired: closed,
      repairs,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function repairJsonl(input: string): { lines: string[]; total: number; repairedCount: number; failedCount: number } {
  const rawLines = input.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const outLines: string[] = [];
  let repairedCount = 0;
  let failedCount = 0;

  for (const line of rawLines) {
    const res = repairJson(line);
    if (res.valid) {
      if (res.repairs.length > 0) repairedCount++;
      outLines.push(JSON.stringify(res.value));
    } else {
      failedCount++;
      outLines.push(line);
    }
  }

  return { lines: outLines, total: rawLines.length, repairedCount, failedCount };
}
