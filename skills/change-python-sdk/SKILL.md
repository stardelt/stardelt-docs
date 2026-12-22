---
name: change-python-sdk
description: Change the Python package, its generated operation list and CLI reference, or a release it pins.
when_to_use: Changing python/ in stardelt/stardelt, its contract mirror, CLI reference, in-panel skill, or a pinned Python release.
---

# Change the Python SDK

## Checklist

- **A Nova route change is a Python change.** Regenerate the contract types and the operation list, in
  this order:
  1. `nova/openapi/nova.json` with Nova's own generator:
     `UPDATE_OPENAPI=1 cargo test -p stardelt-nova-backend openapi`.
  2. `python3 python/scripts/sync_contract.py` — rewrites `python/stardelt/operations.json`.
  3. `python3 python/scripts/cli_reference.py` — rewrites `python/stardelt/cli.json`.

  Both generated files are committed.
- **The checks that see a stale file:**
  - `cd python && python -m pytest tests -q`;
  - `cd python && python -m pytest tests -q -k operations` — fails with
    "operations.json is stale — run `python3 python/scripts/sync_contract.py`" when
    `python/stardelt/operations.json` is stale;
  - `python3 python/scripts/cli_reference.py --check` — prints `cli.json is current`, or exits 1 when
    `python/stardelt/cli.json` is stale;
  - `cd python && python -m pytest tests -q -k mcp` — every MCP tool must exist in the contract.
- **The CLI is the parser, not a second source.** `python/stardelt/cli.py` is the only place a command
  exists; `python/stardelt/cli.json` is its generated description, so a help-text change is a
  regeneration, never a hand edit.
- **`python/stardelt/SKILL.md` is also the in-panel Agent's prompt.** Nova embeds it with
  `include_str!` and the Nova image carries it as a named build context, so editing the skill is a Nova
  image change: say so in the PR and let the rollup and rollout follow.
- **A release is a tag.** The notebook image pins a `python/v*` release; a change that matters to
  notebooks needs the tag (the maintainer does this) and a pin update, and the package's own
  `python/pyproject.toml` version moves with the tag.
- **The deprecated helpers stay removed.** `stardelt.sql`, `stardelt.spark` and `stardelt.write_df`
  were removed in 0.5; a new helper must not reintroduce them.
