---
type: feature
title: "settings-atomic-writes"
description: "Make every write to settings.json an atomic, field-level change applied by the backend, so concurrent writers across the app can no longer overwrite each other's settings."
status: implemented
depends_on: [settings-ux]
---

# settings-atomic-writes

Make every write to settings.json an atomic, field-level change applied by the backend, so concurrent writers across the app can no longer overwrite each other's settings.

## Status note

Implemented per [02_dev.md](02_dev.md): the `update_settings` command applies typed field changes under a lock and saves by temp-file rename, and the frontend's whole-file write wrapper is gone. The full light tier, including the new `settings-concurrency` spec, passes.
