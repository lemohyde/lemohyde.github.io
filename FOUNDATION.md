# Lemogotchi foundation — RC21 architecture checkpoint

## Architecture and ownership
- `lemogotchi.html`: state defaults, validation and migration, catalogues, careRules, activityRewards, progression rules, activity orchestration, UI and pixel art. The inline scripts still share state; their order matters.
- `lemogotchi-rc11.css`: existing appearance and animation rules.
- `lemogotchi-save.js`: decoding, storage adapter, rolling backups, recovery, checkpoints and save writes. Depends on main-game validation, upgrade, state and UI functions. Keep the player key `lemogotchi-v01` and existing developer key and backup suffixes unchanged.
- `lemogotchi-shop.js`: stock gates, purchase/adoption commits, food consumption, equipment toggles and furniture transformations. Callers retain confirmation, cooldowns, rendering and persistence.
- `lemogotchi-sw.js`: offline asset list and release cache. Update cache version with display build; retain existing stylesheet filename unless the stylesheet itself is changed.
- `scripts/check_game.cjs`: isolated state, catalogue, progression, storage and transaction regression tests. `scripts/test_game.py`: browser smoke tests. `scripts/check_site.py`: website integrity. GitHub quality-check workflow runs these checks.

## Consolidation review
RC20 still has layered render wrappers (including chapterRender, cityRender, homeRender, lifecycleRender, rewardRender, sleepRender, transitionRender, render8 and render101), action wrappers (baseAct and awakeAct), shop render wrappers and a tick wrapper. These are order-sensitive; do not delete or combine them merely because they look repetitive. Three local functions named loop belong to separate activity scopes, not evidence of duplicate global logic. Save and shop modules are classic scripts, not isolated ES modules. Further extraction is optional and should be driven by demonstrated maintenance benefit and behavioural coverage. No runtime consolidation is approved by this checkpoint; only release metadata and this documentation change.

## Permanent update procedure
1. Start from the last passing commit on foundation-testing; retain a rollback tag or commit and a real exported save.
2. Define the exact change and affected systems. Keep architecture, bug fixes and balancing separate. Preserve existing visuals, content, identifiers, save schema and rules unless an explicit fix is approved.
3. Add a regression test for the affected behaviour before changing it. Never weaken a test merely to obtain a green tick. Update inline CSP hashes if inline scripts change; keep external script order and offline asset list consistent.
4. Run from repository root: `python3 scripts/check_site.py`, `node scripts/check_game.cjs`, `python3 scripts/test_game.py` (Playwright and Chromium required). Upload only changed files in a uniquely named ZIP, preserving paths. Wait for the latest complete commit's CI results.
5. Before merging to main, verify real historical saves across stages and generations, backups, concurrent windows, mobile Safari/Android, installed/offline updates and rollback. Test on a separate origin/profile with copied saves; never clear real player storage. Verify normal-play reachability of all completion categories, not just synthetic 100% state. Record results and unresolved issues.

## Remaining risks / release gates
Phase 4 must verify historical save compatibility and actual browser upgrade/recovery behaviour. Full normal-play completion, offline update and rollback, visual/device equivalence and balancing remain outstanding. Passing smoke tests alone does not certify the release. Keep the public branch unchanged until release gates pass. No new gameplay features are planned.

## RC22 — save protection verification
- Keep the existing storage key and version-1 schema. Primary save takes precedence; rolling backups and then checkpoint are fallback sources. A damaged primary must be preserved before recovery; storage errors stop writes.
- Legacy shoe and hat IDs now migrate equipped selections as well as ownership. Existing catalog caps and sanitisation remain unchanged.
- Service worker updates wait for existing controlled windows to close rather than forcing activation. This does not make a multi-file GitHub upload atomic; upload all files before testing.
- Automated fixtures cover all seven stages, representative assets, career counters, generation history, migration, missing/damaged primary and failed writes. Fixtures are synthetic, not actual historical player exports.
- Release gate: run GitHub checks; test actual historical exports on a separate origin/profile; test installed iOS and Android, offline reopening, update with multiple windows, and rollback using an exported backup. Do not clear production browser storage. No guarantee against browser eviction, device loss or simultaneous cross-tab races. Existing save caps and unknown item handling require historical fixture review. Normal-play completion remains a separate gate.
