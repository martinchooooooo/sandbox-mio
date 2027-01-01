# E2E test tiers

This file holds the rules and implementation detail for writing and running specs. The high-level picture of the tiers, the mock seam and run isolation is in `docs/architecture/testing.md`.

Three tiers, picked by how much real infrastructure a spec's assertions need. **`standard` is the
default** — it proves real behaviour against a real machine and is what regression confidence
should be built on. `light` and `heavy` are for specific situations, not a default to reach for
first.

| Tier | Folder / suite | Cost | Provisioning needed | What it proves |
|------|----------------|------|---------------------|----------------|
| **standard** | `test/specs/standard/**` → default `specs` glob | minutes, real machine | `mio-tests` (+`mio-tests-remote` for deploy) | real sandbox lifecycle, mise, mutagen sync/forward, SSH config — the happy/common paths |
| **light** | `test/specs/light/**` → `light` suite | seconds, no podman | none (`MIO_MOCK_BACKEND=1`, mock backend) | UI logic, routing, store fold/badge/gating, command round-trips against a mock — edge cases and debugging |
| **heavy** | `test/specs/heavy/**` → `heavy` suite | many minutes, large assets | real machine + downloads | full download→load→inference, deploy-forward, end-to-end thoroughness |

## Decision rules

1. **Default to `standard`.** Write the happy/common-path assertion against the real backend first
   — a real `podman exec`, a real mutagen session, a real SSH alias. This is the tier that actually
   proves the feature works.
2. **Does it download a large asset or load a real model/engine, or chain a real remote deploy**? →
   **heavy**, regardless of how common the path is.
3. **Drop to `light` only for edge cases or debugging**, not as the first spec for a feature:
   - an edge case that's slow or awkward to provoke against real infra (a failure/recovery path, a
     race, a rare gating condition) where the assertion is really about UI/store logic once that
     state is reached;
   - fast, deterministic iteration while actively debugging a UI/store bug, before or alongside the
     `standard` spec that proves the real path.
   Written against the mock backend with no podman.
