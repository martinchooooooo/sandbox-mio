---
type: spike
title: "Spike 01: What the Podman macOS Release Assets Contain"
feature: macos-bundled-podman
---
# Spike 01: What the Podman macOS Release Assets Contain

Date: 2026-11-28. Host: Windows 11 (no macOS available), so only the downloaded archives were inspected; nothing was executed. Release inspected: Podman `v5.6.2`, the version pinned as `PODMAN_VERSION` in `xtask/src/binaries.rs`. Script: [list_pkg_payload.py](list_pkg_payload.py).

## Risks that cleared

| Risk | Result |
|---|---|
| The remote-client zip carries every helper the macOS machine needs | Cleared negatively. `podman-remote-release-darwin_arm64.zip` (24 MB) holds only `podman` (41 MB) and `podman-mac-helper` (6 MB). It has no `gvproxy` and no `vfkit` |
| The full installer carries the helpers | Confirmed for arm64. `podman-installer-macos-arm64.pkg` (58 MB) payload holds `podman`, `vfkit` (37.6 MB), `krunkit` (2.6 MB), `gvproxy` (23 MB), `podman-mac-helper`, and four libkrun-related dylibs under `lib/` (`libkrun-efi`, `libepoxy`, `libMoltenVK`, `libvirglrenderer`) |
| The package is extractable without macOS tooling | Partly. The payload is a gzip-compressed odc cpio inside a xar archive. Windows `tar` rejected the package with `tar: This does not look like a tar archive`; `list_pkg_payload.py` parses both layers. On macOS `pkgutil --expand-full` is the expected extractor (not run) |
| The installer's post-install step does something the app must replicate | Cleared. The only post-install action is writing `/opt/podman/bin` into `/etc/paths.d/podman-pkg`; the app resolves binaries by its own path instead |

## Published digests (GitHub release API, `v5.6.2`)

| Asset | SHA-256 |
|---|---|
| `podman-installer-macos-arm64.pkg` | `bf45bea14045881732fc58ff49a472a40c922ad557279a0fb5497db6ebf57a1b` |
| `podman-installer-macos-amd64.pkg` | `a927e8396fa2cc8962eafc3dc853b2dae27d8661806d4ed3fbeefc1bc4e415f6` |
| `podman-installer-macos-universal.pkg` | `0640ac3ac9351f76360ada0bf8bce905c13f68f1d212fb593a686e133064b7ce` |

## Not validated

- Whether `vfkit` starts a machine VM when launched from a directory named by `CONTAINERS_HELPER_BINARY_DIR` rather than `/opt/podman/bin`.
- Whether the binaries are code-signed, by whom, and which entitlements `vfkit` carries (`com.apple.security.virtualization` is expected).
- The contents of the universal package. The amd64 package was inspected on 2026-12-24 and lists the same files as arm64.
