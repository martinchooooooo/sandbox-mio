---
type: ideas
title: "Cloud Sandboxes"
feature: cloud-sandboxes
---
# Cloud Sandboxes

This document covers creating, preparing and deleting remote sandbox hosts from inside Sandbox-mio, so a non-technical user can run sandboxes in the cloud without visiting a provider's console beyond signing up and adding a payment method. DigitalOcean is the first provider; OVHcloud and exe.dev are recorded as later providers behind the same seam. The remote deploy pipeline itself already exists (`docs/architecture/remote.md`, backend in `src-tauri/src/backends/mod.rs` and `src-tauri/src/services/sandbox.rs`), but it has only ever run against `mio-tests-remote`, a second WSL Podman machine, and today a remote host can only be registered from a terminal. This rewrite replaces the earlier Google Cloud and Oracle Cloud design, which chose providers for their perpetual free tiers; in-app setup for non-technical users is now the deciding goal, and the earlier providers move to `04_improvements.md`.

## Current State

- **Host registry.** A remote host is a Podman system connection and nothing else (`docs/architecture/remote.md`). `hosts::list`, `hosts::add`, `hosts::prepare` and `hosts::provision` in `src-tauri/src/backends/hosts.rs` wrap `podman system connection list/add`, an SSH-run `sudo loginctl enable-linger` plus `systemctl --user enable --now podman.socket`, and a guided sequence of key generation, preparation, registration and `podman info` verification. `connection_info` in the same file re-reads the SSH endpoint on every call.
- **Host commands.** `list_sandbox_hosts`, `add_sandbox_host`, `prepare_sandbox_host` and `provision_sandbox_host` live in `src-tauri/src/commands/hosts.rs`. Only `listSandboxHosts` has a frontend wrapper (`src/lib/api/hosts.ts`); the other three have no caller in `src/`. No command removes a host.
- **Deploy preflight.** `plan_deploy` in `src-tauri/src/backends/mod.rs` requires an SSH-reachable connection; `check_remote_podman` in `src-tauri/src/backends/hosts.rs` requires Podman 4.0 or newer with the netavark network backend.
- **Deploy picker.** `src/lib/remote/RemoteManager.svelte` offers the names from `hostsList()` (`src/lib/sandbox/state.svelte.ts`) and calls `deploySandbox` (`src/lib/api/deploy.ts`). With no hosts registered the user has no way forward inside the app.
- **SSH keys.** `ensure_key` in `src-tauri/src/ssh/identity.rs` generates an ed25519 key with `ssh-keygen`. Per-sandbox keys live under `sandbox_key_dir` (`src-tauri/src/paths.rs`); no app-owned key exists for reaching hosts.
- **Long-running work.** `activity::scope` and `activity::step_progress_channel` in `src-tauri/src/activity/mod.rs` report multi-step tasks to the activity center.
- **HTTP.** `reqwest` and `sha2` are already dependencies of `src-tauri/Cargo.toml`, and `tauri-plugin-opener` can open the system browser.
- **Secret storage.** Every secret today is a plain file under the app-data root: credential bundles (`store_dir` in `src-tauri/src/credentials/mod.rs`) and sidecar secret values (`secrets_dir` in `src-tauri/src/proxy/store.rs`). No OS keychain integration exists.
- **Test seams.** The light tier swaps subsystems for in-memory mocks under `MIO_MOCK_BACKEND=1`; process calls go through the scripted runner in `src-tauri/crates/mockctl/`. An HTTP client is not a process call, so a cloud provider needs its own mock seam.
- **Navigation.** App-level pages are entries in the `AppSidebar.svelte` item list (`src/lib/workspace/AppSidebar.svelte`) plus a route directory under `src/routes/`.

## User Journey