4. Where useful, a feature carries a real (`standard` or `heavy`) spec paired with a `light` one for
   exactly this reason — the real spec is the source of truth, the `light` spec covers a gating-logic
   edge case or gives a fast debug loop (e.g. `heavy/local-llm.spec.ts`'s real download→load→infer
   path paired with `light/local-llm-ui.spec.ts`'s catalogue/gating-logic edge cases).

## Running tiers from multiple worktrees

Many worktrees can run `cargo xtask e2e light` concurrently; `standard`/`heavy` are safe alongside those
`light` runs but limited to one at a time host-wide. Every per-run path and port derives from one
run slug in `e2e/lib/run-identity.ts` (`RUN_SLUG`, hashed from the worktree's absolute root plus its
directory basename) — `onPrepare` logs it, along with the port pair, workspace root, and app-data
root, in one line at the start of every run. A light failure's `mio.log`, `settings.json`, and
sandbox workspace directories all live under that slug-keyed app-data/workspace root, not the
familiar `%APPDATA%` path or `~/.sandbox-mio-e2e`.

Two file locks enforce the concurrency rules: a worktree lock (under the slug-keyed app-data root)
refuses a second light run in the same worktree, and a host lock (a fixed path under `$HOME`) taken
only by non-light runs refuses a second concurrent `standard`/`heavy` run anywhere on the host —
`mio-tests`/`mio-tests-remote` and the deploy flow's `~/.ssh` files cannot be split per worktree.
Either lock names the holding process id (and, for the host lock, the holding worktree) in its
failure message; a lock whose holder has actually exited is reclaimed automatically.

A fresh worktree cannot run any tier until staged: `tools/msedgedriver.exe` and all of
`src-tauri/binaries/` are `.gitignore`d. `cargo xtask dev --setup-worktree [<path>]` is the first command
to run in a new worktree, before `dev` or any e2e tier — it hard-links the assets from a sibling
worktree when one has them already, `pnpm install`s, and only re-downloads when no sibling does.
Run it from the repository root of the new worktree, or from another worktree as
`cargo xtask dev --setup-worktree <path>`; the tool compiles from the checkout itself, so a fresh
worktree needs nothing staged first.

Two concurrent debug builds will print `Blocking waiting for file lock on package cache` — that is
cargo's global registry-access lock serializing, not a hang; each worktree's own `src-tauri/target`
means the builds themselves never contend. See `docs/features/parallel-worktree-e2e/02_dev.md` for
the full design and `03_e2e.md` for the manual procedures (P1–P5) that exercise the locks and the
process-filter isolation directly.

## Running `standard` in CI

The `e2e-standard` job in `.github/workflows/release.yml` runs the whole `standard` tier on a hosted Windows runner through
`cargo xtask ci e2e-standard`, which puts the staged Podman client (`src-tauri/binaries/podman`) first on PATH. `onPrepare`
creates all three Podman machines from scratch there. `github-placeholder-swap.spec.ts` skips itself unless
`MIO_E2E_GITHUB_TOKEN` is set, which no workflow does, so run that spec locally after a change to the GitHub login.

## Running on Linux

The harness also runs on Linux, proven by the Linux `e2e-light` job in `.github/workflows/ci.yml`, which runs the whole `light` tier. There
it drives WebKitGTK through tauri-driver rather than msedgedriver: `cargo xtask e2e --setup` installs
tauri-driver and needs the system `WebKitWebDriver` (Debian/Ubuntu package `webkit2gtk-driver`), and
`cargo xtask e2e` runs the suite under `xvfb-run` when no display is set. The app uses the system `podman`
and bundles neither Podman nor llama.cpp on Linux, so only the `light` tier is expected to work there.

## Running on macOS

The macOS `e2e-light` job in `.github/workflows/ci.yml` runs the whole `light` tier on macOS. Apple ships no WKWebView
WebDriver, so tauri-driver cannot be used: the harness builds the app with the `webdriver` Cargo feature
(`src-tauri/Cargo.toml`), which registers `tauri-plugin-webdriver` in debug builds only, and spawns
`tauri-webdriver` (installed by `cargo xtask e2e --setup`, pinned in `xtask/src/e2e.rs`), which launches the app from
the same `tauri:options` capability and proxies to the plugin's server. That server listens on a fixed local port
(4445) with no authentication, so only one macOS run can be live per host and the feature must never ship. As on
Linux, the app uses the system `podman`, bundles no Podman or llama.cpp (`src-tauri/tauri.macos.conf.json`), and only
the `light` tier is expected to work.

Two checks prove less there than on Windows. `getText` returns `textContent`, so it includes text that is hidden on
screen. Element clicks are scripted, so a button covered by another element still clicks; assert `waitForClickable`
first when that matters.

## Writing a light spec

Only reach for this once you've confirmed the corresponding real (`standard`/`heavy`) coverage
exists or is planned — light specs are for the edge case or debug loop, not the primary proof.
Light specs drive the running webview directly via `browser.execute()` and
`window.__TAURI_INTERNALS__.invoke(...)`; `invokeCmd()` in `e2e/lib/mock.ts` wraps this (see
`light/local-llm-ui.spec.ts`'s direct `get_settings`/`set_settings` calls for the pattern it
replaces). They run against the real Tauri commands, but every command that would otherwise touch
podman/mutagen instead resolves against the in-memory mock (see below), so results are
deterministic and instant. A spec that must control the user's SSH config seeds `E2E_SSH_DIR` (`e2e/lib/ssh.ts`), which the app uses as `MIO_SSH_DIR` only when the spec's path contains `SSH_DIR_SPEC_MARKER` (`e2e/lib/ssh.ts`; the gate in `spawnDriver`, `e2e/wdio.conf.ts`, which the spec asserts in `before`); every other light spec still touches the real `~/.ssh`.

Every scripting spec (one that calls `configureMock()`) must call `useMockControl()` once at
`describe` scope — it registers `before`/`beforeEach`/`after` hooks that reset the director, which is
mandatory because the light suite runs one app session per spec file and overrides otherwise leak
across `it` blocks (see Mock control plane below).

## Mock control plane: scripting the process layer (`e2e/lib/mock.ts`)

The real `CliBackend`/`PodmanMachineManager`/`MutagenCli` structs run unmodified against a
scripted `ProcessRunner` — a shared `MockDirector` (`src-tauri/crates/mockctl/src/lib.rs`) intercepts the
external `podman` or `mutagen` call each subsystem method shells out to, so a running spec can
provoke a failure or a rare gating condition without a hand-written subsystem-level mock to keep in
sync — exactly the paths
this tier exists for (Decision rule 3). There is no separate mock struct and no separate Rust test
tier: overrides are keyed `<binary>.<subcommand>` (e.g. `podman.create`, `mutagen.sync-list`), and
every scriptable scenario is proven by a light spec instead of a `#[test]` fn.

- `configureMock(key, behaviour)` installs one override; `resetMocks()` clears every override;
  `useMockControl()` wires both into `before`/`beforeEach`/`after` hooks — call it once at `describe`
  scope in any spec that scripts mocks. The `beforeEach` reset makes each `it` block start from the
  built-in defaults, so a spec must install its overrides inside the `it` block that needs them; an
  override installed in the spec's own `before` hook is wiped before the first test runs.
- `key` is `<binary>.<subcommand>` (`podman.start`, `podman.ps`, `podman.machine-list`, ...) — see
  `KNOWN_CALLS` in `src-tauri/crates/mockctl/src/lib.rs` for the full scriptable list. An unknown key
  rejects the `configureMock()` call immediately.
- `behaviour` payloads are the process's raw text output, not a typed value: `fail-once`/
  `fail-always` take `exit_code` (non-zero) and `stderr`, so the real subsystem's own `check()`
  function maps the failure to the same `BackendError`/`SyncError` a genuine failed process would
  produce; `return-value` takes `stdout` (and an optional `exit_code`); `return-sequence` consumes
  one `{ stdout, exit_code }` entry per call, then the default resumes.
- With no override installed, `podman.create`/`start`/`stop`/`rm` update a small in-memory
  container list inside `ScriptedPodmanRunner` and `podman.ps` reports it back — enough for a
  spec's own `createProject()` → row-appears round trip to work without scripting `podman.ps` by
  hand for the common case. A spec that needs specific `ps` output overrides `podman.ps` directly,
  which always takes precedence.
- `podman.machine-list` defaults to reporting `podman-machine-default` as already running, so
  `check_podman_ready` passes without a spec needing to script machine readiness itself (mirrors
  the previous revision's always-ready `MockMachineManager`).
- `RuntimeManager`/`NetworkManager` are not wired to the shared runner yet (no current spec needs
  them — `docs/features/scriptable-mock-backend/04_improvements.md`); scripting backend-emitted
  events is deferred there too — the frontend's `plugin:event|emit` bridge (see `emitTask()` in
  `light/activity-center-ui.spec.ts`) remains the only synthetic-event mechanism.
- `mutagen.sync-*` keys script `MutagenCli`'s own `sync` subcommands (`light/sync-status-ui.spec.ts`
  scripts `mutagen.sync-list`). Mutagen `forward`/`version`/`daemon` calls have no key and are not
  scriptable: the free functions in `src-tauri/src/sync/mod.rs` reach the sidecar through `run()`
  with an `AppHandle` rather than a `ProcessRunner`, so `mock_configure` rejects a
  `mutagen.forward-*` key — script those flows through `MockNetworkManager` instead.
