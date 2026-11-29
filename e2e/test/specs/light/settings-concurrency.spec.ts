import assert from "node:assert";

import { invokeCmd } from "../../../lib/mock.js";

// LIGHT spec: update_settings changes fired at once all land. The old frontend pattern (read the
// file, change one field, write it all back) lost one of two overlapping writes
// (docs/features/settings-atomic-writes/02_dev.md). No mock backend is involved: settings are real
// files relocated per worktree. No useMockControl() because the spec installs no overrides.

interface Settings {
  inferenceEngine: string;
  llamaCtxSize: number | null;
  onboardingCompleted: boolean;
  firstOpenedAtMs: number | null;
  chatLearningMode: Record<string, boolean>;
}

describe("settings concurrency (light)", () => {
  let original: Settings;

  before(async () => {
    original = await invokeCmd<Settings>("get_settings");
  });

  after(async () => {
    // Later specs in this run expect the settings they started with.
    await invokeCmd("set_settings", { settings: original });
  });

  it("keeps every field of concurrent update_settings calls", async () => {
    const sandboxes = Array.from({ length: 12 }, (_, i) => `concurrent-${i}`);
    const clock = 1_700_000_000_000;
    // Start from values every change below moves away from, so no assertion passes by accident.
    // The app recorded its first-open clock at launch; the "if unset" race needs it cleared.
    await invokeCmd("set_settings", {
      settings: {
        ...original,
        inferenceEngine: "llama",
        llamaCtxSize: null,
        onboardingCompleted: false,
        firstOpenedAtMs: null,
        chatLearningMode: {},
      },
    });

    // Fired from inside the webview so the calls overlap, not one WebDriver round trip each.
    await browser.execute(
      async (names: string[], clockMs: number) => {
        // @ts-expect-error __TAURI_INTERNALS__ is injected into the webview at runtime.
        const invoke = window.__TAURI_INTERNALS__.invoke;
        const call = (changes: unknown[]) => invoke("update_settings", { changes });
        await Promise.all([
          call([{ kind: "inferenceEngine", value: "foundry" }]),
          call([{ kind: "llamaCtxSize", value: 4096 }]),
          call([{ kind: "onboardingCompleted", value: true }]),
          call([{ kind: "firstOpenedAtMsIfUnset", value: clockMs }]),
          call([{ kind: "firstOpenedAtMsIfUnset", value: clockMs + 1 }]),
          ...names.map((sandbox, i) => call([{ kind: "chatLearningMode", value: { sandbox, on: i % 2 === 0 } }])),
        ]);
      },
      sandboxes,
      clock,
    );

    const after = await invokeCmd<Settings>("get_settings");
    assert.strictEqual(after.inferenceEngine, "foundry", "the engine change was lost");
    assert.strictEqual(after.llamaCtxSize, 4096, "the context-size change was lost");
    assert.strictEqual(after.onboardingCompleted, true, "the onboarding flag was lost");
    // Two racing "if unset" writes: whichever ran first wins, never a later overwrite.
    assert(
      after.firstOpenedAtMs === clock || after.firstOpenedAtMs === clock + 1,
      `the first-open clock holds ${after.firstOpenedAtMs}, expected one of the racing values`,
    );
    sandboxes.forEach((sandbox, i) => {
      assert.strictEqual(after.chatLearningMode[sandbox], i % 2 === 0, `the override for ${sandbox} was lost`);
    });
  });

  it("clears a field and removes a learning-mode entry", async () => {
    const result = await invokeCmd<Settings>("update_settings", {
      changes: [
        { kind: "llamaCtxSize", value: null },
        { kind: "firstOpenedAtMs", value: null },
        { kind: "chatLearningMode", value: { sandbox: "concurrent-0", on: null } },
      ],
    });
    assert.strictEqual(result.llamaCtxSize, null);
    assert.strictEqual(result.firstOpenedAtMs, null);
    assert(!("concurrent-0" in result.chatLearningMode), "the override entry was not removed");
    assert.strictEqual(result.chatLearningMode["concurrent-1"], false, "an unrelated entry changed");
    assert.deepStrictEqual(result, await invokeCmd("get_settings"), "the returned settings differ from the file");
  });
});
