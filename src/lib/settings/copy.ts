// Copy for the Settings page. Technical names stay out of visible text and appear only under
// "For those who know". Everything is a getter or function so it can become a Paraglide call unchanged.
// TODO(i18n): every string in this file, once the running page is approved.
import type { Locale } from "$lib/paraglide/runtime.js";

/** Each language in its own name, so a user can find theirs whatever the current language is. Not translated. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
    en: "English",
    de: "Deutsch",
    ru: "Русский",
};

export const THEME_NAMES = {
    get light() { return "Light"; },
    get dark() { return "Dark"; },
    get system() { return "Match my computer"; },
} as const;

export const PAGE = {
    get intro() { return "Choose how the app looks, how Models run, and fix things if they go wrong. Changes save as you make them."; },
    get forThoseWhoKnow() { return "For those who know"; },
    get saved() { return "Saved"; },
} as const;

export const APPEARANCE = {
    get title() { return "How it looks"; },
    get description() { return "Pick the colours and the language you like best."; },
} as const;

export const ENGINE = {
    get title() { return "How Models run on this computer"; },
    get description() { return "Models need an engine to run. The built-in one works on almost every computer."; },
    get builtInTitle() { return "Built in"; },
    get builtInDetail() { return "Works on almost every computer."; },
    get foundryDetail() { return "Can use the AI chip in newer Copilot+ PCs."; },
    get installed() { return "Installed"; },
    get install() { return "Install"; },
    get installing() { return "Installing…"; },
    get unavailable() { return "Not available on this computer"; },
    get checking() { return "Checking…"; },
    get engineExplainerTitle() { return "What is an engine?"; },
    get engineExplainerBody() { return "A Model is a big file of learned patterns. The engine is the program that reads it and writes the answers. Without one, the Model just sits on your disk."; },
    get builtInExplainerTitle() { return "The built-in engine"; },
    get builtInExplainerBody() { return "It comes with the app and needs nothing extra. It uses your graphics card when there is one, and your processor when there is not."; },
    get foundryExplainerTitle() { return "Microsoft Foundry Local"; },
    get foundryExplainerBody() { return "Made by Microsoft. On a Copilot+ PC it can run Models on the AI chip, which can be quicker and gentler on the battery. It has to be installed first."; },
    get tuningNote() { return "The built-in engine is llama.cpp with Vulkan. The other one is Microsoft Foundry Local."; },
    get installOutput() { return "Install output"; },
    get invalidNumber() { return "Enter a whole number of 0 or more, or leave the box empty to let the app decide."; },
} as const;

export const USAGE = {
    get title() { return "How hard your sandboxes worked"; },
    get description() { return "Memory and processor use over the last 7 days. Nothing leaves this computer unless you copy the report and send it."; },
    get empty() { return "No usage recorded yet. Usage is recorded while a sandbox runs."; },
    get poolName() { return "All sandboxes together"; },
    get copyReport() { return "Copy report"; },
    get reportCopied() { return "Report copied"; },
    get tableNote() { return "The Podman machine's figures count page cache as used."; },
    /** One plain line per sandbox, e.g. "hello-world: used up to 1.2 GB of its 4 GB; very busy for 12 minutes." */
    summary(name: string, peak: string, limit: string, minutesHigh: number, shared: boolean): string {
        const of = shared ? `of the ${limit} they share` : `of its ${limit}`;
        const busy = minutesHigh > 0 ? `; very busy for ${minutesHigh} ${minutesHigh === 1 ? "minute" : "minutes"}` : "";
        return `${name}: used up to ${peak} ${of}${busy}.`;
    },
} as const;

/** Column headers and the report's wording: support reads the copied text, so it keeps the technical terms. */
export const REPORT = {
    headers: [
        "Sandbox",
        "Engine",
        "Memory limit",
        "Peak",
        "95th percentile",
        "Minutes ≥ 90 %",
        "Mean CPU",
        "Minutes sampled",
    ],
    poolName: "Podman machine",
    title: "Sandbox resource usage, last 7 days",
} as const;

export const TROUBLESHOOTING = {
    get title() { return "Something not working?"; },
    get description() { return "Two things to try when sandboxes misbehave or you want a fresh start."; },
    get repairTitle() { return "Repair sandboxes"; },
    get repairQuestion() { return "Sandboxes won't start, or setting up failed?"; },
    get repairBody() { return "This removes the sandbox engine so it can be set up again from scratch. Every sandbox on this computer is deleted, including anything saved in it outside its project folder. The files in your project folders are kept."; },
    get repairButton() { return "Repair sandboxes…"; },
    get repairDone() { return "Repaired. Go to Home to set sandboxes up again."; },
    get dialogTitle() { return "Delete every sandbox and repair?"; },
    get dialogBody() { return "Every sandbox on this computer will be deleted, and the sandbox engine removed so it can be set up again. The files in your project folders are kept. This cannot be undone."; },
    get dialogConfirm() { return "Delete sandboxes and repair"; },
    get tourTitle() { return "See the welcome tour again"; },
    get tourBody() { return "Shows the first-run screens again, as on a fresh install. Downloaded Models stay."; },
    tourDeleteSandbox: (name: string) => `Also delete the ${name} sandbox, so the tour creates a fresh one`,
    get tourButton() { return "Show the tour"; },
    get technical() { return "Sandboxes live inside a Podman machine, which is a virtual machine (WSL2 on Windows). Repairing removes that machine and its WSL registration, which also clears a WSL import error; workspaces are host folders bind-mounted into the containers, so they survive. Containers already moved to a remote host are not touched. The tour resets the setup-completed flag and the first-run clock, and keeps the machine, the base image and downloaded Models."; },
} as const;
