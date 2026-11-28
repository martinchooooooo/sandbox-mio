import { getSettings, setSettings, type AppSettings } from "$lib/api/app";
import { parseError } from "$lib/errors";

const SAVED_VISIBLE_MS = 2000;

// Each write waits for the previous one: two overlapping read-merge-writes (an engine click while a
// tuning field's change is in flight) would otherwise both read the old file and the later drop the earlier.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Merges `patch` onto a fresh read of the settings file. `set_settings` replaces the whole file,
 * and an omitted field comes back as its serde default, which would silently un-onboard the user.
 * The re-read keeps a write from reverting a field another part of the app changed since the page loaded.
 */
export function updateSettings(patch: Partial<AppSettings>): Promise<void> {
    const write = queue.then(async () => {
        const current = await getSettings();
        await setSettings({ ...current, ...patch });
    });
    queue = write.catch(() => undefined);
    return write;
}

/** Write state for one group of controls: the brief "Saved" note and the failure text. */
export function createSettingsSaver() {
    let saved = $state(false);
    let error = $state("");
    let timer: ReturnType<typeof setTimeout> | undefined;

    return {
        get saved() { return saved; },
        get error() { return error; },
        /** Shows `message` as this group's failure without writing, for input rejected before a save. */
        reject(message: string) {
            clearTimeout(timer);
            saved = false;
            error = message;
        },
        async save(patch: Partial<AppSettings>): Promise<boolean> {
            // Hide the previous note first, so "Saved" only ever confirms the write in flight.
            clearTimeout(timer);
            saved = false;
            error = "";
            try {
                await updateSettings(patch);
            } catch (e) {
                error = parseError(e).message;
                return false;
            }
            saved = true;
            timer = setTimeout(() => (saved = false), SAVED_VISIBLE_MS);
            return true;
        },
    };
}