1. The user creates a DigitalOcean account and adds a payment method on DigitalOcean's site. This is the only provider-console step.
2. On the Cloud page, the user clicks "Connect DigitalOcean"; the system browser opens DigitalOcean's consent screen, the user clicks Authorize, and the browser hands control back to the app.
3. The user clicks "Create cloud machine", sees the size, region and monthly price, and confirms. One activity-center task reports creation, preparation and registration.
4. The new machine appears in the deploy picker in `src/lib/remote/RemoteManager.svelte`; deploy, sync, terminal and undeploy work as they do today.
5. The user deletes the machine from the Cloud page, which stops billing.

## Provider Connection (OAuth)

A new backend module `src-tauri/src/cloud/` owns provider accounts. Connecting DigitalOcean runs the OAuth 2.0 authorization-code flow with PKCE (`S256`) as a public client: the app binds a loopback listener on `127.0.0.1` with an ephemeral port, opens the authorize URL with `tauri-plugin-opener`, receives the code on the listener, and exchanges the code plus `code_verifier` for an access token and a refresh token. DigitalOcean's docs state that public clients "have no client secret", that loopback redirect URIs "match on any port", and that a public client's access token "expires in one hour" while each refresh token works "exactly once". The refresh token is therefore rewritten on every refresh, and a lost refresh token means reconnecting.

## Token Storage

Provider tokens can spend the user's money, so they are stored in the OS keychain (Windows Credential Manager on the Windows-first target) through a new `src-tauri/src/cloud/secrets.rs`, not as files under the app-data root. Only the refresh token is persisted; the access token lives in memory.

## Machine Lifecycle

A `CloudProvider` trait in `src-tauri/src/cloud/types.rs` holds the provider-neutral operations: connect, disconnect, list sizes and regions with prices, create a machine from an SSH public key and a cloud-init document, read a machine's status and public IPv4, list machines the app created, and delete a machine. `DigitalOceanProvider` in `src-tauri/src/cloud/digitalocean.rs` implements the trait over `reqwest` against the DigitalOcean v2 REST API, and `MockCloudProvider` implements the trait in memory for the light tier. A service function in `src-tauri/src/services/` sequences one activity task:

1. Ensure the app-owned host key and register the key's public half on the provider account.
2. Create the machine with that key, the cloud-init document and the app's tag.
3. Poll the provider until the machine is active with a public IPv4.
4. Poll over SSH until `cloud-init status --wait` reports done, then read the machine user's uid.
5. Register the Podman connection with `hosts::add` and verify it with `podman info`, the same verification `hosts::provision` runs.

A failure after step 2 deletes the machine, so a half-made machine never keeps billing.

## Host Preparation (cloud-init)

The app renders one cloud-init document per machine from a template in `src-tauri/resources/`. The document creates a non-root `mio` user holding the app's public key with passwordless sudo, installs `podman`, `netavark` and `aardvark-dns`, enables lingering for `mio`, and starts `mio`'s `podman.socket`. Cloud-init replaces `hosts::prepare` for provider-created machines; `hosts::prepare` stays for bring-your-own servers.

## Host Identity Key

One app-owned ed25519 key, at a new `cloud_key_dir` in `src-tauri/src/paths.rs`, reaches every provider-created machine. The key lives under the app-data root, so `MIO_APP_DATA_DIR` isolates the key per worktree, and the user never sees or copies the key.

## Host Records

Which machines the app created is derived, never persisted, matching the overview's "derivable state is never persisted" rule (`docs/architecture/overview.md`). Every machine carries a provider tag naming Sandbox-mio, and its Podman connection is named after the provider and the machine (for example `do-<machine>`), so the Cloud page joins provider listings to `podman system connection list` by name. A Podman connection with no matching tagged machine is a bring-your-own host.

## Cloud Page

A new `src/routes/cloud/+page.svelte` with an `AppSidebar.svelte` entry lists connected providers and their machines (size, region, uptime, monthly price, which sandboxes are deployed there), with Connect, Create machine and Delete machine actions. Frontend wrappers go in a new `src/lib/api/cloud.ts`. The deploy picker in `src/lib/remote/RemoteManager.svelte` gains a "Create cloud machine" shortcut when no host exists.

