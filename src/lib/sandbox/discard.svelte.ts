// The one question asked before unsynced remote work is discarded. `DiscardDialog.svelte`, mounted by
// the root layout, renders it. Never use `window.confirm` here: Tauri's dialog plugin makes it async,
// so its result is a promise that always reads as "yes".

let sandbox = $state("");
let open = $state(false);
let answer: ((discard: boolean) => void) | undefined;

/** Kept after the dialog closes, so its text does not change while it animates out. */
export function discardSandboxName(): string {
    return sandbox;
}

export function discardDialogOpen(): boolean {
    return open;
}

/** Resolves true only when the user chooses to discard; every other way out of the dialog is a no. */
export function confirmDiscard(name: string): Promise<boolean> {
    answerDiscard(false);
    sandbox = name;
    open = true;
    return new Promise((resolve) => (answer = resolve));
}

export function answerDiscard(discard: boolean): void {
    open = false;
    answer?.(discard);
    answer = undefined;
}
