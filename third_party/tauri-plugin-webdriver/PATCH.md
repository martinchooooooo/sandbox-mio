# tauri-plugin-webdriver 0.1.2, patched

Vendored from crates.io (MIT, see LICENSE) and wired in by `[patch.crates-io]` in `src-tauri/Cargo.toml`.
Only the `webdriver` Cargo feature pulls it in, and only the macOS e2e run enables that feature.

## Why

Upstream lists WebDriver handles from `AppHandle::webview_windows()`, which holds only webviews that fill
their whole window. The app builds a bare `Window` and hosts its UI in child webviews
(`create_main_window`, `Window::add_child`), so upstream finds no window and every session fails with
`no such window`.

## Changes (macOS only; Linux and Windows code paths are untouched)

- `src/server/mod.rs`: handles come from `AppHandle::webviews()`, sorted, and a `close_window` helper
  closes a webview. Non-macOS builds keep the original `webview_windows()` code.
- `src/server/handlers/window.rs`: handle listing, switching and closing go through those helpers.
- `src/platform/mod.rs`, `src/platform/macos.rs`: the macOS executor holds a `Webview` instead of a
  `WebviewWindow`; window-level calls (rect, maximize, minimize, fullscreen) go through `Webview::window()`.
- `src/platform/macos.rs`: `execute/sync` and `execute/async` run through `callAsyncJavaScript`, which waits
  for a returned promise as WebDriver requires. Upstream's `evaluateJavaScript` fails every such script with
  `JavaScript execution returned a result of an unsupported type`.
- `Cargo.toml`: enables tauri's `unstable` feature, which gates `Manager::webviews`, and the
  `WKContentWorld` binding.

Drop this directory and the `[patch]` entry once upstream drives child webviews.