## Cost Guardrails

- Creation shows the monthly price from the provider's size listing before the user confirms.
- The Cloud page shows each machine's uptime and flags a machine with no deployed sandbox.
- Undeploying the last sandbox from a provider-created machine offers to delete the machine.
- Deleting a provider-created host always deletes the cloud machine; a powered-off DigitalOcean Droplet is still billed, so the app offers no "stop" action.

## Host Removal

A new `remove_host` on `SandboxBackend` (`src-tauri/src/backends/types.rs`) runs `podman system connection remove`. SSH aliases belong to sandboxes, not hosts, and are cleaned up when a sandbox is destroyed (`cleanup_host_state` in `src-tauri/src/services/sandbox.rs`), so host removal touches no alias. Host removal is refused while any sandbox is deployed to the connection, because the connection is the only route to undeploy that sandbox.

## Bring-Your-Own Server

An "Advanced: use my own server" form on the Cloud page drives the existing `provision_sandbox_host` (`src-tauri/src/commands/hosts.rs`) for users who already run a Linux server. The form shows the app's public key and the one command to authorize the key, because `ssh` reads passwords from the TTY and the app cannot drive `ssh-copy-id`.

## Later Providers

- **OVHcloud Public Cloud** fits the `CloudProvider` trait (hourly instances with cloud-init), but its API signs every request with an application secret the docs say "**must** be kept secret", which a shipped desktop binary cannot do, and the first Public Cloud project appears to be created only in OVHcloud's console.
- **exe.dev** is driven entirely over SSH (`ssh exe.dev new`, `ssh exe.dev rm`, `ssh exe.dev ssh-key add --vm=<vm>`), but every connection passes through exe.dev's SSH proxy, and whether Podman's socket forwarding survives that proxy is untested.

Both are recorded in `04_improvements.md`.

## Technology Choices with Tradeoffs

### First provider: DigitalOcean (chosen) vs OVHcloud vs exe.dev vs Google Cloud and Oracle Cloud

Chosen: DigitalOcean, because it is the only candidate where a desktop app can obtain API access through a browser consent click with no shipped secret, create a machine with an SSH key and cloud-init in one REST call, and delete the machine in another.

- **OVHcloud Public Cloud**: rejected for the first provider because the application secret must stay secret and the first project needs the console. An OVHcloud VPS is cheaper (about $4.54 a month for 2 vCPU and 4 GB) but is bought as a monthly product and starts with an emailed temporary password, which defeats in-app creation.
- **exe.dev**: rejected for the first provider because sign-up and SSH key registration are unfamiliar to non-technical users, and SSH traffic goes through a proxy whose forwarding support is undocumented.
- **Google Cloud and Oracle Cloud** (the earlier design): rejected because each needs console work before the app can act (a Google service-account JSON key; an Oracle RSA API signing key with four identifiers), Google offers no OAuth flow for a desktop app without project-specific client verification, and Oracle has no Rust SDK. Their perpetual free tiers do not outweigh the console steps for the target user.

### Account access: OAuth with PKCE as a public client (chosen) vs a pasted personal access token vs a hosted broker

- **Pasted personal access token**: rejected as the main path because the user must find the API page, choose scopes and copy a long-lived secret, which is the console visit this feature removes. A long-lived token is also more damaging if leaked than a one-hour access token.
- **Hosted broker holding a client secret**: rejected because Sandbox-mio has no backend service, and PKCE makes a secret unnecessary.

### OAuth redirect: loopback listener on an ephemeral port (chosen) vs a custom URI scheme vs copy-paste of the code

- **Custom URI scheme through `tauri-plugin-deep-link`**: rejected because scheme registration is a per-install Windows registry entry, which is host-global state that cannot be isolated per worktree, and a second running app instance can steal the callback.
- **Copy-paste of the authorization code**: rejected because the user would handle a token-like string, which is the friction this feature removes.
- The loopback listener binds an ephemeral port, so the flow stays per-worktree isolatable.

