---
type: improvements
title: "Cloud Sandboxes: Deferred Improvements"
feature: cloud-sandboxes
---
# Cloud Sandboxes: Deferred Improvements

Work noticed while planning [01_ideas.md](01_ideas.md) that is worthwhile but out of scope for the DigitalOcean-first build.

## OVHcloud Public Cloud provider

An `OvhProvider` behind the `CloudProvider` trait (`src-tauri/src/cloud/types.rs`) would create hourly Public Cloud instances with cloud-init. Deferred because the OVHcloud API signs every request with an application secret that must stay secret, and the first Public Cloud project appears to be created only in OVHcloud's console. The service-account OAuth2 path in OVHcloud's docs was not read and may remove the first obstacle.

## exe.dev provider

An `ExeDevProvider` would drive `ssh exe.dev new`, `ssh exe.dev rm` and `ssh exe.dev ssh-key add --vm=<vm>` through the process layer instead of HTTP. Deferred until a manual test shows whether `podman --connection` reaches the remote Podman socket through exe.dev's SSH proxy, and whether the `exeuntu` image runs systemd for lingering and `podman.socket`.

## Google Cloud and Oracle Cloud providers

The earlier design of this feature (`01_ideas.md` as of commit `f11be30`) chose Google Cloud's `e2-micro` and Oracle Cloud's Ampere A1 for their perpetual free tiers. Deferred because both need console work before the app can act, and Oracle's A1 is aarch64, so every mise tool a sandbox installs needs an aarch64 build.

## OS keychain for every app secret

[01_ideas.md](01_ideas.md) moves provider tokens into the OS keychain while credential bundles (`src-tauri/src/credentials/mod.rs`) and sidecar secret values (`src-tauri/src/proxy/store.rs`) stay as plain files. Moving every secret would make the storage posture consistent. Deferred because the other stores hold large directory snapshots or many small files that do not fit keychain entries.

## Provider-created machine as the e2e remote target

The `standard` tier's remote specs run against `mio-tests-remote`, a WSL machine (`docs/features/proxy-remote-deploy/04_improvements.md`). A harness option creating a short-lived DigitalOcean machine per `heavy` run would exercise a real distribution. Deferred because each run would bill a real account and needs a stored token on the test host.
