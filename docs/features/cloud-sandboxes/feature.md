---
type: feature
title: "cloud-sandboxes"
description: "Create, prepare and delete remote sandbox hosts from inside the app, starting with DigitalOcean through OAuth, cloud-init and an app-owned SSH key."
status: idea
architecture: [docs/architecture/remote.md]
depends_on: [remote-sync, proxy-remote-deploy]
---

# cloud-sandboxes

Create, prepare and delete remote sandbox hosts from inside the app, starting with DigitalOcean through OAuth, cloud-init and an app-owned SSH key.

## Status note

Ideation rewritten on 2026-11-28: in-app setup for non-technical users replaced perpetual free tiers as the deciding goal, so DigitalOcean replaced Google Cloud and Oracle Cloud as the first provider. A real-host deploy spike on a hand-made Droplet is proposed and not yet run.