### Host preparation: cloud-init at creation (chosen) vs SSH-run `hosts::prepare` after boot vs a prebuilt machine image

- **SSH-run `hosts::prepare` after boot**: rejected for provider-created machines because the image ships without Podman, so an install step would be needed over SSH anyway, and cloud-init does every step before first login with no extra round trips.
- **A prebuilt snapshot image with Podman installed**: rejected because snapshots are per account and per region, cost storage, and go stale as the distribution updates.

### Machine user: a non-root `mio` user with rootless Podman (chosen) vs root with rootful Podman

- **Root with rootful Podman** (a Droplet's default login): rejected because the remote pipeline assumes a rootless socket under `/run/user/<uid>` and rootless container isolation, and switching would fork the remote behaviour from the local machine's.

### Token storage: OS keychain (chosen) vs a plain file under the app-data root vs `tauri-plugin-stronghold`

- **Plain file**: rejected because a provider token can create billable machines, which is a larger blast radius than any secret the app stores today.
- **`tauri-plugin-stronghold`**: rejected because Stronghold needs its own password or key-derivation secret, which either prompts the user or sits next to the vault on disk.
- The keychain entry is per OS user, which is host-global state; the keychain service name therefore includes a value derived from `MIO_APP_DATA_DIR` so e2e worktrees never share an entry.

### Provider API client: hand-written `reqwest` calls (chosen) vs a community DigitalOcean crate vs a client generated from DigitalOcean's OpenAPI document

- **Community crate**: rejected because the feature needs only eight endpoints (OAuth token, account keys, sizes, regions, droplets create, list, get and delete), and an unofficial crate adds a maintenance risk larger than the code it saves.
- **Generated client**: rejected because DigitalOcean's full OpenAPI document generates far more code than eight endpoints need.

### Host records: derived from provider tags and connection names (chosen) vs a local manifest file

- **Local manifest** (the earlier design's `remotes/manifest.json`): rejected because a manifest drifts when a machine is deleted in the provider console, while the provider listing is always current. The cost is one provider API call per Cloud page load.

### Test seam: a `CloudProvider` trait with an in-memory mock (chosen) vs an HTTP-level fake server

- **HTTP-level fake server**: rejected because the light tier already swaps subsystems at trait boundaries under `MIO_MOCK_BACKEND=1`, and a fake server would bind a port and duplicate DigitalOcean's response shapes. A machine created by the mock still needs a reachable Podman connection for deploy, so mock-created machines stop at the Cloud page in the light tier.

## Validation

Desk research only, performed 2026-11-27; no spike has run yet.

- DigitalOcean's OAuth reference (`docs.digitalocean.com/reference/api/oauth/`) confirmed public clients with PKCE `S256`, Dynamic Client Registration with `token_endpoint_auth_method` set to `none` and no `client_secret` in the response, loopback redirect URIs matching any port, granular scopes chosen on the consent screen when `scope` is omitted, one-hour public-client access tokens, single-use refresh tokens, and a revoke endpoint.
- OVHcloud's API docs confirmed the `POST /auth/credential` flow returning a `consumerKey` and a `validationUrl`, and that the application secret "**must** be kept secret". The docs found describe Public Cloud project creation only through the console.
- exe.dev's docs confirmed SSH-driven VM management, VM-scoped key registration, a default egress policy of `all`, and that Docker (not Podman) ships in the `exeuntu` image; the docs do not state the distribution, architecture, systemd support or SSH forwarding support.

Proposed spike before `02_dev.md`, recorded under `spike/` once run:

1. **Real-host deploy on a hand-made Droplet.** Create an Ubuntu 24.04 Droplet with 4 GB of RAM from the console with the planned cloud-init document, register the connection with `podman system connection add`, and deploy a sandbox with one mise tool from `cargo xtask dev`. Risks to clear: `check_remote_podman` accepts the host; the base image builds on the remote; `reproduce_remote` installs the tool; sync, terminal, policy apply, undeploy and destroy all work. This step also closes the real-host gap in `docs/features/proxy-remote-deploy/04_improvements.md`.
2. **OAuth round trip.** Register a public client through Dynamic Client Registration, run the PKCE flow against a loopback listener from a throwaway binary, and create and delete one Droplet with the token. Risk to clear: whether a newly verified DigitalOcean account can create a Droplet immediately.

## Open Questions

Grouped by what each question waits on; `02_dev.md` resolves each question by name.

### Recommendation recorded, awaiting confirmation

- **Requested scopes.** Should the authorize request name a fixed minimal scope set (droplet create, read and delete, SSH key create and read, sizes and regions read), or omit `scope` and let the user choose on the consent screen? Recommendation: a fixed minimal set, because a non-technical user cannot judge granular scopes.
- **Machine per sandbox or shared machine.** Should deploying create a dedicated machine per sandbox, or should sandboxes share machines the user creates explicitly? Recommendation: shared machines created explicitly on the Cloud page, with the deploy picker shortcut, because one machine per sandbox multiplies cost and creation time.
- **Size and region choice.** Should creation offer a fixed default (4 GB, region nearest the user) with no choice, a short curated list, or the provider's full listing? Recommendation: a short curated list with one preselected default.

### Undecided

- **Personal access token fallback.** Should the Cloud page also accept a pasted personal access token for users whose browser flow fails? Undecided.
- **Idle machine policy.** Should an idle machine only be flagged, trigger a notification after a threshold, or be deleted automatically? Undecided.
- **cloud-init document for bring-your-own servers.** Should the Advanced form also offer the cloud-init document as a copyable setup script for servers the user creates elsewhere? Undecided.

### Needs the spike or DigitalOcean's answer

- **OAuth client registration model.** Should the project register one public client through Dynamic Client Registration and ship its `client_id`, or should each install register its own client at first connect? Recommendation: ship one `client_id`, so the consent screen shows one consistent app name and no `registration_access_token` must be stored per install; confirm that DigitalOcean permits a dynamically registered client to be shared across installs.
- **New-account limits.** Does DigitalOcean restrict how many Droplets a new account can create before verification, and how should the app surface that limit? Unknown until the spike.

## Common Gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| DigitalOcean emails a root password and the app's key cannot log in | A Droplet created without `ssh_keys` falls back to password login | Register the app-owned key on the account first and pass its ID in the Droplet create request |
| Reconnecting DigitalOcean is required after an app crash during a token refresh | A DigitalOcean refresh token works exactly once, and the replacement was not persisted before the crash | Write the new refresh token to the OS keychain before using the new access token |
| API calls fail with HTTP 401 about an hour after connecting | Public-client access tokens expire after one hour | Refresh the access token on 401 or before `expires_in` elapses, in `src-tauri/src/cloud/digitalocean.rs` |
| `podman info` on the new connection fails with "command not found" or a missing socket | SSH became reachable before cloud-init finished installing Podman and starting `podman.socket` | Wait for `cloud-init status --wait` over SSH before registering the connection |
| `plan_deploy` refuses a new machine with "its network backend is ..., and the egress boundary needs netavark" | The distribution's Podman package was installed without netavark | Install `netavark` and `aardvark-dns` explicitly in the cloud-init template in `src-tauri/resources/` |
| The Podman connection points at `/run/user/1000` but the socket is elsewhere | The `mio` user's uid is not guaranteed to be 1000 | Read the uid with `id -u` over SSH after cloud-init finishes and build the connection URL from the uid |
| A machine keeps billing after the user clicked Stop in the DigitalOcean console | A powered-off Droplet is still billed | Delete the machine from the Cloud page; the app offers no stop action |
| SSH to a new machine fails with a host key mismatch | A new Droplet reused a public IPv4 that an earlier, deleted machine had in `known_hosts` | Remove the IP's `known_hosts` entry when the app deletes a machine |
