---
type: dev-plan
title: "Settings UX: Build Plan"
feature: settings-ux
---
# Settings UX: Build Plan

This document is the build plan for reworking the Settings page (`src/routes/settings/+page.svelte`) to match the Models page ([local-models-ux](../local-models-ux/02_dev.md)), the Manage dashboard ([workspace-ux](../workspace-ux/02_dev.md)) and the onboarding. The work is frontend-only: no Tauri command, Rust code, settings field, host path, host port or environment variable is added. Status: in progress.

## Problems With the Current Page

- The page speaks the backend's language: "Inference engine", "GPU layers (blank = auto)", "Context size", "Podman machine", "WSL import error", "95th percentile", "Mean CPU".
- The layout is a bare form (`Field.Set` legends) rather than the titled cards of the Models page and the dashboard.
- Theme is a sun/moon toggle with no current state shown. Language cycles through a two-letter code (`EN`), so a user cannot see which languages exist or pick one directly.
- One global Save button sits between two collapsed disclosures. Theme and language apply instantly but the engine does not, so the page has two save models and the Save button's scope is unclear.
- "Reset Podman machine" runs `podman machine rm -f` (`reset_stuck_machine()` in `src-tauri/src/machine/mod.rs`), which deletes every sandbox inside the machine. Its copy only mentions a WSL import error and does not warn about that loss.
- The resource-usage card is an eight-column table with English-only `TODO(i18n)` literals.

## The Concrete Model

The page becomes a column of titled cards in the Models page rhythm: `Text as="h1"` title "Settings", one intro sentence in muted text, then a `stagger flex flex-col gap-6` stack. Every visible sentence follows the Models copy rule (header of `src/lib/models/copy.ts`): technical names stay out of visible text and appear only inside a "For those who know" `AdvancedSection` (the label `src/lib/welcome/SetupProgress.svelte` already uses). Each card is a `Card.Root` with a `Card.Title`, a one-sentence `Card.Description`, and its controls. Plain-language explanations use the shared `src/lib/components/Explainer.svelte`.

Every setting saves the moment it changes; the page has no Save button. After a write to `settings.json` succeeds, an inline "Saved" note (`data-saved`) appears beside the control that changed and fades after about two seconds. A failed write shows `parseError(e).message` under that card.

### Cards, top to bottom

| Card | Title (draft) | Contents |
|---|---|---|
| Look and language | "How it looks" | **Theme**: a three-way segmented choice, "Light", "Dark", "Match my computer", driven by `setMode()` and `userPrefersMode` from `mode-watcher`, with the current choice highlighted. **Language**: one button per entry of `locales` from `$lib/paraglide/runtime.js`, labelled with the language's own name (English, Deutsch, Русский), the current one highlighted; clicking calls `setLocale()`. |
| Engine | "How Models run on this computer" | Description: "Models need an engine to run. The built-in one works on almost every computer." Two choice cards (the dashboard launcher card style in `src/lib/workspace/DashboardOverview.svelte`: icon tile, title, one-line description, `border-primary` when selected) for "Built in" and "Microsoft Foundry Local", each with an `Explainer`. Foundry install state shows inside the Foundry card: "Installed", an "Install" button with its progress, or "Not available on this computer". Below the cards, a "For those who know" disclosure (`data-advanced-section="tuning"`) holds the engine names, GPU layers, context size, and `RuntimeSteps.svelte` titled with `PAGE.wakeSteps`. |
| Resource usage | "How hard your sandboxes worked" | Description: "Memory and processor use over the last 7 days. Nothing leaves this computer unless you copy the report and send it." One plain line per sandbox, e.g. "hello-world: used up to 1.2 GB of its 4 GB; very busy for 12 minutes." The shared-machine row reads "All sandboxes together". The current table and the "Copy report" button move into a "For those who know" disclosure. Copy report keeps its plain-text table format. |
| Troubleshooting | "Something not working?" | Always visible, not a disclosure. Two items, each a title, a plain sentence, and an outline button. **Repair sandboxes**: "Sandboxes won't start, or setting up failed?" Body: "This removes the sandbox engine so it can be set up again from scratch. Every sandbox on this computer is deleted, including anything saved in it outside its project folder. The files in your project folders are kept." Workspaces are host folders bind-mounted into the containers (`workspace_root()` in `src-tauri/crates/domain/src/lib.rs`), so they survive; a sandbox deployed to a remote host keeps its remote container, hence "on this computer". The machine is not set up again by itself, so the done note points the user to Home. The button asks for confirmation first, using the existing `dialog` component, not `confirm()`. **See the welcome tour again**: "Shows the first-run screens again, as on a fresh install. Downloaded Models stay." It keeps the delete-hello-world `Switch`, reworded "Also delete the {name} sandbox, so the tour creates a fresh one". The raw technical description (Podman machine, WSL registration) sits in one "For those who know" disclosure at the bottom of this card. |

