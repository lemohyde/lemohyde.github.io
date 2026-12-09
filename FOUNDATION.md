# Lemogotchi foundation — phase 1 (development candidate)

No gameplay features or save schema changes. Display build aligned to existing RC10 cache. The original archive is the rollback baseline. Do not deploy until browser CI passes.

## Checks
From repository root: `python3 scripts/check_site.py`, `node scripts/check_game.cjs`, and `python3 scripts/test_game.py` (requires Playwright and Chromium). The browser suite could not run locally because Chromium blocked localhost navigation. Static and isolated state checks passed. Browser CI is configured but not verified here.

## Next phases
1. Expand browser tests for care, purchases, sleep, evolution, save recovery, developer isolation, offline updates and all seven stages. Capture real older-save fixtures without personal data.
2. Audit all completion rows, item unlocks, generation progression and economy through normal play; do not infer reachability from injected state.
3. Extract CSS and game data first, then save and care logic one boundary at a time. Preserve script order, CSP, cache behaviour and save keys. Avoid splitting files without reducing shared mutable state. Test before and after each extraction.
4. Consolidate layered render/action wrappers only with behavioural coverage. Keep UI, pixel art, prices and progression unchanged unless a separately approved fix requires a change.
5. Require passing CI, mobile Safari/Android checks, old-save recovery and rollback rehearsal before public release. Keep the previous release available.
