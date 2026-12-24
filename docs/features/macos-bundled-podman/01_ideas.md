---
type: ideas
title: "macOS Bundled Podman"
feature: macos-bundled-podman
---
# macOS Bundled Podman

The Windows build ships its own container engine client: `cargo xtask` stages `podman.exe`, `gvproxy.exe` and `win-sshproxy.exe` into `src-tauri/binaries/podman`, Tauri copies the directory into the app's resources, and `mio_process::podman::podman_command()` runs the bundled client with `CONTAINERS_HELPER_BINARY_DIR` pointing at the same directory. The macOS build bundles only Mutagen; `src-tauri/tauri.macos.conf.json` drops both `binaries/podman` and `binaries/llama`, so a macOS user must install Podman separately and the app resolves `podman` from `PATH`. This document covers bundling Podman on macOS so the app works without a separate Podman install while still preferring one that is installed, plus the minimum macOS machine-readiness work that makes the bundled client usable. Local inference (llama.cpp) on macOS is out of scope. Spike evidence for the bundle contents is in [spike/01_pkg-contents.md](spike/01_pkg-contents.md); nothing here has been executed on macOS because the authoring host was Windows.

## Current State

This section describes the code before the feature; [feature.md](feature.md) records what has landed since.

- **Fetching.** `fetch_bundled_binaries()` in `xtask/src/binaries.rs` stages Mutagen on every platform and llama.cpp and Podman on Windows only. `fetch_podman()` panics with `todo!` off Windows. `PODMAN_VERSION` (`v5.6.2`) and `PODMAN_SHA256` pin the Windows remote-client zip; every download is checked against a pinned SHA-256 (`download_verified()`).
- **Staging.** `stage_podman()` in `xtask/src/dev.rs` and the podman group of `asset_groups()` in `xtask/src/worktree.rs` are skipped off Windows. Sibling-worktree linking in `setup_worktree()` depends on the `STAGED_VERSIONS` manifest (`record_staged_version()` in `xtask/src/binaries.rs`).
- **Resolution at runtime.** `set_podman_resource_dir()` is called from `src-tauri/src/bootstrap.rs` only when `cfg!(windows)` and the mock backend is off. `podman_command()`, `podman_command_std()` and `podman_literal_path()` in `src-tauri/crates/process/src/podman.rs` hardcode `podman.exe` under that directory and fall back to `podman` on `PATH` when no directory was set. `podman_literal_path()` feeds the OpenSSH `ProxyCommand` string built for sandbox aliases (`docs/architecture/transport.md`).
- **Machine lifecycle.** `src-tauri/src/machine/mod.rs` (`PodmanMachineManager`) assumes WSL: `bring_up()` runs a WSL-install step, a machine-init step, a machine-start step with a `wsl --shutdown` retry ladder, and a rootless-socket activation step; `setup_steps()` lists all four. No macOS branch exists. Under `MIO_MOCK_BACKEND=1` every host-mutating call is gated, which is why the `light` e2e tier already passes on macOS (`.github/workflows/ci-macos.yml`).
- **Bundling config.** `src-tauri/tauri.conf.json` maps `binaries/podman` to resource `podman`; `src-tauri/tauri.macos.conf.json` nulls that mapping. Tauri resolves `externalBin` entries (Mutagen) by target triple. No code-signing, entitlements or notarization configuration exists anywhere in the repository.

## Proposed Model

### Bundle contents

The macOS bundle stages `podman`, `vfkit` and `gvproxy` flat into `src-tauri/binaries/podman`, mirroring the Windows layout, and Tauri copies the directory into the app's resources as `podman`. `vfkit` is the hypervisor helper behind Podman's default macOS machine provider; `gvproxy` provides the machine's user-mode networking. `podman-mac-helper` is not staged: it installs a root-owned Docker-socket symlink, which the app never needs because every call targets a named connection (`connection_name()` in `src-tauri/crates/process/src/podman.rs`).

