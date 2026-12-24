import { getLocale } from "$lib/paraglide/runtime.js";

/**
 * Locale for formatting dates and numbers: the app language, in the user's own regional variant
 * when the system has one (`en` becomes `en-GB` on a British system, which orders dates differently).
 */
export function formatLocale(): string {
    const active = getLocale();
    return navigator.languages.find((tag) => tag.split("-")[0] === active) ?? active;
}