- `light/sandbox-start-failure-ui.spec.ts` is the reference spec — copy its shape for a new
  scripted scenario.

## Mocked tier design: `MIO_MOCK_BACKEND`

The backend injects several traits as `Arc<dyn …>` Tauri state:

- `SandboxBackend` (`src-tauri/src/backends/types.rs`) and `MachineManager`
  (`src-tauri/src/machine/types.rs`) are always the real `CliBackend`/`PodmanMachineManager`
  structs, constructed by `default_backend()`/`default_machine_manager()`
  (`backends/mod.rs`/`machine/mod.rs`) with a `runner: Arc<dyn ProcessRunner>` — real
  (`SystemPodmanRunner`) or scripted (`ScriptedPodmanRunner`) depending on `MIO_MOCK_BACKEND=1`. See
  "Mock control plane" above; there is no separate mock struct for either subsystem.
- `RuntimeManager` — `src-tauri/src/runtime/types.rs`, real impl `PodmanMiseRuntime`, mock impl
  `MockRuntime` in `src-tauri/src/runtime/mock.rs`, both constructed in `default_runtime()`
  (`runtime/mod.rs`). Not yet wired to the shared `ProcessRunner` (`04_improvements.md`).
- `SyncEngine` — `src-tauri/src/sync/types.rs`, always the real `MutagenCli`, constructed by
  `default_sync_engine()` (`sync/mod.rs`) with its own `runner: Arc<dyn ProcessRunner>` —
  `SystemMutagenRunner` or `ScriptedMutagenRunner`, keyed `mutagen.sync-*`. Separate from the podman
  runner because the sidecar is resolved through the `AppHandle`. Only `MutagenCli`'s own `sync`
  subcommands are scriptable; the `forward`/`version` free functions in `sync/mod.rs` still call the
  sidecar directly (they are `NetworkManager`'s calls, deferred in `04_improvements.md`), and
  `MockNetworkManager` keeps them off the light tier's path.

Setting `MIO_MOCK_BACKEND=1` swaps every subsystem onto its mock/scripted path. This mirrors the
existing env-steering precedent (`PODMAN_CONNECTION`, `SANDBOX_WORKSPACE_ROOT`, `MIO_TEST_MODEL`):
read once with `std::env::var(...)`, no caching.

**The machine-lifecycle gap.** `check_podman_ready` / `start_podman_machine`
(`src-tauri/src/commands/machine.rs`) do **not** go through `Arc<dyn SandboxBackend>` — they receive an
`Arc<dyn MachineManager>` (the global-machine trait: `machine_is_running`,
`check_other_machines_running`, `run_machine_start`, `run_wsl_shutdown`, `activate_podman_socket`,
`poll_ready`). Under `MIO_MOCK_BACKEND=1`, `podman.machine-list`'s built-in default (no override
installed) reports `podman-machine-default` as already running, so the light `projects` flow gets
past the start-machine gate without touching WSL/podman and without any spec needing to script it.
`start_podman_machine` still emits its `activity::open`/`activity::succeed` sequence so the UI's
podman-startup activity card behaves the same.

