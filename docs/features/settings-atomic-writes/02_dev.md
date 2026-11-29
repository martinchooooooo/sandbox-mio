---
type: dev-plan
title: "Settings Atomic Writes: Build Plan"
feature: settings-atomic-writes
---
# Settings Atomic Writes: Build Plan

This document is the build plan for replacing whole-file settings writes with backend-applied field changes. It follows the [settings-ux](../settings-ux/02_dev.md) review, which serialised the Settings page's own writes and left the other writers racing. Status: implemented.

## The Problem

`set_settings` (`src-tauri/src/commands/app.rs`) replaces `settings.json` with whatever object the caller sends. Every frontend writer therefore reads the file, changes one field and writes everything back. Five writers do this independently:

| Writer | Field | File |
|---|---|---|
| Settings page | engine, GPU layers, context size | `src/lib/settings/settings.svelte.ts` (has its own queue) |
| Onboarding complete / restart | `onboardingCompleted`, `firstOpenedAtMs` | `src/lib/settings/onboarding.svelte.ts` |
| First-run milestone clock | `firstOpenedAtMs`, written only when absent | `src/lib/onboarding/milestones.ts` |
| Chat learning mode | `chatLearningMode[sandbox]` | `src/lib/agent-chat/learning.svelte.ts` |

Two writers whose read-modify-write cycles overlap lose the first write. Examples: finishing onboarding while the milestone clock records its first launch, or toggling learning mode in two sandboxes' chats at once. The Settings page queue cannot help, because a frontend queue only orders writes that go through it. A second webview, or a future Rust-side writer, would bypass any frontend queue anyway.

There is a smaller second problem: `settings::save()` writes the file in place with `std::fs::write`. A crash mid-write leaves a truncated file. `load()` then fails to parse it, and every settings read errors until the user deletes it.

## The Concrete Model

The backend owns the read-modify-write. A new command, `update_settings(changes: Vec<SettingsChange>) -> AppSettings`, takes a process-wide lock, loads the file, applies the changes in order, saves atomically, releases the lock, and returns the resulting settings.

`SettingsChange` is a tagged enum, one variant per field operation. It is not a partial `AppSettings`, because a partial struct cannot tell "set to null" apart from "leave alone" without double-`Option` fields, and it cannot change one key of `chatLearningMode`.

| Variant | Effect |
|---|---|
| `InferenceEngine(EngineKind)` | Sets the engine |
| `LlamaGpuLayers(Option<u32>)` | Sets or clears GPU layers |
| `LlamaCtxSize(Option<u32>)` | Sets or clears context size |
| `OnboardingCompleted(bool)` | Sets the flag |
| `FirstOpenedAtMs(Option<u64>)` | Sets or clears the clock (restart clears it) |
| `FirstOpenedAtMsIfUnset(u64)` | Sets the clock only when absent; the milestone writer reads the winner from the returned settings |
| `ChatLearningMode { sandbox: String, on: Option<bool> }` | Sets one sandbox's override; `None` removes the entry (lets a destroyed sandbox's entry be cleaned up later) |

Serde shape: `#[serde(tag = "kind", content = "value", rename_all = "camelCase")]`, so the frontend sends e.g. `{ kind: "llamaCtxSize", value: null }`.

The lock is a `std::sync::Mutex<()>` held in a `SettingsStore` registered with `app.manage()` in `src-tauri/src/bootstrap.rs`, where every other managed state is wired. Both write commands are `async` and run the locked work through `spawn_blocking`: a synchronous Tauri command runs on the main thread, which would serialise writers before they reach the lock (leaving it untested) and freeze the UI through the rename retries. File I/O is small, so a blocking mutex on a blocking-pool thread is fine. `settings::save()` becomes temp-file-plus-rename, the pattern `atomic_write()` in `src-tauri/src/ssh/mod.rs` already uses.

`set_settings` stays, for e2e fixtures that reset settings to a known object. It takes the same lock. Its frontend wrapper `setSettings` is deleted from `src/lib/api/app.ts`, so no app code can write the whole file again. e2e specs call the command directly through `invokeCmd`, which is unaffected.

## Resolved Decisions

| Question | Resolution |
|---|---|
| Fix in the frontend or the backend? | Backend. Only the process that writes the file can make read-modify-write atomic for every writer, current and future. |
| Partial struct or change list? | Change list (tagged enum). It expresses null versus untouched, single map keys and conditional sets without serde tricks. |
| Return value | The full `AppSettings` after the update, so callers such as the milestone clock and the learning-mode store can refresh their caches without a second read. |
| Keep `set_settings`? | Yes, as a locked, test-and-recovery path only, with no frontend wrapper. |
| Mock backend | None needed: settings are already real files relocated per worktree by `MIO_SETTINGS_DIR`/`MIO_APP_DATA_DIR`, so the light tier exercises the real command. |
| Settings page queue | Removed once the page uses `update_settings`; the backend lock subsumes it. The "Saved" note logic in `createSettingsSaver()` stays. |
| Parallel-worktree constraints | None: no new path, port or host-global resource. |

