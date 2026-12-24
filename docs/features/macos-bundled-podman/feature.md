---
type: feature
title: "macos-bundled-podman"
description: "Bundle the Podman client, vfkit and gvproxy into the macOS app, use them when no Podman is installed, and let the app bring up a Podman machine on macOS without WSL."
status: in-progress
depends_on: [xtask-hardening]
architecture: [docs/architecture/providers.md, docs/architecture/transport.md]
---

# macos-bundled-podman

Bundle the Podman client, vfkit and gvproxy into the macOS app, use them when no Podman is installed, and let the app bring up a Podman machine on macOS without WSL.

Status note: implemented from [01_ideas.md](01_ideas.md) without a build plan: client resolution, the macOS fetch and staging, the bundle configuration and the bring-up without WSL. All of it was written on a Windows host. Remaining: run it on a Mac, with and without an installed Podman (Open Questions 4 and 5 in [01_ideas.md](01_ideas.md)), then signing and notarization.
