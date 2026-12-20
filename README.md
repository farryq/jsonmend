# jsonmend

[![npm version](https://img.shields.io/npm/v/@farryq/jsonmend.svg)](https://www.npmjs.com/package/@farryq/jsonmend)
[![CI](https://github.com/farryq/jsonmend/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/jsonmend/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency **LLM JSON repair CLI & library** — strips Markdown code fences, conversational prose, JS comments, trailing commas, single quotes, unquoted keys, Python `True`/`False`/`None`, and closes truncated brackets/strings.

## Quick Start

```bash
# Repair malformed LLM output from a file or stdin
cat llm-output.txt | npx @farryq/jsonmend --stdin --report

# Run built-in demo
npx @farryq/jsonmend --demo
```

## GitHub Actions

```yaml
- uses: farryq/jsonmend@v0.4.0
  with:
    file: output.json
    check-only: "true"
```

## License

MIT © farryq
