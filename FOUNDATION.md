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

## RC23 balance audit (Phase 5, first candidate)

- Retain existing age thresholds (5 minutes, 1, 3, 6, 9 and 14 days), evolution targets, starter rewards, baby prices, care rates, activity rewards, item prices and save schema pending playtest evidence.
- Earlier chapter games are available during Boxer stage as well as Adult; mystery deliveries remain gated until Rebel. This avoids temporarily losing access to comedy, music and the delivery secret while boxing.
- Baby sleep starts now count toward care milestones, like other care actions. Waking does not count.
- Bonding gives 10 friendship instead of 5 for the same 5 energy and existing cooldown. Eight companions require 80 successful bonds from zero instead of 160; existing friendship is unchanged.
- Catalog purchase cost: baby upgrades 285 LC, sneakers 4,000, hats 2,100, furniture 11,300, handhelds 7,700, pets 10,150, city 5,000: total 40,535 LC before consumables. No price reductions in this candidate.
- Completion route review: school humour/jokes, studio creativity, gym/boxing strength, arena wins and streak, three mystery deliveries, adult exploration and followers unlock secret gear, city activities, fishing/creek/interviews, all location visits, all purchases and all friendships. Retirement requires 100% and starts a fresh generation with hall history. This is a source-level route review, not a completed playthrough.
- Outstanding: real-time economy and fight difficulty playtests, full normal-play completion and retirement, historical saves, offline/rollback and mobile verification. Browser smoke test attempted locally but navigation blocked by environment; run CI before approval. No claim that Phase 5 is fully verified.

## RC24 conservative polish (Phase 6)
Added accessible names to evolution and completion progress, music volume and test stage controls; added visible keyboard focus for summaries and form controls. No gameplay, save, shop, artwork or layout restructuring. Real-device visual review remains a release gate.

## RC25 — final verification package (runtime remains RC24)
Baseline reconstructed from the uploaded RC22 branch plus RC23 and RC24 packages; latest remote commit not independently checked. No runtime files changed, including cache version, to avoid an unnecessary update for players. Added static offline asset inventory assertions. Local site and Node checks passed; browser launch with system Chromium succeeded but navigation was blocked by environment policy. CI must run the unchanged browser smoke tests.

### Release sign-off (all pending unless explicitly recorded)
- [ ] Latest complete foundation-testing commit passes all CI jobs.
- [ ] Retain current production commit and export representative historical saves; use copies on a separate origin/profile. Compare stage, coins, stats, equipment, inventory, achievements, careers and generation history before/after upgrade and reopening.
- [ ] On iPhone Safari and installed home-screen game, and Android Chrome and installed game: test care, shop, activities, navigation, reload and persistence; record device/OS and results.
- [ ] On each installed device, load online, close, disable network, reopen, perform care and save, close/reopen and verify state; reconnect and verify state again.
- [ ] On a disposable test origin, upgrade from prior build with a saved game and two open windows; close old windows, reopen, check version and assets, then verify save. Test rollback to retained build using copied data; compare progress. Never clear production storage.
- [ ] Complete a legitimate playthrough through all seven stages, all completion categories and retirement; record route and any unreachable requirements. Synthetic 100% is not proof of reachability. Record economy and difficulty issues rather than change values without evidence.
- [ ] Resolve any reproducible release-blocking defects and rerun relevant checks before merging. No public release approval until all gates pass.
