/// Local inference engine: either bundled llama-server or installed Foundry Local.
#[derive(serde::Serialize, serde::Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "lowercase")]
pub enum EngineKind {
    Llama,
    Foundry,
}

impl Default for EngineKind {
    fn default() -> Self {
        EngineKind::Llama
    }
}

/// Errors loading or saving app settings.
#[derive(Debug, thiserror::Error)]
pub enum SettingsError {
    #[error("settings io error: {0}")]
    Io(String),
    #[error("settings parse error: {0}")]
    Parse(String),
}

/// App-global settings persisted at `<app_config>/settings.json`. Only app-wide state besides
/// workspace-scoped `.mio/` files.
#[derive(serde::Serialize, serde::Deserialize, Clone, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    /// Which local inference engine to use.
    pub inference_engine: EngineKind,
    /// Llama-specific: GPU layer offload count; `None` = auto-detect.
    pub llama_gpu_layers: Option<u32>,
    /// Llama-specific: context window size; `None` = `DEFAULT_LLAMA_CTX_SIZE` in `inference/llama.rs`.
    pub llama_ctx_size: Option<u32>,
    /// Whether the user has finished the welcome/onboarding flow. Absent from a settings file
    /// written before the feature, so an existing install deserializes as not yet onboarded.
    pub onboarding_completed: bool,
    /// Unix milliseconds of the first launch, the zero point of the first-run milestones; absent
    /// until the first onboarding launch records it (`docs/features/fastest-time-to-wow/02_dev.md`, Phase H).
    pub first_opened_at_ms: Option<u64>,
    /// Per-sandbox override of the native chat's learning mode (sandbox name to on or off). A
    /// sandbox with no entry follows the frontend's default (`docs/features/chat-agent-anatomy/02_dev.md`).
    pub chat_learning_mode: std::collections::BTreeMap<String, bool>,
}

/// One field-level edit to [`AppSettings`], applied by `settings::update` under the store lock.
/// A change list rather than a partial struct: it tells "clear" from "leave alone" and can touch
/// one key of `chat_learning_mode` (`docs/features/settings-atomic-writes/02_dev.md`).
///
/// A new settings field is writable only through a variant plus an `apply` arm, mirrored in the
/// `SettingsChange` union in `src/lib/api/app.ts`.
#[derive(serde::Deserialize, Clone, Debug, PartialEq, Eq)]
#[serde(tag = "kind", content = "value", rename_all = "camelCase")]
pub enum SettingsChange {
    /// Sets the inference engine.
    InferenceEngine(EngineKind),
    /// Sets GPU layers; `None` clears them (auto-detect).
    LlamaGpuLayers(Option<u32>),
    /// Sets the context size; `None` clears it (engine default).
    LlamaCtxSize(Option<u32>),
    /// Sets the onboarding-completed flag.
    OnboardingCompleted(bool),
    /// Sets or clears the first-launch clock; restarting onboarding clears it.
    FirstOpenedAtMs(Option<u64>),
    /// Sets the first-launch clock only when it is absent, so concurrent first launches keep one winner.
    FirstOpenedAtMsIfUnset(u64),
    /// Sets one sandbox's learning-mode override; `None` removes the entry.
    #[serde(rename_all = "camelCase")]
    ChatLearningMode { sandbox: String, on: Option<bool> },
}

impl AppSettings {
    /// Applies one change in place.
    pub fn apply(&mut self, change: SettingsChange) {
        match change {
            SettingsChange::InferenceEngine(engine) => self.inference_engine = engine,
            SettingsChange::LlamaGpuLayers(layers) => self.llama_gpu_layers = layers,
            SettingsChange::LlamaCtxSize(size) => self.llama_ctx_size = size,
            SettingsChange::OnboardingCompleted(done) => self.onboarding_completed = done,
            SettingsChange::FirstOpenedAtMs(at) => self.first_opened_at_ms = at,
            SettingsChange::FirstOpenedAtMsIfUnset(at) => {
                self.first_opened_at_ms.get_or_insert(at);
            }
            SettingsChange::ChatLearningMode { sandbox, on } => match on {
                Some(on) => {
                    self.chat_learning_mode.insert(sandbox, on);
                }
                None => {
                    self.chat_learning_mode.remove(&sandbox);
                }
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_and_tuning_changes_set_and_clear() {
        let mut s = AppSettings::default();
        s.apply(SettingsChange::InferenceEngine(EngineKind::Foundry));
        s.apply(SettingsChange::LlamaGpuLayers(Some(20)));
        s.apply(SettingsChange::LlamaCtxSize(Some(8192)));
        assert_eq!(s.inference_engine, EngineKind::Foundry);
        assert_eq!((s.llama_gpu_layers, s.llama_ctx_size), (Some(20), Some(8192)));
        s.apply(SettingsChange::LlamaGpuLayers(None));
        s.apply(SettingsChange::LlamaCtxSize(None));
        assert_eq!((s.llama_gpu_layers, s.llama_ctx_size), (None, None));
    }

    #[test]
    fn onboarding_flag_and_clock_set_and_clear() {
        let mut s = AppSettings::default();
        s.apply(SettingsChange::OnboardingCompleted(true));
        s.apply(SettingsChange::FirstOpenedAtMs(Some(5)));
        assert!(s.onboarding_completed);
        assert_eq!(s.first_opened_at_ms, Some(5));
        s.apply(SettingsChange::OnboardingCompleted(false));
        s.apply(SettingsChange::FirstOpenedAtMs(None));
        assert!(!s.onboarding_completed);
        assert_eq!(s.first_opened_at_ms, None);
    }

    #[test]
    fn clock_if_unset_sets_only_when_absent() {
        let mut s = AppSettings::default();
        s.apply(SettingsChange::FirstOpenedAtMsIfUnset(10));
        assert_eq!(s.first_opened_at_ms, Some(10));
        s.apply(SettingsChange::FirstOpenedAtMsIfUnset(20));
        assert_eq!(s.first_opened_at_ms, Some(10));
    }

    #[test]
    fn learning_mode_sets_one_key_and_removes_it() {
        let mut s = AppSettings::default();
        let change = |sandbox: &str, on| SettingsChange::ChatLearningMode { sandbox: sandbox.into(), on };
        s.apply(change("a", Some(true)));
        s.apply(change("b", Some(false)));
        assert_eq!(s.chat_learning_mode.get("a"), Some(&true));
        assert_eq!(s.chat_learning_mode.get("b"), Some(&false));
        s.apply(change("a", None));
        assert!(!s.chat_learning_mode.contains_key("a"));
        assert_eq!(s.chat_learning_mode.get("b"), Some(&false));
    }

    #[test]
    fn deserializes_the_frontend_wire_shape() {
        let json = r#"[
            {"kind":"llamaCtxSize","value":null},
            {"kind":"inferenceEngine","value":"foundry"},
            {"kind":"chatLearningMode","value":{"sandbox":"x","on":true}},
            {"kind":"firstOpenedAtMsIfUnset","value":7}
        ]"#;
        let changes: Vec<SettingsChange> = serde_json::from_str(json).unwrap();
        assert_eq!(changes[0], SettingsChange::LlamaCtxSize(None));
        assert_eq!(changes[1], SettingsChange::InferenceEngine(EngineKind::Foundry));
        assert_eq!(changes[2], SettingsChange::ChatLearningMode { sandbox: "x".into(), on: Some(true) });
        assert_eq!(changes[3], SettingsChange::FirstOpenedAtMsIfUnset(7));
    }
}
