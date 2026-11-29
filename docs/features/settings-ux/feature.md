---
type: feature
title: "settings-ux"
description: "Rework the Settings page into the plain-language, card-based style of the redesigned dashboard, Models page and onboarding, so a non-technical user can understand and change every setting it shows."
status: implemented
depends_on: [local-models-ux, workspace-ux, welcome-onboarding, desktop-app-feel]
---

# settings-ux

Rework the Settings page into the plain-language, card-based style of the redesigned dashboard, Models page and onboarding, so a non-technical user can understand and change every setting it shows.

## Status note

Implemented per [02_dev.md](02_dev.md), all four phases: the copy module and save helper (Phase A), the page rework (Phase B), the e2e updates (Phase C) and the Paraglide move (Phase D, after approval of the running page). No phase is deferred. Frontend-only: no new Tauri command, Rust change or host-global state, so no architecture document changed.
