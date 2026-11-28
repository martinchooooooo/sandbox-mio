import { getSettings, setSettings, type AppSettings } from "$lib/api/app";
import { parseError } from "$lib/errors";

const SAVED_VISIBLE_MS = 2000;

/**
 * Merges `patch` onto a fresh read of the settings file. `set_settings` replaces the whole file,
 * and an omitted field comes back as its serde default, which would silently un-onboard the user.
 * The re-read keeps a write from reverting a field another part of the app changed since the page loaded.
 */
export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
    const current = await getSettings();
    await setSettings({ ...current, ...patch });
}

/** Write state for one group of controls: the brief "Saved" note and the failure text. */
export function createSettingsSaver() {
    let saved = $state(false);
    let error = $state("");
    let timer: ReturnType<typeof setTimeout> | undefined;

    return {
        get saved() { return saved; },
        get error() { return error; },
        async save(patch: Partial<AppSettings>): Promise<boolean> {
            error = "";
            clearTimeout(timer);
            try {
                await updateSettings(patch);
            } catch (e) {
                saved = false;
                error = parseError(e).message;
                return false;
            }
            saved = true;
            timer = setTimeout(() => (saved = false), SAVED_VISIBLE_MS);
            return true;
        },
    };
}