### Saving

- Theme and language already apply instantly through `mode-watcher` and Paraglide and are not stored in `settings.json`. They keep that behaviour and show no "Saved" note.
- The engine choice writes immediately on click. GPU layers and context size write on `change` (blur or Enter), not on every keystroke. An empty field writes `null`. A negative, fractional, too large or unparseable value is not written; the card shows a plain "Enter a whole number" error instead, since the Rust fields are `Option<u32>`.
- Every write goes to the backend as field-level changes through `update_settings`, which applies them to a fresh read of the file under a lock, so a write never reverts a field another part of the app changed (for example `chatLearningMode`). See [settings-atomic-writes](../settings-atomic-writes/02_dev.md).
- The page-local save logic moves into `src/lib/settings/settings.svelte.ts` as `createSettingsSaver()`, so the engine card and the tuning fields share one save path and one "Saved" note. Ordering of overlapping writes is the backend's job ([settings-atomic-writes](../settings-atomic-writes/02_dev.md)).

## Resolved Decisions

| Question | Resolution |
|---|---|
| Keep a Save button? | No. Every control saves on change. One save model across the page, as on the Models page, where actions take effect immediately. |
| Theme control | Three-way segmented choice with "Match my computer", replacing the blind toggle. mode-watcher already supports `system`. |
| Language control | Native-name buttons, replacing the cycling code. With three locales, a button row beats a dropdown. A fourth locale still fits; past about five, switch to `dropdown-menu`. |
| Engine picker home | Stays in Settings, per local-models-ux OQ-engine-home. The numeric tuning and wake steps move under "For those who know". The engine choice stays visible because a Copilot+ PC owner may want Foundry. |
| Troubleshooting visibility | A visible card titled with the user's question, not a collapsed "Troubleshooting" disclosure: a stuck user should not have to know the word. Technical detail goes in its own disclosure. |
| Machine reset confirmation | Required, because the action deletes every sandbox. The dialog repeats the plain consequence and has a destructive confirm button. |
| Resource table | Kept, inside "For those who know", for support conversations. The visible summary is per sandbox in plain words. "Very busy" means `minutesHigh` (minutes at or above 90 % of the memory limit). |
| Copy location during build | English drafts live in `src/lib/settings/copy.ts` with a `TODO(i18n)` header, mirroring the Models page's Phase A. They move to Paraglide only after the user approves the running page (Phase D), per the `feature-implement` skill. Existing `settings_*` keys whose meaning is unchanged keep being used directly. |
| e2e hooks | Every existing `data-*` hook survives: `data-active-engine`, `data-engine`, `data-saved`, `data-advanced-section="tuning"`, `data-reset-podman-machine`, `data-reset-podman-machine-done`, `data-restart-onboarding-delete-sandbox`, `data-settings-restart-onboarding`, `data-resource-usage`, `data-resource-usage-empty`, `data-copy-report`, `data-usage-row`. `data-save` is removed along with the button. New hooks: `data-theme-choice={mode}`, `data-locale-choice={locale}`, `data-reset-podman-machine-confirm` on the dialog's confirm button. |
| Parallel-worktree constraints | None apply: no new path, port, host-global resource or harness variable. |

## Implemented: Phase A: Copy Module and Save Helper

- `src/lib/settings/copy.ts` (new, deleted in Phase D): every new visible string from the tables above, as functions or getters so locale changes re-render. `TODO(i18n)` header in the style of `src/lib/agent-chat/anatomy-copy.ts`. Language display names are a `Record<Locale, string>` of endonyms. They are not translated.
- `src/lib/settings/settings.svelte.ts` (new): `updateSettings(patch: Partial<AppSettings>)`, which re-reads, merges and writes. The `loaded` comment from the current page moves here.
- Verification: `pnpm check`.

## Implemented: Phase B: Page Rework