**`wdio.conf.ts` wiring:**
- `suites.light = ["./test/specs/light/**/*.ts"]`.
- `onPrepare` skips `provisionMachine`/`ensureMiseBaseImage`/the `podman machine list` check when the
  run targets only the `light` suite. The `pnpm tauri build --debug` step still runs — the binary is
  still needed.
- `beforeSession` sets `MIO_MOCK_BACKEND=1` in the spawned app's env (via `spawn(..., { env })`,
  alongside `PODMAN_CONNECTION`) whenever **every** spec in that worker lives under
  `test/specs/light/`. It decides from the resolved `specs` argument, not the CLI flags: the tier is
  a property of where a spec lives, so `--suite light`, `--spec test/specs/light/<file>.ts` and an
  ad-hoc single-file run all get the mock. Without that, a light spec runs against real podman and
  mutates the developer's host — `settings-debugging-ui.spec.ts` used to delete the podman machine's
  WSL distro this way (`docs/features/scriptable-mock-backend/04_improvements.md`).

## Dashboard specs: `workspace-dashboard.page.ts`, no window switching needed

A sandbox's Dashboard (package/agent/ports management) is a DOM region of the single
`main-navigation-panel` webview (docs/features/consolidate-app-container/02_dev.md Phase C), not a
separate WebDriver window handle — there is nothing to switch to or back from. Call
`workspaceDashboard.waitForRendered(sandbox)` (`e2e/test/pageobjects/workspace-dashboard.page.ts`)
after `row.openWorkspace()` or any action that returns the client-side view to Dashboard, then use
its other getters/actions directly. The Home card always opens Manage; the sidebar entry
(`e2e/test/pageobjects/sidebar.page.ts`) restores the sandbox's last view, and the sandbox-view page object
(`e2e/test/pageobjects/sandbox-view.page.ts`) covers the sidebar apps group (Dashboard, children only for apps with an open pane, per-pane close, Open folder), the Dashboard title bar (Start/Stop buttons beside the status text, the "..." menu with Restart/Close/Delete sandbox and its confirmation dialog `[data-destroy-dialog]`, `destroy()`) and close sandbox. Apps launch from the large Overview cards (`[data-dashboard] button[data-app]`, Close via `[data-close-app]`; unavailable apps are disabled cards), which `launchFromCard()` and `clickTab()` use. There is no header bar: Start/Stop exist only on the Dashboard, so its `start`/`stop` bring the Dashboard into view first. Use `captureDiagOnFailure()` (`e2e/lib/diag.ts`) for the
standard failure-dump `afterEach`, same as any other spec.

## Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| A light spec's seeded SSH config is ignored | `MIO_SSH_DIR` is set only for sessions whose spec path contains `SSH_DIR_SPEC_MARKER` (`e2e/lib/ssh.ts`, used by `spawnDriver` in `e2e/wdio.conf.ts`) | The spec asserts its own path carries the marker, so a rename fails loudly; keep the filename and the constant in step, or widen the gate (see T8 in `docs/improvement-backlog.md`) |
| A light spec's `it` block sees the built-in mock defaults instead of the override the spec installed | `useMockControl()` (`e2e/lib/mock.ts`) resets the director at `beforeEach` as well as `before`/`after`, so an override installed in the spec's own `before` hook is cleared before the first test runs | Install every override inside the `it` block that consumes it, as all four light specs do (`test/specs/light/sandbox-start-failure-ui.spec.ts` is the reference shape); the same reset is what stops an override leaking into later tests |
| `mock_configure` rejects a `mutagen.forward-*` key | `forward_create`, `forward_terminate` and `sweep_stale_forwards` in `src-tauri/src/sync/mod.rs` call the sidecar through `run()` with an `AppHandle`, so no `ProcessRunner` key exists for Mutagen forward subcommands | Script the flow through `MockNetworkManager` (`src-tauri/src/network/mock.rs`) instead; extending the seam is deferred in `docs/features/scriptable-mock-backend/04_improvements.md` |
| A light spec's scripted `podman.ps` fixture reports an unexpected sandbox image version, or `readBaseImage()` throws "Could not parse BASE_IMAGE / BASE_IMAGE_VERSION" | The fixtures take their image tag from `MISE_BASE_IMAGE` (`e2e/lib/podman-machine.ts`), which regex-parses `BASE_IMAGE` and `BASE_IMAGE_VERSION` out of `src-tauri/crates/provider/src/image.rs` (and `DEFAULT_MACHINE_NAME` out of `src-tauri/crates/process/src/podman.rs`) — a renamed or retyped declaration defeats the parse | Keep each declaration in its current `const NAME: <type> = …` form (the comment above each says so), and never reintroduce a literal image reference into a spec — import `MISE_BASE_IMAGE` |
| A new launcher-side flag read through `argValues` (`e2e/wdio.conf.ts`) sees no value, so `IS_LIGHT_RUN` is false and `onPrepare` provisions a real Podman machine for a light run | `argValues` matches an exact flag argument or a `<flag>=` prefix only — a flag spelled any other way (a short alias, a differently punctuated form) falls through both branches | Pass `--suite`/`--spec` in either the space-separated or the `--flag=value` form, both of which `argValues` handles; a genuinely new spelling needs a new branch in `argValues` |
| A light spec in a subdirectory of `test/specs/light/` never runs under `MIO_SPEC` | The filtered `LIGHT_SPECS` glob dropped the `**/` recursion the unfiltered glob has | Every tier glob in `e2e/wdio.conf.ts` and every `test:*` script in `e2e/package.json` is recursive (`./test/specs/light/**/*<MIO_SPEC>*.ts`, `./test/specs/standard/**/*.ts`, `./test/specs/heavy/**/*.ts`) — keep the `**/` when editing one, and keep the filtered and unfiltered light globs at the same depth |
| `Error: unable to find connection named mio-tests` | The `mio-tests` Podman machine was never initialised on this host | Run a `standard` tier once (`cargo xtask e2e`); its `onPrepare` provisions the machine. List connections with `podman system connection list` |
| `podman --connection mio-tests-remote …` hangs right after the machine starts | The rootless Podman API socket does not start automatically in the machine's WSL image | Call `provisionMachine` (`e2e/lib/podman-machine.ts`) before any connection-qualified command; it starts the socket with `startPodmanSocket` and waits for the connection |
| A spec cannot find the app sidebar, or lands on the welcome flow | `onboardingCompleted` is false in the run's `settings.json`, which hides the app chrome (`src/routes/+layout.svelte`) | `onPrepare` (`e2e/wdio.conf.ts`) seeds `onboardingCompleted: true`; a welcome-flow spec resets the flag itself to reach the first-run path |
| A Home card (`li[data-sandbox]`) or the create card is missing, or `waitForGone` passes although the sandbox still exists | Home and every other routed page are unmounted while a sandbox is in view, and the URL keeps the last page's path (`docs/features/unified-sidebar-nav/02_dev.md`, Resolved Decision 9) | Go through the page objects: `showHome()`/`showPage()` in `test/pageobjects/app.page.ts` decide from the sidebar entry's `data-active`, never the URL, and every `ProjectRow` action shows Home first |
| A sandbox's app child (`[data-sandbox-apps]`), Start or Stop button is not found | Only the sandbox in view has an apps group (`div[data-sandbox-view]` marks it) and it lists an app only once its pane is open (launch from the Overview card first); Start/Stop and the "..." menu live in the Dashboard title bar, which is absent while a pane shows; the in-view sandbox's sidebar row stays `data-active="false"` (outlined only) | Use `test/pageobjects/sandbox-view.page.ts`, which selects the sandbox in the sidebar and brings its Dashboard into view before Start/Stop; detect the sandbox in view with `sandboxInView()`, never the row's `data-active` |
| A spec fails with `the session uses WebDriver BiDi`, or a BiDi-only WebdriverIO command (`browser.mock`, `browser.emulate`, `browser.addInitScript`) throws on Windows | Sessions are WebDriver Classic on every platform. On Windows the capabilities set `wdio:enforceWebDriverClassic`, because msedgedriver starts a BiDi session by navigating the page it attached to to `about:blank`. When that lands after the app's first navigation it replaces it, and the window stays blank for good | Keep `wdio:enforceWebDriverClassic` in `e2e/wdio.conf.ts` and never set `webSocketUrl`; script the page through `browser.execute`, the mock control plane or a page object instead |
| On Linux, `getText` returns an empty string, or a row's text without some of its labels, for text that is on screen | WebKitWebDriver's text script (`utils.js` in WebKit's automation atoms) counts text sitting directly in an `overflow: hidden` element as hidden, which covers every `truncate`d label | `readRenderedText` in `e2e/wdio.conf.ts` makes `getText` read the rendered text on Linux; use `getText` as usual and do not work around it in a spec |
| On Linux, text typed with `browser.keys("…")` loses repeats of a character, so `000` arrives as `0` | `browser.keys` presses every key before it releases any, and WebKitWebDriver drops a press of the key it pressed last | Type such text with `browser.action("key")`, releasing each key before the next (`light/native-terminal-lifecycle-ui.spec.ts`) |
| A busy or pending state asserted right after a click passes on Windows and fails on Linux or macOS | The command behind it finishes there before the next WebDriver read, as the machine probe does without PowerShell | Record the state in the page with a `MutationObserver` installed before the click (`light/models-page-caching.spec.ts`), or hold the command with a mock `delay` |
| A compound selector such as a row plus a button-text matcher finds nothing | WebdriverIO does not combine selector strategies in one `$()` string | Resolve the parent element first, then query children with `parent.$()`, as the page objects in `e2e/test/pageobjects/` do |
| `[ERROR] Error during pnpmfile execution ... Cannot find module '.pnpmfile.mjs'` from the `pnpm tauri build` that `onPrepare` spawns, on Node versions where tsx runs its loader off-thread (such as Node 22) | `@wdio/cli` appends its tsx `--import` loader to `NODE_OPTIONS`; tsx registers off-thread hooks on those Node versions, so the missing-file `import()` error is non-native and pnpm 11's `.pnpmfile.mjs` probe treats it as fatal | Spawn pnpm children with `envWithoutWdioTsx()` as `env` (`e2e/wdio.conf.ts`); CI runs Node 24 (`.github/workflows/ci.yml`) |
| Every session fails after 60 seconds with `session not created: DevToolsActivePort file doesn't exist`, though `mio.log` shows a normal startup (seen on the GitHub runner's WebView2 157) | Some WebView2 runtimes let the app's own browser arguments (wry always passes `--disable-features=…`) replace `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, so msedgedriver's `--remote-debugging-port` never reaches the browser | Build every child webview through `child_webview` in `src-tauri/src/workspace/mod.rs`, which passes the variable's arguments explicitly; on CI, the verbose msedgedriver log in `e2e/.diag` shows the launch |
| Light or standard creates fail with `failed to run ssh-keygen` | No `ssh-keygen` on PATH; the app runs it by name when a sandbox is created (backlog T8) | `cargo xtask e2e` appends `System32\OpenSSH` or Git's `usr\bin` to its own PATH when one holds `ssh-keygen.exe` (`ensure_ssh_keygen_on_path` in `xtask/src/e2e.rs`); otherwise install the Windows OpenSSH client |

## Wait budgets: use the named constants from `lib/timeouts.ts`

Every WebDriver wait takes its timeout from a named budget in `e2e/lib/timeouts.ts` rather than a
literal. A budget names *what is being waited on* (`DEPLOY`, `PACKAGE_INSTALL`, `SUBPROCESS`), so
two waits on the same kind of work stay equal by construction — `deployTo`/`undeploy` in
`test/pageobjects/project-row.component.ts` are the pair that motivated the file. Pick the budget
describing the slowest real step in the wait and let the number follow; add a new constant only when
no existing one describes the work, and put the rationale for its size in its doc comment rather
than at the call site.

Raising a budget only makes a failing wait slower, while lowering one can break a passing spec — so
when several literals collapse onto one name, take the largest of the group.

Two things deliberately stay outside the file: mocha's `this.timeout(...)`, which is a per-spec
ceiling over many waits rather than a wait, and the `spawnSync` budgets in `lib/podman-machine.ts`,
which bound host provisioning that runs before WebDriver exists.

## Failure diagnostics: use `captureDiagOnFailure()` from `lib/diag.ts`

Any spec that wants a page dump on failure (URL + page source + screenshot to `e2e/.diag`) should
call `captureDiagOnFailure()` from `e2e/lib/diag.ts` rather than hand-rolling the `afterEach` — that
block used to be copy-pasted verbatim across five places and is exactly the kind of drift-prone
duplication this helper removes. `useDashboardWebview()` already calls it, so dashboard specs get it
for free. For a spec that also needs a sidecar artifact (e.g. `heavy/local-llm.spec.ts` copies
`llama-server.log`), pass an `extra(diagDir, stamp)` callback — it runs after the page dump, beside it.

Every spec that drives the UI calls it. The two that do not — `standard/base-image-recipe.spec.ts`
(parses files, never opens a page) and `standard/forward-sweep.spec.ts` (uses `browser` only to poll
Mutagen state) — would capture whatever route happened to be loaded, which is noise rather than
evidence. A spec without it burns its full budget and reports only that an element never appeared:
that is how a real `undeploy` failure was lost twice.

The per-run failure list is written to `e2e/failures-light.log` for a light run and
`e2e/failures-standard.log` for any other, split because `onPrepare` truncates it. A light run is the
usual way to sanity-check a fix, and a single shared file meant that run wiped the standard failure
being investigated before anyone read it. `pnpm run test:failures` prints both.