### Fetching from the official installer

`fetch_podman()` gains a macOS branch that downloads the per-architecture `podman-installer-macos-<arch>.pkg` for the host architecture (the same host-architecture rule as `mutagen_target()` in `xtask/src/binaries.rs`), verifies a pinned SHA-256 per architecture, expands the package with `pkgutil --expand-full`, and installs the three binaries out of the expanded payload's `podman/bin` directory. `PODMAN_VERSION` stays shared between platforms, so one bump moves both. The manifest key stays `podman`, so `setup_worktree()` links a macOS worktree's bundle from a sibling only when the pinned version agrees.

### Runtime resolution

`init_podman_client()` in `src-tauri/crates/process/src/podman.rs` picks one client at startup. On macOS an installed `podman` wins and the bundled one is the fallback; Windows always runs the bundled one. The installed client is searched for on `PATH`, then in `/opt/podman/bin`, `/opt/homebrew/bin` and `/usr/local/bin`, because an app opened from Finder does not inherit the shell's `PATH`. The resolved absolute path also feeds the `ProxyCommand` string, which `ssh` and Mutagen run outside the app. An installed client runs without `CONTAINERS_HELPER_BINARY_DIR`, so it uses its own helpers. For the bundled client, `CONTAINERS_HELPER_BINARY_DIR` already tells Podman where to find `gvproxy`; the same variable is expected to cover `vfkit` (unverified, Open Question 5).

### Machine readiness without WSL

macOS needs no WSL step and no socket-activation step: `podman machine init` and `podman machine start` are the whole bring-up, and the connection is usable once `podman info` answers. `setup_steps()` and `bring_up()` in `src-tauri/src/machine/mod.rs` become per-OS: on macOS they run machine init, then machine start, with no `wsl` calls and no shutdown retry ladder. The `MachineManager` trait (`src-tauri/src/machine/types.rs`) and the mock gating stay as they are, so the scripted runner keeps backing the `light` tier.

### Dev and worktree tooling

`stage_podman()` in `xtask/src/dev.rs` copies the staged directory to `src-tauri/target/debug/podman` on macOS and checks the `podman` sentinel instead of `podman.exe`. The podman group in `asset_groups()` (`xtask/src/worktree.rs`) is added on macOS with sentinel `podman/podman`. `fetch_bundled_binaries()` calls `fetch_podman()` on macOS. `kill_stale_dev_processes()` stays Windows-only: macOS lets a running binary be overwritten, so a lingering `podman` or `vfkit` from `target/debug` does not block restaging.

### Bundling config

`src-tauri/tauri.macos.conf.json` stops nulling `binaries/podman` and keeps nulling `binaries/llama`.

## Technology Choices with Tradeoffs

### Source of the binaries: the official `.pkg`

- **Chosen:** the per-architecture `podman-installer-macos-<arch>.pkg` from the pinned Podman release. It is the only upstream asset that carries a version-matched `podman`, `vfkit` and `gvproxy` (spike).
- **Rejected: `podman-remote-release-darwin_<arch>.zip`.** Smaller (24 MB) and extractable with plain `tar`, but holds only `podman` and `podman-mac-helper`; `vfkit` and `gvproxy` would still need separate sourcing.
- **Rejected: download `vfkit` and `gvproxy` from their own repositories next to the zip.** Adds two more pinned versions and checksums to keep compatible with Podman 5.6.2; Podman releases test only the set the installer ships.
- **Rejected: require Homebrew or Podman Desktop (status quo).** An installed Podman is used when present, but requiring one depends on host-global state (`PATH`, a package manager the user may not have) and cannot be pinned, so a user's Podman version can drift from the one the app is tested against.

### Architecture handling: one package per host architecture

- **Chosen:** the arm64 or amd64 package matching the build host, as Mutagen does. Tauri builds one target per run, so each app bundle carries only its own architecture's binaries.
- **Rejected: the universal package (84 MB).** Doubles the engine payload in every bundle and only helps a `universal-apple-darwin` Tauri target, which the project does not build.

