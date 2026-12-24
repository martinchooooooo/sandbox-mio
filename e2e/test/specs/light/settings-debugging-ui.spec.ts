import assert from "node:assert";

import SettingsPage, { type ThemeChoice } from "../../pageobjects/settings.page.js";
import { invokeCmd } from "../../../lib/mock.js";
import { COMMAND, UI_SETTLE } from "../../../lib/timeouts.js";

const FIRST_SANDBOX = "hello-world";

/** Runs one cleanup step, logging rather than throwing so the steps after it still run. */
async function restore(what: string, step: () => Promise<void>): Promise<void> {
  try {
    await step();
  } catch (e) {
    console.warn(`[settings-debugging-ui] restoring the ${what} failed:`, e);
  }
}

async function sandboxNames(): Promise<string[]> {
  return (await invokeCmd<{ name: string }[]>("list_sandboxes")).map((p) => p.name);
}

// LIGHT spec for Settings → "Something not working?": proves reset_stuck_podman_machine round-trips
// against the real PodmanMachineManager, with `wsl --unregister` gated off under MIO_MOCK_BACKEND=1
// (run_host_wsl) to avoid nuking the dev's machine — that WSL path is covered by MachineManager::reset_stuck_machine's docs instead.
// It also covers the appearance card's theme and language choices.

describe("Settings — troubleshooting and appearance (no backend task)", function () {
  this.timeout(60000);

  it("resets the Podman machine and shows the done confirmation", async () => {
    await SettingsPage.goHome();
    await SettingsPage.open();
    await SettingsPage.resetPodmanMachine();
    assert(
      await (await SettingsPage.resetPodmanMachineDoneMarker).isDisplayed(),
      "Reset confirmation did not appear — reset_stuck_podman_machine did not resolve or the UI did not update.",
    );
  });

  it("marks the chosen theme and the chosen language as selected", async () => {
    await SettingsPage.goHome();
    await SettingsPage.open();
    const originalTheme = (await SettingsPage.selectedTheme()) as ThemeChoice | null;
    const originalLocale = await SettingsPage.selectedLocale();
    assert(originalTheme, "No theme choice is marked selected on a fresh Settings visit.");
    assert(originalLocale, "No language choice is marked selected on a fresh Settings visit.");
    try {
      const nextTheme: ThemeChoice = originalTheme === "dark" ? "light" : "dark";
      await SettingsPage.chooseTheme(nextTheme);
      assert.strictEqual(await SettingsPage.selectedTheme(), nextTheme, `Theme choice "${nextTheme}" was not marked selected.`);

      const nextLocale = originalLocale === "de" ? "en" : "de";
      await SettingsPage.chooseLocale(nextLocale);
      assert.strictEqual(await SettingsPage.selectedLocale(), nextLocale, `Language choice "${nextLocale}" was not marked selected.`);

      // The packaged macOS app loads from tauri://localhost, where WKWebView keeps no cookies.
      await browser.execute(() => {
        document.cookie = "PARAGLIDE_LOCALE=; path=/; max-age=0";
      });
      await browser.refresh();
      await $("[data-locale-choice]").waitForDisplayed({ timeout: COMMAND });
      assert.strictEqual(await SettingsPage.selectedLocale(), nextLocale, "The language choice did not survive a reload without cookies.");
    } finally {
      // Each restore runs on its own, so a failed theme restore cannot leave later specs in German.
      // The locale goes first: its reload can land mid-way through any other step.
      await restore("language", async () => {
        if ((await SettingsPage.selectedLocale()) !== originalLocale) await SettingsPage.chooseLocale(originalLocale);
      });
      await restore("theme", () => SettingsPage.chooseTheme(originalTheme));
    }
  });

  it("restarts onboarding and deletes hello-world only when the switch is on", async () => {
    await invokeCmd("create_sandbox", { name: FIRST_SANDBOX, proxy: false });
    try {
      await SettingsPage.goHome();
      await SettingsPage.open();
      await SettingsPage.restartOnboarding(false);
      await $("[data-welcome-step]").waitForDisplayed({ timeout: COMMAND });
      assert(
        (await sandboxNames()).includes(FIRST_SANDBOX),
        "hello-world was deleted although the restart's delete switch was off.",
      );

      // The restart cleared the completed flag; restore it so the nav chrome is back for the next steps.
      await invokeCmd("set_settings", { settings: { ...(await invokeCmd<object>("get_settings")), onboardingCompleted: true } });
      await browser.refresh();
      await SettingsPage.goHome();
      await SettingsPage.open();
      await SettingsPage.restartOnboarding(true);
      await $("[data-welcome-step]").waitForDisplayed({ timeout: COMMAND });
      await browser.waitUntil(async () => !(await sandboxNames()).includes(FIRST_SANDBOX), {
        timeout: UI_SETTLE,
        timeoutMsg: "hello-world survived a restart with the delete switch on.",
      });
    } finally {
      await invokeCmd("destroy_sandbox", { name: FIRST_SANDBOX, force: true }).catch(() => undefined);
      // Other specs depend on the nav chrome that a completed onboarding unlocks.
      await invokeCmd("set_settings", { settings: { ...(await invokeCmd<object>("get_settings")), onboardingCompleted: true } });
      await browser.refresh();
    }
  });
});
