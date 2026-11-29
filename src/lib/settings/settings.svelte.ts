import { updateSettings, type SettingsChange } from "$lib/api/app";
import { parseError } from "$lib/errors";

const SAVED_VISIBLE_MS = 2000;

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
        async save(...changes: SettingsChange[]): Promise<boolean> {
            // Hide the previous note first, so "Saved" only ever confirms the write in flight.
            clearTimeout(timer);
            saved = false;
            error = "";
            try {
                await updateSettings(changes);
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