- `src/routes/settings/+page.svelte`: rebuild as the card column above. Extract each card into `src/lib/settings/`: `AppearanceCard.svelte`, `EngineCard.svelte`, `TroubleshootingCard.svelte`. Keep the page under about 80 lines.
- `src/lib/settings/ResourceUsageCard.svelte`: add the plain per-sandbox summary, move the table and Copy report into "For those who know", and route its literals through `copy.ts`. `POOL_NAME` becomes "All sandboxes together" in visible text. The copied report keeps "Podman machine", because support reads it.
- Reset confirmation: `dialog` component, with the destructive `Button` variant for confirm.
- Read `docs/architecture/workspace-ui.md` and the Motion section of `src/AGENTS.md`: `stagger` on the column, no nested movement inside cards.
- Verification: `pnpm check`.

## Implemented: Phase C: e2e Page Object and Light Specs

- `e2e/test/pageobjects/settings.page.ts`: `save()` no longer clicks a button. It waits for `[data-saved]` after the preceding change. `selectEngine()` no longer needs to expand the tuning disclosure, but `stepTitles()` still does. `resetPodmanMachine()` clicks the reset button, then `[data-reset-podman-machine-confirm]`. `restartOnboarding()` no longer expands a troubleshooting disclosure. Update the page object's comments to match.
- `e2e/test/specs/light/local-llm-ui.spec.ts` and `e2e/test/specs/light/settings-debugging-ui.spec.ts`: adjust only where the page object's contract changed.
- Add one light assertion: choosing a theme sets `data-theme-choice` as selected, and choosing a locale marks that language's button as selected after the reload. Restore the original theme and locale afterwards.
- Verification: `cargo xtask e2e light` for the settings, local-llm and sidebar-navigation specs, then the whole light tier.

## Implemented: Phase D: Paraglide

- `messages/en.json`, `messages/de.json`, `messages/ru.json`: the settings copy is `settings_*` keys, identical key set in all three files (72 keys each). 18 superseded `settings_*` keys were removed. Eight existing keys kept their wording (`settings_title`, `settings_theme_label`, `settings_language_label`, the GPU-layer and context-size labels and placeholders, and `settings_debugging_restart_onboarding_force_confirm`). `settings_advanced` and `settings_save` stay because `AdvancedSection` and the credentials page use them. German uses "du", as the Models page does; Russian uses formal "вы".
- `copy.ts` is deleted. Components call `m.settings_*()` at render time, so locale changes re-render. Visible English wording is unchanged from the pre-Paraglide page.
- Language endonyms (English, Deutsch, Русский) are a plain map in `AppearanceCard.svelte`, not translated. "Microsoft Foundry Local" stays a literal in `EngineCard.svelte` as a product name.
- `settings_usage_busy` is a plural match (`countPlural`); Russian uses the one/few/many/other forms.
- Verification: `pnpm check` 0 errors, 0 warnings. `cargo xtask e2e light` 27 of 27 spec files passed. `cargo xtask docs` 0 errors.

## Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| Saving the engine wipes `onboardingCompleted` or `chatLearningMode` | A write replaced the whole file | Send only the changed field through `update_settings` ([settings-atomic-writes](../settings-atomic-writes/02_dev.md)) |
| GPU-layer field saves half-typed values | Writing on `input` instead of `change` | Bind the write to `onchange` |
| An engine click right after editing a tuning field loses the tuning value | Clicking blurs the field, so two writes overlap | The backend applies each change under one lock ([settings-atomic-writes](../settings-atomic-writes/02_dev.md)); keep every Settings write going through `update_settings` |
| A tuning field's handler throws `trim is not a function` | Svelte's `bind:value` on a number input yields a number or null, never a string | Hold the field as `number \| null` and check `validity.badInput` for unparseable text |
| An e2e spec asserts `document.documentElement.lang` after a language switch and finds a stale value | `%lang%` in `src/app.html` is filled only by the server hook, which the static build never runs | Assert the selected `data-locale-choice` button instead |
| Language buttons render in the wrong language after a switch | Paraglide's `setLocale()` reloads the page by default | Expected. Do not add state that must survive the switch. |
| An e2e spec cannot find the engine buttons | They used to sit inside the tuning disclosure | The engine cards are visible now. Only `stepTitles()` and the tuning fields need the disclosure expanded. |
| `pnpm check` reports `Property 'settings_…' does not exist` after a messages edit | `svelte-kit sync` does not regenerate `src/lib/paraglide/` (gitignored), so the compiled message module is stale | Run `pnpm exec paraglide-js compile --project ./project.inlang --outdir ./src/lib/paraglide --strategy localStorage cookie baseLocale`, then `pnpm check` |
