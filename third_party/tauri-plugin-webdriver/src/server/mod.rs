use std::net::SocketAddr;
use std::sync::Arc;

use tauri::{AppHandle, Manager, Runtime};
use tokio::runtime::Runtime as TokioRuntime;
use tokio::sync::RwLock;

pub mod handlers;
pub mod response;
pub mod router;

use crate::platform::{create_executor, PlatformExecutor};
use crate::server::response::WebDriverErrorResponse;
use crate::webdriver::SessionManager;

/// Shared state for the `WebDriver` server
pub struct AppState<R: Runtime> {
    pub app: AppHandle<R>,
    pub sessions: RwLock<SessionManager>,
}

impl<R: Runtime + 'static> AppState<R> {
    pub fn new(app: AppHandle<R>) -> Self {
        Self {
            app,
            sessions: RwLock::new(SessionManager::new()),
        }
    }

    /// Get a platform executor for a specific window by label
    #[cfg(not(target_os = "macos"))]
    pub fn get_executor_for_window(
        &self,
        window_label: &str,
    ) -> Result<Arc<dyn PlatformExecutor>, WebDriverErrorResponse> {
        self.app
            .webview_windows()
            .get(window_label)
            .cloned()
            .map(|window| create_executor(window))
            .ok_or_else(WebDriverErrorResponse::no_such_window)
    }

    /// Get all window labels
    #[cfg(not(target_os = "macos"))]
    pub fn get_window_labels(&self) -> Vec<String> {
        self.app.webview_windows().keys().cloned().collect()
    }

    /// Close a window by label
    #[cfg(not(target_os = "macos"))]
    pub fn close_window(&self, label: &str) -> tauri::Result<()> {
        match self.app.webview_windows().get(label) {
            Some(window) => window.close(),
            None => Ok(()),
        }
    }

    // sandbox-mio patch: on macOS a "window" handle is any webview, child webviews included. The app
    // builds a bare `Window` and hosts its UI in child webviews (`Window::add_child`), which
    // `webview_windows()` never lists, so upstream finds no window to attach to.
    /// Get a platform executor for a specific webview by label
    #[cfg(target_os = "macos")]
    pub fn get_executor_for_window(
        &self,
        window_label: &str,
    ) -> Result<Arc<dyn PlatformExecutor>, WebDriverErrorResponse> {
        self.app
            .webviews()
            .get(window_label)
            .cloned()
            .map(|webview| create_executor(webview))
            .ok_or_else(WebDriverErrorResponse::no_such_window)
    }

    /// Get all webview labels, sorted so the first handle is the same on every run
    #[cfg(target_os = "macos")]
    pub fn get_window_labels(&self) -> Vec<String> {
        let mut labels: Vec<String> = self.app.webviews().keys().cloned().collect();
        labels.sort();
        labels
    }

    /// Close a webview by label
    #[cfg(target_os = "macos")]
    pub fn close_window(&self, label: &str) -> tauri::Result<()> {
        match self.app.webviews().get(label) {
            Some(webview) => webview.close(),
            None => Ok(()),
        }
    }
}

/// Start the `WebDriver` HTTP server on the specified port
pub fn start<R: Runtime + 'static>(app: AppHandle<R>, port: u16) {
    std::thread::spawn(move || {
        let rt = TokioRuntime::new().expect("Failed to create Tokio runtime");

        rt.block_on(async {
            let state = Arc::new(AppState::new(app));
            let router = router::create_router(state);

            let addr = SocketAddr::from(([127, 0, 0, 1], port));

            tracing::info!("WebDriver server listening on http://{}", addr);

            let listener = tokio::net::TcpListener::bind(addr)
                .await
                .expect("Failed to bind to address");

            axum::serve(listener, router).await.expect("Server error");
        });
    });
}
