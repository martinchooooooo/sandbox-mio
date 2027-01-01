# Repo Map

Sandbox-mio is a Tauri 2 desktop app (Windows-first) that manages per-project "sandboxes" (Podman containers) with a host-side workspace, a mise-managed runtime, embedded Herdr terminals, installable AI coding agents, remote deploys with Mutagen file sync, and local LLM inference.

| Area | Contents | Orientation doc |
|---|---|---|
| `src/` | SvelteKit + Svelte 5 frontend (static adapter, runs in the Tauri webview) | `src/AGENTS.md` |
| `src-tauri/src/`, `src-tauri/crates/` | Rust backend, a Cargo workspace: the Tauri app crate (commands, services, trait-injected subsystems) plus Tauri-free crates (`domain`, `process`, `provider`, `mockctl`, `net-policy`, `env`, `files`) whose dependency edges the compiler enforces | `src-tauri/AGENTS.md` |
| `e2e/` | WebdriverIO tests in three tiers (`light`/`standard`/`heavy`) | `e2e/AGENTS.md` |
| `xtask/` | Cargo package (three small dependencies, no unit tests): the repository build tool, run as `cargo xtask <subcommand>` (`dev`, `e2e`, `ci`, `package`, `docs`: app launch, bundled-binary staging, the CI sequence, the docs check) | `README.md` |
| `paseo-plugins/` | App-owned Paseo plugins (TypeScript) shipped in the binary and loaded by every sandbox's Paseo daemon | `paseo-plugins/AGENTS.md` |
| `docs/architecture/` | A brief, high-level picture of how the system works today, one document per subsystem; read before planning or changing a subsystem | `docs/architecture/overview.md` |
| `docs/features/<name>/` | Feature plans and their history: `feature.md` (status), core `01_ideas.md` → `02_dev.md` → `03_e2e.md`, optional `04_improvements.md` and `05_dev_review.md` | `docs/features/README.md` |
| `messages/` | Paraglide locale files, `messages/<area>/<locale>.json` (`en`, `de`, `ru`, `es`) | Translations section below |

Read the orientation doc for an area before editing files in that area. `AGENTS.md` files in subdirectories override the root file for their subtree.

# Documentation

