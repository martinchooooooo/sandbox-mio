import { invoke } from "@tauri-apps/api/core";
import type { Task } from "$lib/activity/types";
import type { EngineKind } from "$lib/models/types";

/** Mirrors Rust `settings::types::AppSettings`. Read-only here: writes go through `updateSettings`. */
export interface AppSettings {
    inferenceEngine: EngineKind;
    llamaGpuLayers: number | null;
    llamaCtxSize: number | null;
    onboardingCompleted: boolean;
    firstOpenedAtMs: number | null;
    /** Per-sandbox override of the native chat's learning mode. */
    chatLearningMode: Record<string, boolean>;
}

/**
 * One field-level edit, mirroring `SettingsChange` in `src-tauri/src/settings/types.rs`. A `null` value clears the field;
 * `firstOpenedAtMsIfUnset` leaves an already-recorded clock alone.
 */
export type SettingsChange =
    | { kind: "inferenceEngine"; value: EngineKind }
    | { kind: "llamaGpuLayers"; value: number | null }
    | { kind: "llamaCtxSize"; value: number | null }
    | { kind: "onboardingCompleted"; value: boolean }
    | { kind: "firstOpenedAtMs"; value: number | null }
    | { kind: "firstOpenedAtMsIfUnset"; value: number }
    | { kind: "chatLearningMode"; value: { sandbox: string; on: boolean | null } };

export function listTasks(): Promise<Task[]> {
    return invoke<Task[]>("list_tasks");
}

export function getSettings(): Promise<AppSettings> {
    return invoke<AppSettings>("get_settings");
}

/** Applies `changes` in order inside the backend's settings lock; resolves to the settings that resulted. */
export function updateSettings(changes: SettingsChange[]): Promise<AppSettings> {
    return invoke<AppSettings>("update_settings", { changes });
}

export function logMilestone(name: string, elapsedMs: number): Promise<void> {
    return invoke("log_milestone", { name, elapsedMs });
}