### Hypervisor provider: default `vfkit`

- **Chosen:** stage `vfkit` and run Podman's default macOS provider.
- **Rejected for now: also stage `krunkit` and the four libkrun dylibs.** They enable the libkrun provider (GPU passthrough) but add about 16 MB and are opt-in upstream; nothing in the app requests them. Revisit when local inference on macOS needs GPU access to containers (Open Question 2).

### Resolution mechanism: resource directory plus `CONTAINERS_HELPER_BINARY_DIR`

- **Chosen:** reuse the Windows mechanism: a flat `podman` resource directory and the existing environment variable. One code path, already exercised by the Windows build.
- **Rejected: ship the three binaries as Tauri `externalBin` entries.** Tauri appends the target triple to each name (`vfkit-aarch64-apple-darwin`), but Podman looks the helpers up by their exact names.
- **Rejected: prepend the directory to `PATH`.** Affects every child process of the app, including `ssh` and Mutagen, and bypasses the per-call environment `podman_command()` already builds.

### Extraction: `pkgutil --expand-full`

- **Chosen:** shell out to `pkgutil`, which ships with macOS and is the only host that fetches the macOS bundle (the fetch is per-host, as for Mutagen).
- **Rejected: parse the xar and cpio layers in Rust.** Works on every host (the spike script does it in 60 lines of Python) but adds a parser to `xtask` for a case with no cross-staging need.
- **Rejected: `tar`.** bsdtar reads xar, but the component package's payload is a nested gzip cpio that needs a second pass; `pkgutil` does both.

### Client choice: installed first, bundled as fallback

- **Chosen:** prefer an installed `podman`. The user's client matches the version that created their `podman-machine-default`, and bundling only has to serve users who have none.
- **Cost:** the installed version is not pinned and is not checked, so the app can meet a Podman it was never tested against.
- **Rejected: bundled first, as on Windows.** A pinned client would drive a machine that a different installed version owns.

### Machine isolation: keep the default machine

- **Chosen:** the bundled client targets the same `podman-machine-default` connection as the system Podman and as the Windows build, with `MIO_PODMAN_MACHINE` and `PODMAN_CONNECTION` still overriding it for e2e (`mio-tests`). Parity keeps the machine-readiness code path single-sourced.
- **Rejected: an app-private Podman data directory (separate XDG paths).** Gives per-user isolation from a system Podman of a different version, but duplicates the multi-gigabyte machine image and diverges from Windows. A real cost either way: the default machine is host-global state, so real-infra macOS specs would be pinned to the host-locked tier (`e2e/AGENTS.md`) and serialised against every other real Podman run, exactly as on Windows today (Open Question 3).

### Signing: defer

- **Chosen:** copy the upstream-signed binaries unchanged and add no signing or entitlements configuration in this feature, since the repository has none today and CI builds are unsigned.
- **Rejected: add signing and notarization here.** `vfkit` needs the `com.apple.security.virtualization` entitlement, and re-signing the app bundle with a project identity would strip the upstream entitlement unless the entitlements file is supplied for the nested binary. That is a release-engineering feature of its own (Open Question 4).

## Validation

[spike/01_pkg-contents.md](spike/01_pkg-contents.md) (2026-11-28, Windows host, inspection only) confirmed that the zip lacks `vfkit` and `gvproxy`, that the arm64 `.pkg` carries `podman`, `vfkit`, `krunkit`, `gvproxy`, `podman-mac-helper` and four dylibs, and that the installer's post-install step only edits `PATH`. Not validated: running `vfkit` from the resource directory, code-signing state, and the amd64 and universal packages. A short spike on a Mac (expand the package, point `CONTAINERS_HELPER_BINARY_DIR` at the three binaries, run `podman machine init` and `start`, then `podman info`) would clear Open Questions 4 and 5 before any code is written.

## Open Questions

