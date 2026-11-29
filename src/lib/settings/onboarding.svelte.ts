import { getSettings, updateSettings } from "$lib/api/app";

// `undefined` = not loaded yet, distinct from `false` = loaded and incomplete, so the layout can
// hold the chrome decision until the first `get_settings` resolves.
let completed = $state<boolean | undefined>(undefined);
let fetched = false;

export function onboardingCompleted(): boolean | undefined { return completed; }

export async function ensureOnboardingState(): Promise<void> {
    if (fetched) return;
    fetched = true;
    try {
        completed = (await getSettings()).onboardingCompleted;
    } catch {
        fetched = false;
    }
}

export async function completeOnboarding(): Promise<void> {
    await updateSettings([{ kind: "onboardingCompleted", value: true }]);
    completed = true;
    fetched = true;
}

/**
 * Debug affordance: returns the app to a first launch, including the first-run milestone clock.
 * It deliberately keeps the Podman machine, base image and downloaded models
 * (docs/features/welcome-onboarding/01_ideas.md).
 */
export async function restartOnboarding(): Promise<void> {
    await updateSettings([
        { kind: "onboardingCompleted", value: false },
        { kind: "firstOpenedAtMs", value: null },
    ]);
    // A reload drops the in-memory setup jobs and handoff, as a language change does.
    window.location.assign("/");
}
