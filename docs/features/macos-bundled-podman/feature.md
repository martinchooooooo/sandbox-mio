---
type: feature
title: "macos-bundled-podman"
description: "Bundle the Podman client, vfkit and gvproxy into the macOS app, as the Windows build does, and let the app bring up a Podman machine on macOS without WSL."
status: idea
depends_on: [xtask-hardening]
architecture: [docs/architecture/providers.md, docs/architecture/transport.md]
---

# macos-bundled-podman

Bundle the Podman client, vfkit and gvproxy into the macOS app, as the Windows build does, and let the app bring up a Podman machine on macOS without WSL.

Status note: only [01_ideas.md](01_ideas.md) exists. The bundle contents were confirmed from the release archives on a Windows host ([spike](spike/01_pkg-contents.md)); nothing has been run on macOS.
