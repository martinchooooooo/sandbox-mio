//! `package`: stages the bundled binaries and builds the release bundle for this host (NSIS
//! on Windows, `.app` and `.dmg` on macOS, `.deb` and AppImage on Linux).

use std::{env, path::PathBuf};

use crate::binaries::fetch_bundled_binaries;
use crate::exec::run;
use crate::paths::root_dir;

/// `--config` merge patch that stops `tauri build` from running `pnpm build` itself.
const PREBUILT_FRONTEND_CONFIG: &str = r#"{"build":{"beforeBuildCommand":null}}"#;

pub(crate) fn package(prebuilt_frontend: bool) {
    // Bundling copies from src-tauri/binaries at build time (unlike `dev`, which needs
    // `stage_*` to mirror them into target/debug); make sure they're present first.
    fetch_bundled_binaries();
    let mut args = vec!["tauri", "build"];
    if prebuilt_frontend {
        args.extend(["--config", PREBUILT_FRONTEND_CONFIG]);
    }
    // Tauri fails after bundling when `createUpdaterArtifacts` is on and there is no key. Not on macOS:
    // it builds no updater artifacts, and the flag would drop the app's ad-hoc signature.
    if !cfg!(target_os = "macos") && !has_updater_key() {
        println!("TAURI_SIGNING_PRIVATE_KEY is not set: building without an updater signature");
        args.push("--no-sign");
    }
    run(root_dir(), "pnpm", &args);
    if cfg!(target_os = "macos") {
        check_macos_agent_bundle();
        check_macos_signature();
    }
}

/// Empty counts as unset: GitHub Actions passes a missing secret as an empty string.
fn has_updater_key() -> bool {
    env::var_os("TAURI_SIGNING_PRIVATE_KEY").is_some_and(|key| !key.is_empty())
}

/// Fails the packaging when Mutagen could not find its agent bundle beside itself in the `.app`.
/// Dev and e2e builds cannot show that: there, sidecar and resources share `target/debug`.
fn check_macos_agent_bundle() {
    let agents = macos_app().join("Contents/MacOS/mutagen-agents.tar.gz");
    assert!(agents.is_file(), "Mutagen's agent bundle does not resolve at {}", agents.display());
}

/// Fails the packaging on a broken signature, which Gatekeeper reports to whoever downloads the app as
/// "damaged", with no way to open it.
fn check_macos_signature() {
    run(root_dir(), "codesign", &["--verify", "--deep", "--strict", &macos_app().to_string_lossy()]);
}

fn macos_app() -> PathBuf {
    root_dir().join("src-tauri/target/release/bundle/macos/sandbox-mio.app")
}