1. **Machine readiness scope.** Resolved: yes, included. Was: is the macOS bring-up (machine init and start without WSL, in `src-tauri/src/machine/mod.rs`) part of this feature? Recommendation: yes, minimally; without it the bundled client cannot be exercised end to end, and the current manager calls `wsl --status` on macOS. The alternative is a separate feature with bundling landing first against a hand-created machine.
2. **krunkit and libkrun in the bundle.** Recommendation: omit until local inference on macOS needs GPU-backed containers.
3. **Machine isolation from a user's own Podman.** Recommendation: keep the shared default machine for parity with Windows; revisit if a version clash between a system Podman and the bundled 5.6.2 shows up in practice.
4. **Signing and notarization.** Recommendation: defer to its own feature. What must be proven first on a Mac: whether Tauri's bundle signing preserves the upstream signature and entitlements of resource binaries, and whether hardened-runtime notarization accepts an unmodified `vfkit`.
5. **Helper lookup from the resource directory.** Does `vfkit` resolve through `CONTAINERS_HELPER_BINARY_DIR` as `gvproxy` does on Windows? If not, the fallback is a `containers.conf` helper-binaries entry written by the app, which changes the Runtime resolution section.
6. **CI cost.** Keeping `binaries/podman` in the macOS bundle makes `tauri-build` require the staged directory, so `.github/workflows/ci-macos.yml` must fetch a 58 MB package each run unless the staged directory is cached by `PODMAN_VERSION`. Recommendation: cache.
7. **Missing staged directory.** Resolved: an installed Podman is preferred, so an unstaged bundle matters only when none is installed. Was: should a dev build with no staged `podman` directory fall back to the system `podman` on macOS (friendlier for contributors with Homebrew Podman) instead of failing as the Windows build does? Recommendation: fall back, by setting the resource directory only when `podman/podman` exists.

## Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| `tar: This does not look like a tar archive` when listing a `.pkg` | A macOS installer package is a xar archive holding a gzip-compressed cpio payload; Windows bsdtar reads neither layer | On macOS run `pkgutil --expand-full`; on other hosts use `docs/features/macos-bundled-podman/spike/list_pkg_payload.py` for inspection |
| `podman machine start` on macOS cannot find `vfkit` or `gvproxy` | The staged directory is missing a helper, or `CONTAINERS_HELPER_BINARY_DIR` is not set on the call | Stage all three binaries and keep the variable set in both `podman_command()` and `podman_command_std()` in `src-tauri/crates/process/src/podman.rs` |
| Bundled Podman launches `podman.exe` path and fails with "No such file or directory" on macOS | `podman_command()`, `podman_command_std()` and `podman_literal_path()` hardcode the `.exe` suffix | Build the name with `std::env::consts::EXE_SUFFIX` in all three functions |
| The bundled client is never used on a development Mac | An installed `podman` wins in `init_podman_client()`; the `resolved podman` line in `mio.log` names the client in use | Test the fallback on a Mac without Podman in `PATH` or the three searched directories |
| `cargo tauri build` on macOS fails with a missing resource path | `src-tauri/tauri.conf.json` maps `binaries/podman`, and `src-tauri/tauri.macos.conf.json` no longer nulls it, but `xtask` did not stage the directory | Run `cargo xtask dev --setup` (or `fetch_bundled_binaries()`) first, and cache the directory in `.github/workflows/ci-macos.yml` |
| `bring_up()` reports a WSL failure on macOS | `PodmanMachineManager` always runs the WSL-install step and the `wsl --shutdown` retry ladder | Select the step list per OS in `setup_steps()` and `bring_up()` (`src-tauri/src/machine/mod.rs`) |
| `vfkit` refuses to start a VM from a signed app bundle | Re-signing replaced the upstream signature and dropped the `com.apple.security.virtualization` entitlement | Sign the nested `vfkit` with an entitlements file that grants the virtualization entitlement; resolve under Open Question 4 |
