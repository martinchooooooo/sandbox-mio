// Copy reused across several pages of this chapter, so a wording change happens in one place.
import { m } from "$lib/paraglide/messages.js";
import { getLocale } from "$lib/paraglide/runtime.js";
import type { Look, Mark } from "$lib/story-stage";

export interface Maker extends Look {
    name: string;
    models: string[];
}

export interface Harness extends Mark {
    name: string;
    /** The one maker whose brains this harness accepts; the story never pairs it with any other. */
    onlyFrom?: string;
}

export const question = () => m.onboarding_board_question().split("\n");
export const steps = () => [
    m.onboarding_board_step_1(),
    m.onboarding_board_step_2(),
    m.onboarding_board_step_3(),
];
export const myFiles = () => [
    m.onboarding_board_folder_photos(),
    m.onboarding_board_folder_documents(),
    m.onboarding_board_folder_music(),
    m.onboarding_board_folder_taxes(),
];
export const boxFiles = () => [
    m.onboarding_board_folder_project(),
    m.onboarding_board_folder_notes(),
    m.onboarding_board_folder_drafts(),
    m.onboarding_board_folder_scratch(),
];
/** The one folder shared into the sandbox; also what the agent builds there. */
export const shared = () => m.onboarding_board_folder_website();

// Real product names go out of date quickly, so they live only here; the pages lay out whatever
// is listed. `fill` and `folds` echo each maker's logo: the only brand colours in the story.
export const MAKERS: Maker[] = [
    { name: "Anthropic", fill: "#d97757", models: ["Opus", "Fable"] },
    { name: "OpenAI", fill: "#111111", models: ["Astra", "Luna"] },
    { name: "Google", fill: "#ffffff", folds: ["#4285f4", "#ea4335", "#fbbc05", "#34a853"], models: ["Gemini Pro", "Gemini Flash"] },
    { name: "Meta", fill: "#0866ff", models: ["Muse"] },
    { name: "DeepSeek", fill: "#4d6bfe", models: ["DeepSeek V4"] },
    { name: "Mistral", fill: "#fa520f", models: ["Mistral Large"] },
    { name: "Alibaba", fill: "#615ced", models: ["Qwen"] },
    { name: "NVIDIA", fill: "#76b900", models: ["Nemotron"] },
];

// Monogram badges stand in for the real logos, which are not redrawn.
export const HARNESSES: Harness[] = [
    { name: "Claude Code", fill: "#d97757", mark: "CC", onlyFrom: "Anthropic" },
    { name: "Codex", fill: "#111111", mark: "Cx" },
    { name: "GitHub Copilot", fill: "#8250df", mark: "GH" },
    { name: "OpenCode", fill: "#ffffff", mark: "OC" },
    { name: "Pi", fill: "#14b8a6", mark: "π" },
];

/** The harness tied to one maker, and an open one to contrast it with. */
export const TIED = HARNESSES.find((h) => h.onlyFrom)!;
export const OPEN = HARNESSES.filter((h) => !h.onlyFrom).at(-1)!;

/** ['a', 'b', 'c'] -> 'a, b and c' in the active locale, for writing the lists above into body text. */
export const andList = (xs: string[]) => {
    const locale = getLocale();
    // British English, so the list has no comma before "and".
    return new Intl.ListFormat(locale === "en" ? "en-GB" : locale, { style: "long", type: "conjunction" }).format(xs);
};
