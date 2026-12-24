//! `package`: stages the bundled binaries and builds the release bundle for this host (NSIS
//! on Windows, `.app` and `.dmg` on macOS, `.deb` and AppImage on Linux).

use crate::binaries::fetch_bundled_binaries;
use crate::exec::run;
use crate::paths::root_dir;

pub(crate) fn package() {
    // Bundling copies from src-tauri/binaries at build time (unlike `dev`, which needs
    // `stage_*` to mirror them into target/debug); make sure they're present first.
    fetch_bundled_binaries();
    run(root_dir(), "pnpm", &["tauri", "build"]);
    if cfg!(target_os = "macos") {
        check_macos_agent_bundle();
    }
}

/// Fails the packaging when Mutagen could not find its agent bundle beside itself in the `.app`.
/// Dev and e2e builds cannot show that: there, sidecar and resources share `target/debug`.
fn check_macos_agent_bundle() {
    let app = root_dir().join("src-tauri/target/release/bundle/macos/sandbox-mio.app");
    let agents = app.join("Contents/MacOS/mutagen-agents.tar.gz");
    assert!(agents.is_file(), "Mutagen's agent bundle does not resolve at {}", agents.display());
}