## Implemented: Phase A: Backend Command

- `src-tauri/src/settings/types.rs`: add `SettingsChange` with doc comments per variant, and `AppSettings::apply(&mut self, change: SettingsChange)`.
- `src-tauri/src/settings/mod.rs`:
  - Add `SettingsStore` holding the mutex.
  - Add `update(app, store, changes) -> Result<AppSettings, SettingsError>` and `replace(app, store, settings)` for `set_settings`.
  - Make `save()` write and fsync a sibling temp file, then rename it over `settings.json`, retrying the rename briefly and deleting the temp file on any failure. `save()` is private, so a write cannot skip the lock.
- `src-tauri/src/commands/app.rs`: add `update_settings`, and make `set_settings` take the lock. Both are `async` and hand the locked work to the blocking pool. Register `update_settings` in `tauri::generate_handler![]` in `src-tauri/src/commands/mod.rs` and `app.manage(SettingsStore::default())` in `src-tauri/src/bootstrap.rs`.
- Unit tests (pure logic, per root `AGENTS.md`): `apply()` for every variant. Cover `FirstOpenedAtMsIfUnset` both when the clock is already set and when it is absent, and cover `ChatLearningMode` removal.
- Verification: `cargo check`, `cargo test` in `src-tauri/`.

## Implemented: Phase B: Frontend Migration

- `src/lib/api/app.ts`:
  - Add the `SettingsChange` union type and an `updateSettings(changes)` wrapper returning `AppSettings`.
  - Delete `setSettings`.
  - Rewrite the doc comment on `AppSettings`, which currently tells callers to round-trip the whole object.
- `src/lib/settings/settings.svelte.ts`: the `updateSettings(patch)` helper and its queue are deleted. `createSettingsSaver().save(...changes)` calls the wrapper, and `EngineCard.svelte` passes one typed change per save.
- `src/lib/settings/onboarding.svelte.ts`: `completeOnboarding()` sends `onboardingCompleted(true)`. `restartOnboarding()` sends `onboardingCompleted(false)` plus `firstOpenedAtMs(null)` in one call.
- `src/lib/onboarding/milestones.ts`: send `firstOpenedAtMsIfUnset(now)` and use the returned `firstOpenedAtMs`. This removes its read-then-write.
- `src/lib/agent-chat/learning.svelte.ts`: send `chatLearningMode { sandbox, on }`. It keeps its optimistic `overrides` map instead of refreshing from the returned settings, because an earlier call's response would revert a later toggle still in flight.
- Delete the "round-trips the whole settings object" comments in these files; they describe a constraint that no longer exists.
- Verification: `pnpm check`; `grep` confirms no `setSettings` import remains under `src/`.

## Implemented: Phase C: Tests and Docs

- One light spec (`e2e/test/specs/light/settings-concurrency.spec.ts` or an added case in `run-identity.spec.ts`): fire `update_settings` calls for different fields concurrently through `invokeCmd` (for example `Promise.all` of an engine change, a learning-mode change and `onboardingCompleted`), then assert `get_settings` holds all of them. The spec first resets settings to a baseline every change moves away from, with the first-open clock cleared. Because the commands run on the blocking pool, the calls genuinely overlap, so the spec fails if the lock is removed.
- Re-run the specs that touch settings: `settings-debugging-ui`, `local-llm-ui`, `onboarding-story-ui`, `run-identity`, then the full light tier.
- `docs/features/settings-ux/02_dev.md`: replace the write-queue paragraph and its Common Gotchas row with a pointer to this plan.
- Update `src-tauri/AGENTS.md` or root `AGENTS.md` if either documents `set_settings` as the write path.
- Verification: `cargo xtask e2e light`, `cargo xtask docs`. Run 2026-11-28: the full light tier passed (27 of 27 specs), and with the lock in `update()` removed `settings-concurrency` fails its concurrent-update case, so the spec guards the lock.

## Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| Rename fails on Windows with "access denied" | Another handle (antivirus, an editor) has `settings.json` open without share-delete | Retry the rename a few times with a short delay; never fall back to an in-place write that could truncate |
| A new settings field has no way to be written | Fields are only writable through `SettingsChange` variants | Add a variant and an `apply()` arm in the same change as the field |
| `llama.rs` reads settings without the lock | Reads do not need it once saves are atomic renames | Keep reads lock-free; only read-modify-write takes the lock |
