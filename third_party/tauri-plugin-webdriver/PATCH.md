# tauri-plugin-webdriver 0.1.2, patched

Vendored from crates.io (MIT, see LICENSE) and wired in by `[patch.crates-io]` in `src-tauri/Cargo.toml`.
Only the `webdriver` Cargo feature pulls it in, and only the macOS e2e run enables that feature.

## Why

Upstream lists WebDriver handles from `AppHandle::webview_windows()`, which holds only webviews that fill
their whole window. The app builds a bare `Window` and hosts its UI in child webviews
(`create_main_window`, `Window::add_child`), so upstream finds no window and every session fails with
`no such window`.

## Changes

The plugin is used only on macOS. The changes to the shared request handlers (`handlers/actions.rs`,
`handlers/script.rs`, `response.rs`, `webdriver/element.rs`) still compile into every platform; the rest is
macOS-only code or gated to macOS.

- `src/server/mod.rs`: handles come from `AppHandle::webviews()`, sorted, and a `close_window` helper
  closes a webview. Non-macOS builds keep the original `webview_windows()` code.
- `src/server/handlers/window.rs`: handle listing, switching and closing go through those helpers.
- `src/platform/mod.rs`, `src/platform/macos.rs`: the macOS executor holds a `Webview` instead of a
  `WebviewWindow`; window-level calls (rect, maximize, minimize, fullscreen) go through `Webview::window()`.
- `src/platform/macos.rs`: `execute/sync` and `execute/async` run through `callAsyncJavaScript`, which waits
  for a returned promise as WebDriver requires. Upstream's `evaluateJavaScript` fails every such script with
  `JavaScript execution returned a result of an unsupported type`.
- `src/platform/macos.rs`, `src/server/handlers/script.rs`, `src/webdriver/element.rs`: a script may return an
  element or a list of them, which become element references registered with the session, as WebdriverIO's
  `parentElement()` needs. Elements nested in a plain object are not converted.
- `src/platform/macos.rs`, `src/server/response.rs`: a failed script reports its own exception text, and a stale
  element gets the `stale element reference` code, on which WebdriverIO looks the element up again. Upstream
  reports both as `A JavaScript exception occurred`.
- `src/platform/macos.rs`: `refresh` returns once the new page has loaded, and `element/click` focuses the field
  it lands in, as a real press does.
- `src/server/handlers/actions.rs`, `src/platform/macos.rs`: a pointer move honours its `origin` and reaches the
  webview as a native mouse event, so `:hover` applies. Upstream moves to the viewport's top-left corner and
  dispatches a scripted `mousemove`.
- `Cargo.toml`: enables tauri's `unstable` feature, which gates `Manager::webviews`, and the
  `WKContentWorld` and AppKit event bindings.

Drop this directory and the `[patch]` entry once upstream drives child webviews.