`docs/` is an [Open Knowledge Format](https://okf.md/) bundle: every `.md` file except `index.md` and `log.md` starts with YAML frontmatter carrying a `type`, every `index.md` except the root one is generated from that frontmatter by `cargo xtask docs --fix` (never edit one by hand), and `docs/features/log.md` records feature status changes. `docs/features/README.md` defines the frontmatter keys and statuses. Write documents with the `write-docs` skill.

- **Current behaviour** lives in `docs/architecture/`, kept brief and high-level: concepts and invariants, not code symbols. Start with `docs/architecture/overview.md`. Each architecture document's `code` frontmatter lists where to read next in the code, and `sources` names the plans holding the detail and rationale. `docs/architecture/index.md` also lists in-flight plans per subsystem.
- **Plans** live in `docs/features/`. A feature's `feature.md` `status` (`idea`, `planned`, `in-progress`, `implemented`, `superseded`, `abandoned`) is authoritative over the phase headings inside its `02_dev.md`. Once `implemented`, a plan is history: read it for design rationale, not for current behaviour.
- **Implementation-level gotchas** live next to the code: as comments at the code site, or in the Common Gotchas table of the area's `AGENTS.md`.

# Feature Workflow

Features flow through the project skills, each writing one document under `docs/features/<feature>/`: `feature-ideas` (01_ideas.md, scoping) → `feature-dev` (02_dev.md, build plan) → `feature-implement` (code, phase by phase, keeps 02_dev.md status current, and updates `docs/architecture/` only when the feature changes the overall picture) → `feature-e2e` (03_e2e.md, regression plan). Each skill also keeps the feature's `feature.md` current, regenerates the indexes with `cargo xtask docs --fix`, and logs status changes in `docs/features/log.md`, per `docs/features/README.md`. When asked to build a feature, check for an existing `docs/features/<feature>/` directory first, read its `feature.md`, and resume from the most advanced document present. `02_dev.md` files record resolved design decisions — consult the feature's `02_dev.md` before changing behaviour that document specifies.

Those three documents are the core pipeline. A feature may also carry two optional follow-ons, written only when there is something to record: `04_improvements.md` holds work deferred out of scope and known seam limitations discovered during implementation, and `05_dev_review.md` holds post-implementation code review findings together with their resolutions. Neither is a prerequisite for any pipeline step, and neither replaces `02_dev.md` as the record of settled design.

# Verification Commands

How these layers and the e2e harness fit together: `docs/architecture/testing.md`. Run before declaring any change done:

- `pnpm check` (repo root) — svelte-check over the frontend. Required after any `src/` change.
- `pnpm --filter paseo-plugins typecheck` (repo root) — required after any `paseo-plugins/` change.
- `cargo check` (in `src-tauri/`) — required after any Rust change; the workspace's `default-members` make a bare `cargo check` or `cargo test` cover every crate. `cargo test` runs the unit tests, which cover pure logic only (argv rendering, policy validation, parsers, the pane registry). The mock control plane deliberately has none: its correctness is proven by light specs instead (`docs/features/scriptable-mock-backend/02_dev.md`, Resolved Decision 9).
- `cargo clippy --all-targets` (in `xtask/`) — after any change to the build tool; the package has no unit tests, so also run the subcommand you changed. `cargo xtask` is the tool's entry point (alias in `.cargo/config.toml`), run from the repository root; with no arguments it prints every subcommand, and an unknown or extra argument prints the usage and exits non-zero.
- `cargo xtask docs` (repo root) — required after any change under `docs/`. Checks frontmatter, feature statuses, generated indexes, the feature log, links, architecture-document size, and `docs/...` citations from code; the rules are code in `xtask/src/docs_check.rs`, the single source of truth for them. `cargo xtask docs --fix` regenerates the indexes first.
- `cargo xtask e2e light` (repo root) — seconds, no Podman needed (`MIO_MOCK_BACKEND=1`); the cheapest end-to-end signal.
- `cargo xtask e2e` (repo root) — the `standard` tier against a real Podman machine; minutes. See `e2e/AGENTS.md` for tier selection.
- `cargo xtask ci` (repo root) — runs the CI sequence locally: `ci checks` (docs check, frontend build and check, paseo-plugins typecheck, `cargo check`/`cargo test`), then `ci e2e-light`. The jobs in `.github/workflows/ci.yml` run the same commands, so a green `cargo xtask ci` predicts a green CI run. `ci e2e-standard` is separate: it provisions real Podman machines, like `cargo xtask e2e`. `ci diagnostics` bundles a failed e2e run's logs into `e2e-diagnostics/`.

## Tier cadence

Lean on `light` for day-to-day feedback and reserve `standard`/`heavy` for a periodic cadence,
not per change — `standard` proves real behaviour and remains the source of regression truth;
`light` just gets there faster while iterating:

- `cargo xtask e2e light` — every change that touches `src/` or a mocked `src-tauri/` subsystem.
- `cargo xtask e2e` (`standard`) — at merge, or daily if merges are infrequent.
- `cargo xtask e2e heavy` — weekly, or before a release.

`.github/workflows/ci.yml` runs on every push to `main`, or by hand on any branch; pull requests and tags do not run it.
`cargo xtask ci checks` (docs check, `pnpm check`, the paseo-plugins typecheck, `cargo check` and `cargo test`) runs on
Linux, whose runners start soonest. `cargo xtask ci windows` covers what Linux cannot: compiling the `cfg(windows)` code, and
its unit tests, which all live in `mio-process` (a Windows-only test in another crate must be added to that command).
`cargo xtask ci e2e-light` runs the whole `light` tier on Windows, Linux and macOS, and a failure on any of them fails the run.
`cargo xtask ci e2e-standard` runs the `standard` tier on Windows in `release.yml`, on a hosted runner that sets up its own
Podman machines; a run on `main` does not include it. `github-placeholder-swap.spec.ts` skips itself there, because no
`MIO_E2E_GITHUB_TOKEN` is set. `heavy` stays agent/developer habit, codified here and in `e2e/AGENTS.md`'s decision rules.
The jobs share the local actions in `.github/actions/` (`setup-build-env` for the toolchain, the cache and the
Linux apt packages, `e2e` for running a tier and the failure diagnostics), so a tool version or a CI step changes in one place.
`.github/workflows/release.yml` builds the frontend once on Linux when a `v*` tag is pushed, runs
`cargo xtask package --prebuilt-frontend` on Windows and macOS, and publishes both
installers to a GitHub Release (`README.md`, Releasing). Nothing is published unless the `standard` tier passes too; "Re-run
failed jobs" recovers from a runner freeze or a flaky failure and reuses the finished installers. The workflow does not run
the `light` tier, the static checks or the unit tests, so tag a commit whose `ci` run on `main` passed.

A feature is typically developed in its own git worktree, driven almost entirely by
`cargo xtask e2e light` — many worktrees can run the `light` tier concurrently, each isolated by a
per-worktree run slug (`e2e/lib/run-identity.ts`; see `e2e/AGENTS.md`). When a feature's light
specs are green, run `cargo xtask e2e` (`standard`) once at the end — `standard`/`heavy` runs are safe
alongside other worktrees' `light` runs, but only one `standard`/`heavy` run is allowed host-wide at
a time (`docs/features/parallel-worktree-e2e/02_dev.md`).

# Environment Variables

All read via `std::env::var` at call time, never cached:

- `PODMAN_CONNECTION` — Podman system connection name; default `podman-machine-default` (`connection_name()` in `src-tauri/crates/process/src/podman.rs`). Steers container/runtime operations only; machine lifecycle (`src-tauri/src/machine/mod.rs`) always targets the default machine, since a connection may name a remote SSH endpoint no `podman machine` subcommand can act on.
- `MIO_PODMAN_MACHINE` — test-only override for the machine `src-tauri/src/machine/mod.rs` targets; default `podman-machine-default`. Set only by the E2E harness.
- `SANDBOX_WORKSPACE_ROOT` — root for sandbox workspace directories; default `<Documents>/sandbox-mio` (`workspace_root()` in `src-tauri/crates/domain/src/lib.rs`).
- `MIO_MOCK_BACKEND=1` — swaps every subsystem trait to its in-memory mock; used by the e2e `light` tier (`mock_backend_enabled()` in `src-tauri/crates/domain/src/lib.rs`).
- `MIO_TEST_MODEL` — overrides the model used by inference e2e specs.
- `MIO_APP_DATA_DIR` — app-data and log root; default the compiled-in `app_data_dir()`, and for logs `app_log_dir()` (`src-tauri/src/paths.rs`, `init_logging()` in `src-tauri/src/logging.rs`). Set by the e2e harness to a per-worktree directory, never by a shipped install.
- `MIO_SETTINGS_DIR` — relocates `settings.json`; takes precedence over `MIO_APP_DATA_DIR` (`settings_path()` in `src-tauri/src/settings/mod.rs`).
- `MIO_CREDENTIALS_DIR` — relocates the credential bundle store; takes precedence over `MIO_APP_DATA_DIR` (`store_dir()` in `src-tauri/src/credentials/mod.rs`).
- `MIO_IRON_PROXY_IMAGE` — overrides the pinned iron-proxy image of the Podman proxy sidecar (`iron_proxy_image()` in `src-tauri/src/proxy/iron.rs`); an override must keep a non-integer tag (`docs/features/podman-egress-boundary/02_dev.md`, Resolved Decision 10).
- `MIO_SSH_DIR` — relocates the SSH directory the app reads and writes (the user config, the managed `sandbox-mio/config` and its lock); default `~/.ssh` (`ssh_dir()` in `src-tauri/src/ssh/mod.rs`). The e2e harness sets it only for `light/ssh-alias-shadow-ui.spec.ts`; a shipped install never sets it.
- `MIO_PORT_BASE` — base of the e2e WebDriver port band each worktree's run claims a 16-port window from; default `45000` (`e2e/lib/run-identity.ts`).
- `MIO_DRIVER_PORT` — harness-set, not read by the Rust side: the `msedgedriver` WebDriver port allocated for the session (`beforeSession` in `e2e/wdio.conf.ts`, asserted by `e2e/test/specs/light/run-identity.spec.ts`).

# UI Components

This project uses [shadcn-svelte](https://shadcn-svelte.com) for UI primitives, re-skinned with the [retro-ui-svelte](https://retroui-svelte.netlify.app) registry's Sunset Orange (Rounded) theme — same `bits-ui` headless primitives and component file layout, different markup/classes/theme tokens (thick borders, hard drop-shadows, Archivo Black display font, Space Grotesk body font). Components live in `src/lib/components/ui/`.

When building UI features, always check `src/lib/components/ui/` first and reach for an existing component before writing custom markup.

Currently available components:
- `button`
- `card` (Root, Header, Title, Description, Action, Content, Footer)
- `collapsible`
- `command` (includes `command-dialog`)
- `dialog`
- `dropdown-menu`
- `empty` (Root, Header, Media, Title, Description, Content) — retro-ui-svelte has no `empty` registry item; pulled from shadcn-svelte and hand-restyled, like `field`
- `field` (Field.Set, Field.Group, Field.Field, Field.Label, Field.Description, Field.Error, etc.) — retro-ui-svelte has no `field` registry item; this component keeps shadcn-svelte markup, restyled by hand to match the retro look (see `docs/features/retro-ui-migration/02_dev.md`)
- `hover-card`
- `input`
- `input-group` — retro-ui-svelte has no `input-group` registry item either; same hand-restyle situation as `field`
- `item` (Root, Group, Media, Content, Title, Description, Actions, Header, Footer, Separator) — retro-ui-svelte has no `item` registry item; pulled from shadcn-svelte and hand-restyled, like `field`
- `label`
- `nav-list` (Root, Group, Item) — the app sidebar's vertical navigation list: buttons with an icon and label (optional `muted`/`contains` states and a sibling `action` button), collapsing to an icon rail with tooltips; hand-built in the `section-nav` item style (shared base classes in `section-nav/styles.ts`), since retro-ui-svelte has no `sidebar` item (see `docs/features/unified-sidebar-nav/02_dev.md`)
- `progress`
- `section-nav` (Root, List, Item, Content) — horizontal, always-labelled tab strip that wraps when narrow and mounts only the active section; retro-ui-svelte has no `sidebar` item, so it is hand-built on bits-ui `Tabs` and hand-restyled, like `field` and `input-group` (see `docs/features/workspace-ux/02_dev.md`)
- `separator`
- `sonner` (toast notifications; mount a single `<Toaster />` in `src/routes/+layout.svelte`, call `toast.success`/`toast.error` from `svelte-sonner`)
- `spinner` — retro-ui-svelte has no `spinner` registry item; pulled from shadcn-svelte as-is (a spinning icon, nothing to restyle)
- `switch`
- `text` (retro-ui-svelte typography; `as` picks the element and the `font-head` heading style; use it for every heading, and `card` titles render through it)
- `textarea`
- `tooltip`
- `src/lib/components/ai-elements/` holds the building blocks of the shadcn-svelte [AI Elements](https://shadcn-svelte.com/docs/ai-elements), pulled with the shadcn-svelte CLI and hand-restyled to the retro theme: `message-scroller`, `message`, `bubble`, `trace`, `code-block` (with its Shiki `useHighlightedCode` hook and `highlighter`), `attachment` and `marker`. The AI Elements themselves (Chat, Message, Prompt Input, Reasoning, Tool, Queue, Context, Confirmation, Model Selector, …) are documented patterns composed from these plus `ui/` components, not separate components; the `shimmer` and `scroll-fade-*` utilities they use come from `shadcn-svelte/tailwind.css`

## Adding new components

If a shadcn-svelte component would be a good fit but isn't in `src/lib/components/ui/` yet, ask the user if they'd like to add it before building a custom alternative. Pull from the retro-ui-svelte registry so new components match the Sunset Orange (Rounded) theme already established, not the default shadcn-svelte look:

```
pnpm dlx shadcn-svelte@latest add https://retroui-svelte.netlify.app/r/<component-name>.json
```

If retro-ui-svelte has no registry item for the component (check `https://retroui-svelte.netlify.app/r/<component-name>.json` for a 404), fall back to the plain shadcn-svelte registry (`pnpm dlx shadcn-svelte@latest add <component-name>`) and hand-restyle it to match: `border-2`, `shadow-md` (`hover:shadow-none` or `focus:shadow-xs` on interactive elements), `rounded-md` are the conventions used throughout the pulled components.

# Translations (i18n)

The app uses [Paraglide JS](https://paraglidejs.com/sveltekit) for internationalisation, in English (`en`, the base locale), German (`de`), Russian (`ru`) and Spanish (`es`, neutral Latin American). Translation strings live in `messages/<area>/<locale>.json`, one directory per feature area. Every directory is listed in the path patterns in `project.inlang/settings.json`, and all files merge into the one `m` object, so a key is unique across areas.

| Area | Strings |
|---|---|
| `common` | Words shared by several areas (Copy, Close, Dismiss), container and sync status, app updates |
| `workspace` | Sidebar, title bar, Manage dashboard, remote deploys, terminal, health |
| `projects` | Home page, sandbox cards, the create card |
| `agents`, `agent-chat` | Agent install and login; the native chat |
| `network` | Network policy, traffic panel, ports, SSH access |
| `credentials`, `models`, `settings`, `activity` | The page or panel of that name |
| `setup` | Welcome flow, first-run setup, Podman machine |
| `onboarding` | The illustrated onboarding book and its drawings; keys prefixed `onboarding_` |

## Adding or editing a translation key

Add the new key to the `en.json` of its area first, then mirror the key into every other locale file of that area. Reuse a `common` key before adding a duplicate. Import the generated `m` object from `$lib/paraglide/messages.js` and call the key as a function (e.g. `m.my_key()`).

- An empty string is a value: Paraglide renders it as blank text, while a missing key falls back to English. Use `""` only as a work-in-progress placeholder, and leave none in a finished change.
- Write one message per sentence with `{placeholders}`; never join translated fragments, because word order differs between languages. Counted nouns use a plural message (example: `dashboard_summary_ports`); Russian needs `one`, `few`, `many` and `other`.
- Inline markup goes into the message as `{#code}…{/code}` and is rendered with `src/lib/components/RichText.svelte`.
- A new area needs its own path pattern in `project.inlang/settings.json`. A new locale needs an entry in `locales` there, a file in every area, and its own name in `src/lib/settings/AppearanceCard.svelte`.

## Translating dynamic status strings

Container and sync status strings returned by the Rust backend are mapped to translation keys inside `translateStatus()` in `src/lib/sandbox.ts`. When the backend introduces a new status value, add a corresponding `status_<value>` key to all locale files and add an entry to the `map` object inside `translateStatus()`.

# Error Handling

## Rust (backend)

Three typed error enums, each in their module's `types.rs`:

`AppError` in `src-tauri/src/error.rs` is the IPC boundary type. It wraps `BackendError` and `SyncError` via `#[from]`, so `?` works across both in command handlers. Two command-layer variants live here too: `NotDeployed` and `UnsyncedChanges`.

All `#[tauri::command]` functions return `Result<T, AppError>`. Never use `Result<T, String>` for commands.

`AppError` serialises as `{ kind: string, message: string }` — **not** a plain string. `kind` is a stable discriminant matching the variant name (`"Backend"`, `"Sync"`, `"NotDeployed"`, `"UnsyncedChanges"`).

When adding a new `AppError` variant, add its arm to the `kind()` method or it won't compile.

## TypeScript (frontend)

`src/lib/errors.ts` exports:

- `AppError` interface — `{ kind: AppErrorKind, message: string }`
- `AppErrorKind` union — must stay in sync with Rust `kind()` arms
- `parseError(e)` — parse any IPC rejection into `AppError`; falls back gracefully for non-Tauri throws

The frontend reaches commands only through the typed wrappers in `src/lib/api/` (see the IPC section of `src/AGENTS.md`); a wrapper rethrows the raw rejection, so every catch block around a wrapper call uses `parseError(e).message` for display. Branch on `err.kind` for variant-specific logic (e.g. `"UnsyncedChanges"` triggers a confirmation dialog before force-destroy). Never use `String(e)` or substring matching on error messages.

# Code Comments

## Writing comments

- Max 2 lines per comment (3 if the constraint genuinely needs it)
- State the non-obvious contract or the WHY; never narrate the WHAT
- Avoid implementation details
- No source code in comments
- One idea per sentence
- Never write comments about your current work or process ("added X", "updated as requested", "new helper") — the git history is the record. The same applies at document scale: no work-log or change-summary files, apart from the one dated feature history in `docs/features/log.md`.
- TODO's for future are the exception and definitely allowed
- When two values in different files must stay equal, comment both ends with the other's path (pattern: `DEFAULT_LLAMA_CTX_SIZE` in `src-tauri/src/inference/llama.rs` ↔ `src/lib/agents/pi.ts`)
- Reference resolved design decisions by doc path (`docs/features/<x>/02_dev.md, Resolved Decision N`) instead of restating the rationale inline. Cite plans, never `docs/architecture/` sections: plans are never moved or renumbered, while architecture documents are rewritten freely. `cargo xtask docs` warns about a cited `docs/...` path that no longer exists
- Exception: trait, interface, and public type declarations may carry fuller doc comments — they are the discovery surface for agents reading `types.rs`/module heads instead of whole files
- Use doc-comment form (`///`, `/** */`) on public items so tooling and outlines surface them; plain `//` belongs inside function bodies

## Editing code that has comments

- Comments are part of the code you're editing: update or delete an adjacent comment that your change makes false. A stale comment is worse than none.
- Never delete a comment stating an ordering constraint, invariant, or hard-won why unless you removed the constraint itself. If it's too long, compress it — don't drop it.

## Example

Bad — narrates the WHAT, adds process noise:

```rust
// Terminate the session and then flush. Updated to fix the undeploy bug.
```

Good — states the constraint the code can't show:

```rust
// Order is load-bearing: remove the container before terminating the session —
// terminating drops Mutagen's SSH connections, briefly blocking a following `podman rm`.
```

# Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| New Tauri command exists in Rust but the frontend call rejects with "command not found" | Command function not added to the `tauri::generate_handler![]` inventory in `src-tauri/src/commands/mod.rs` | Add the command's `<domain>::<name>` path to `tauri::generate_handler![]` in `src-tauri/src/commands/mod.rs` |
| New `AppError` variant does not compile | `kind()` in `src-tauri/src/error.rs` has an exhaustive match over variants | Add a `kind()` arm in `src-tauri/src/error.rs` and mirror the string in `AppErrorKind` in `src/lib/errors.ts` |
| A status badge shows a raw English string like `up-to-date` in non-English locales | Backend emitted a status value with no `status_<value>` key | Add `status_<value>` to every file in `messages/common/` and an entry to the `map` in `translateStatus()` (`src/lib/sandbox.ts`) |
| `cargo xtask dev --setup` panics with `SHA-256 mismatch` after a bundled-binary version bump | `MUTAGEN_VERSION`, `LLAMA_VERSION` and `PODMAN_VERSION` in `xtask/src/binaries.rs` each have a `*_SHA256` constant that every download is verified against | Bump the digest in the same change, from the release's published checksum (`docs/features/xtask-hardening/02_dev.md`, Resolved Decision 5) |
| Containerfile change has no effect on new sandboxes | `ensure_base_image` short-circuits on `podman image exists`, so an unchanged image tag keeps the stale image | Bump `BASE_IMAGE_VERSION` in `src-tauri/crates/provider/src/image.rs` whenever `src-tauri/resources/Containerfile` changes |
| Feature works with `cargo xtask e2e light` but fails against real Podman | The `light` tier runs entirely against in-memory mocks (`MIO_MOCK_BACKEND=1`) and proves UI/store logic only | Write or run the feature's `standard` tier spec (`e2e/test/specs/standard/`); `e2e/AGENTS.md` defines `standard` as the default tier |
| A `$state` store resets on route change | Component-local state is destroyed by the router | Put shared state in a module-scoped `.svelte.ts` store under `src/lib/` (pattern: `src/lib/activity/activity.svelte.ts`); see `src/AGENTS.md` |
| A component added via `pnpm dlx shadcn-svelte@latest add <name>` (no URL) looks visually inconsistent with the rest of the app | The plain command pulls from the default shadcn-svelte registry, not retro-ui-svelte | Always use `pnpm dlx shadcn-svelte@latest add https://retroui-svelte.netlify.app/r/<name>.json` |
| `bg-destructive-hover`/`hover:bg-destructive-hover` has no visible hover effect on a retro-pulled `Button` | retro-ui-svelte's `button.svelte` references this class but never defines a `--destructive-hover` token in any of its 16 theme files (upstream gap) | `src/app.css` already defines `--destructive-hover`/`--color-destructive-hover`; if a future theme swap drops it, re-add a manually chosen darker/lighter destructive shade |
