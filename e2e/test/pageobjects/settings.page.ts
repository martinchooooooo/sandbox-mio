import AppPage, { type Element } from "./app.page.js";
import { COMMAND } from "../../lib/timeouts.js";

export type ThemeChoice = "light" | "dark" | "system";

// Selectors are data-attribute based (src/routes/settings/+page.svelte, src/lib/settings/,
// src/lib/models/RuntimeSteps.svelte) so this page object never depends on CSS classes or copy.
class SettingsPage extends AppPage {
  get engineGroup(): Element {
    return $("[data-active-engine]");
  }

  // Only the engine tuning fields and the runtime checklist sit behind a "For those who know"
  // disclosure, closed by default on every page visit; `data-advanced-section` scopes its root so
  // the trigger can be found without depending on copy.
  get tuningTrigger(): Element {
    return $("[data-advanced-section='tuning'] button");
  }

  async #expand(trigger: Element): Promise<void> {
    const btn = await trigger;
    if ((await btn.getAttribute("data-state")) === "open") return;
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
  }

  get savedMarker(): Element {
    return $("[data-saved]");
  }

  get resetPodmanMachineButton(): Element {
    return $("[data-reset-podman-machine]");
  }

  get resetPodmanMachineConfirmButton(): Element {
    return $("[data-reset-podman-machine-confirm]");
  }

  get resetPodmanMachineDoneMarker(): Element {
    return $("[data-reset-podman-machine-done]");
  }

  async open(timeout = COMMAND): Promise<void> {
    await this.showPage("/settings", timeout);
    await (await this.engineGroup).waitForDisplayed({ timeout });
  }

  async activeEngine(): Promise<string> {
    return (await (await this.engineGroup).getAttribute("data-active-engine")) ?? "";
  }

  /** Every engine choice saves on click, so a following `save()` waits for the "Saved" note. */
  async selectEngine(engine: "llama" | "foundry"): Promise<void> {
    const btn = await $(`[data-engine='${engine}']`);
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
  }

  async stepTitles(): Promise<string[]> {
    await this.#expand(this.tuningTrigger);
    const titles = await $$("[data-step-id] [data-step-title]");
    const texts: string[] = [];
    for (const t of titles) texts.push((await t.getText()).trim());
    return texts;
  }

  /** The page has no Save button: the preceding change already wrote, and this waits for the confirmation. */
  async save(): Promise<void> {
    await (await this.savedMarker).waitForDisplayed({ timeout: COMMAND });
  }

  async chooseTheme(theme: ThemeChoice): Promise<void> {
    const btn = await $(`[data-theme-choice='${theme}']`);
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
  }

  async selectedTheme(): Promise<string | null> {
    for (const theme of ["light", "dark", "system"] as const) {
      const btn = await $(`[data-theme-choice='${theme}']`);
      if ((await btn.getAttribute("data-selected")) === "true") return theme;
    }
    return null;
  }

  /** Switching language reloads the page, so wait on the new locale's own button being selected. */
  async chooseLocale(locale: string): Promise<void> {
    const btn = await $(`[data-locale-choice='${locale}']`);
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
    await browser.waitUntil(
      async () => (await $(`[data-locale-choice='${locale}']`).getAttribute("data-selected").catch(() => null)) === "true",
      { timeout: COMMAND, timeoutMsg: `Language "${locale}" never became the selected choice.` },
    );
  }

  async selectedLocale(): Promise<string | null> {
    for (const btn of await $$("[data-locale-choice]")) {
      if ((await btn.getAttribute("data-selected")) === "true") return btn.getAttribute("data-locale-choice");
    }
    return null;
  }

  /** Switches the "delete hello-world" option on or off, then clicks "Show the tour". */
  async restartOnboarding(deleteFirstSandbox: boolean): Promise<void> {
    const toggle = await $("[data-restart-onboarding-delete-sandbox]");
    await toggle.waitForClickable({ timeout: COMMAND });
    if (((await toggle.getAttribute("data-state")) === "checked") !== deleteFirstSandbox) await toggle.click();
    const btn = await $("[data-settings-restart-onboarding]");
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
  }

  /** Repairing deletes every sandbox, so the button only opens a confirmation dialog. */
  async resetPodmanMachine(): Promise<void> {
    const btn = await this.resetPodmanMachineButton;
    await btn.waitForClickable({ timeout: COMMAND });
    await btn.click();
    const confirm = await this.resetPodmanMachineConfirmButton;
    await confirm.waitForClickable({ timeout: COMMAND });
    await confirm.click();
    await (await this.resetPodmanMachineDoneMarker).waitForDisplayed({ timeout: COMMAND });
  }
}

export default new SettingsPage();
