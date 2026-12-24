import assert from "node:assert";

import ProjectsPage from "../../pageobjects/projects.page.js";
import sandboxView from "../../pageobjects/sandbox-view.page.js";
import { configureMock, mockCalls, useMockControl } from "../../../lib/mock.js";
import { MISE_BASE_IMAGE } from "../../../lib/podman-machine.js";
import { COMMAND } from "../../../lib/timeouts.js";

// LIGHT spec: deleting a deployed sandbox whose remote work is not synced asks a second question, and
// discards nothing until it is answered. The guard is the real `destroy` in
// src-tauri/src/services/sandbox.rs; only `podman ps` and `mutagen sync list` are scripted.
describe("Deleting a sandbox with unsynced remote work (mock backend)", function () {
  this.timeout(60000);

  useMockControl();

  const name = `e2e-unsynced-${Date.now()}`;
  const row = ProjectsPage.row(name);

  beforeEach(async () => {
    await configureMock("podman.ps", {
      kind: "return-value",
      stdout: JSON.stringify([
        {
          Id: "unsynced-container-id",
          Names: [name],
          State: "running",
          Labels: { "sandbox-mio.workspace": `/tmp/${name}` },
          Image: MISE_BASE_IMAGE,
        },
      ]),
    });
    await configureMock("mutagen.sync-list", {
      kind: "return-value",
      stdout: JSON.stringify([
        { name, alpha: { host: "" }, beta: { host: "remote-box" }, status: "watching", conflicts: [{ root: "notes.md" }] },
      ]),
    });
    await ProjectsPage.open();
    await ProjectsPage.ensurePodmanReady();
    await row.waitForDisplayed();
    await row.waitForSyncStatus("conflict", 15000);
    await row.openWorkspace();
    await sandboxView.destroy(name);
    await (await sandboxView.discardDialog).waitForDisplayed({
      timeout: COMMAND,
      timeoutMsg: "Deleting a sandbox with unsynced work did not ask before discarding it.",
    });
    assert.deepStrictEqual(await mockCalls("podman.rm"), [], "A container was removed before the user answered.");
  });

  it("keeps the sandbox when the question is cancelled", async () => {
    await sandboxView.answerDiscard(false);
    // Unlocked again once the refused delete has fully settled.
    await (await sandboxView.stopButton).waitForEnabled({ timeout: COMMAND });
    assert.strictEqual(await sandboxView.sandboxInView(), name, "Cancelling left the sandbox's view.");
    assert.deepStrictEqual(await mockCalls("podman.rm"), [], "Cancelling still removed a container.");
  });

  it("deletes the sandbox once the user chooses to discard", async () => {
    await sandboxView.answerDiscard(true);
    await (await $("main[data-home]")).waitForExist({ timeout: COMMAND, timeoutMsg: "The confirmed delete did not end on Home." });
    assert((await mockCalls("podman.rm")).length > 0, "The confirmed delete removed no container.");
  });
});
