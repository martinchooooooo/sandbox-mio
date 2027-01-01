# sandbox-mio

An app to help non-technical users learn how to use AI agents inside of a sandbox environment, hopefully safer than running programs on their machine.

## Prerequisites

- [Rust](https://rustup.rs)
- [pnpm](https://pnpm.io/installation)

## Development

The build tool is the `xtask` Cargo package, run as `cargo xtask <subcommand>` from the repository
root; the alias lives in `.cargo/config.toml` and the first run compiles the tool (a few seconds).
Run `cargo xtask --help` for the usage text; an unknown or extra argument prints it and exits non-zero.

```sh
cargo xtask dev --setup
```

### Run the app

```sh
cargo xtask dev
```

Launches the app with hot reloading.

## E2E Tests

```sh
cargo xtask e2e --setup
```

Tests use [WebdriverIO](https://webdriver.io/) driving `msedgedriver` directly. For more info, read [here](https://v2.tauri.app/develop/tests/webdriver/example/webdriverio/)

### Running

```sh
cargo xtask e2e
```

This will run the `standard` tests by default. To select a different suite, pass it in as another arg

```sh
cargo xtask e2e light
```

The test suite builds the debug binary automatically before launching the app.

### CI

```sh
cargo xtask ci [checks|windows|e2e-light|e2e-standard|diagnostics]
```

Runs locally what `.github/workflows/ci.yml` runs; with no argument it runs `checks`, then `e2e-light`.
The workflow runs on every push to `main`: `checks` on Linux, `windows` (the Windows-only code and unit tests)
on Windows, and the light tier on Windows, Linux and macOS. `e2e-standard` is the release workflow's job: it sets
up the same test Podman machines as `cargo xtask e2e`, and runs on Windows only.

## Documentation checks

```sh
cargo xtask docs        # check
cargo xtask docs --fix  # regenerate every index.md from frontmatter, then check
```

Checks `docs/` against the documentation rules (OKF frontmatter, feature statuses, generated
indexes, the feature log, links, architecture-document size, and `docs/...` citations from code).
Every `index.md` except the root `docs/index.md` is generated; never edit one by hand. The rules
are code in `xtask/src/docs_check.rs`.

## Packaging

```sh
cargo xtask package
```

Stages the bundled Mutagen/llama.cpp/Podman binaries (if not already present) and
builds a release bundle under `src-tauri/target/release/bundle/`, with the `devtools`
feature dropped: an NSIS installer on Windows, `.app` and `.dmg` on macOS.

On macOS llama.cpp is not bundled, so local models are unavailable, and the bundle is
signed ad hoc, not notarized. `Contents/MacOS/mutagen-agents.tar.gz` is a link into
`Contents/Resources`, because Mutagen looks for its agents beside its own executable. The app
uses an installed Podman when it finds one and the bundled one otherwise.

### Releasing

Pushing a `v*` tag runs `.github/workflows/release.yml`, which builds the Windows (x64) and macOS
(Apple Silicon) installers, runs the `standard` e2e tier on Windows, and publishes the installers to a GitHub
Release once both builds and the tier succeed. The frontend is built once, on Linux, and both builds embed it
(`cargo xtask package --prebuilt-frontend`). The tier skips `github-placeholder-swap.spec.ts`, which needs a
GitHub token. The `light` tier and the unit tests run in `ci` only, so tag a commit whose `ci` run on `main` passed.

1. Bump the version in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, run
   `cargo check` in `src-tauri/` to update `Cargo.lock`, and commit.
2. Tag that commit with the same version and push the tag:
   `git tag v0.6.0 && git push origin v0.6.0`

The workflow fails straight away when the tag and the version in `src-tauri/tauri.conf.json` differ. A
version with a suffix, such as `v0.6.0-rc.1`, is published as a pre-release. When a runner fails or freezes, or
the tier fails on a flaky spec, use "Re-run failed jobs" on the run: it repeats only what failed, then publishes
the installers already built. A hosted runner occasionally freezes while it uses WSL2, and the e2e job then ends
only at its 60-minute limit, without a log. Dispatching the workflow by hand is a dry run: it keeps the installers as
workflow artifacts and publishes nothing.

The Windows installer has no Authenticode signature, so SmartScreen warns about it. The macOS app is
signed ad hoc and not notarized, so the first launch must be allowed under System Settings > Privacy &
Security. Removing that step needs an Apple Developer certificate: replace `signingIdentity` in
`src-tauri/tauri.macos.conf.json` and give the build Tauri's `APPLE_*` variables.

### Auto-updater setup (one-time, not done yet)

The app checks `plugins.updater.endpoints` (`src-tauri/tauri.conf.json`) on launch. Releases work without
this setup, but installed apps are not offered them. With a signing key configured, the release
workflow also publishes `latest.json`, the manifest the updater reads. Windows only: the macOS build
produces no updater artifacts.

1. Generate a signing keypair: `pnpm tauri signer generate -w ~/.tauri/sandbox-mio.key`
   (keep the private key + password out of the repo).
2. Replace `REPLACE_WITH_PUBKEY_FROM_TAURI_SIGNER_GENERATE` in
   `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`) with the generated
   **public** key.
3. Add `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` as
   GitHub Actions repo secrets (Settings → Secrets and variables → Actions).

An app can only update itself if it was built with the public key in place, so anyone who installed an
earlier release has to install the next one by hand.

## UI

Leverages shadcn components (written with Tailwind), that we try to leverage throughout the app as much as possible. Grab a component from here if in need of one, or if you believe a new one is needed, ass one with ` pnpm dlx shadcn-svelte@latest add ${component}`
