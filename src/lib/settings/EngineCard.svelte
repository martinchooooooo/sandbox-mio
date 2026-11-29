<script lang="ts">
    import { onMount } from "svelte";
    import { Channel } from "@tauri-apps/api/core";
    import { HugeiconsIcon } from "@hugeicons/svelte";
    import { ChipIcon, ComputerIcon } from "@hugeicons/core-free-icons";
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Card from "$lib/components/ui/card";
    import * as Field from "$lib/components/ui/field";
    import { Input } from "$lib/components/ui/input";
    import AdvancedSection from "$lib/components/AdvancedSection.svelte";
    import Explainer from "$lib/components/Explainer.svelte";
    import { getSettings } from "$lib/api/app";
    import {
        detectMachineSpecs,
        installFoundryLocal,
        inferenceSetupSteps,
        type FoundryInstallEvent,
    } from "$lib/api/inference";
    import { createActionRunner } from "$lib/actions.svelte";
    import { m } from "$lib/paraglide/messages.js";
    import RuntimeSteps from "$lib/models/RuntimeSteps.svelte";
    import { PAGE as MODELS_PAGE } from "$lib/models/copy";
    import type { EngineKind, MachineSpecs, SetupStep } from "$lib/models/types";
    import { createSettingsSaver } from "./settings.svelte";

    const CHOICES = [
        { id: "llama", icon: ComputerIcon },
        { id: "foundry", icon: ChipIcon },
    ] as const;

    const choiceCopy = {
        llama: {
            title: () => m.settings_engine_builtin_title(),
            detail: () => m.settings_engine_builtin_detail(),
            explainer: () => ({
                title: m.settings_engine_builtin_explainer_title(),
                body: m.settings_engine_builtin_explainer_body(),
            }),
        },
        foundry: {
            // Product name, not translated.
            title: () => "Microsoft Foundry Local",
            detail: () => m.settings_engine_foundry_detail(),
            explainer: () => ({
                title: m.settings_engine_foundry_explainer_title(),
                body: m.settings_engine_foundry_explainer_body(),
            }),
        },
    } satisfies Record<EngineKind, unknown>;

    const engineSaver = createSettingsSaver();
    const tuningSaver = createSettingsSaver();
    const install = createActionRunner();

    let engine = $state<EngineKind>("llama");
    // `bind:value` on a number input yields a number, or null when the field is empty.
    let gpuLayers = $state<number | null>(null);
    let ctxSize = $state<number | null>(null);
    // `undefined` while the first probe runs, `null` when probing failed.
    let specs = $state<MachineSpecs | null | undefined>(undefined);
    let steps = $state<SetupStep[]>([]);
    let installLog = $state<string[]>([]);

    async function loadSteps(forEngine: EngineKind) {
        let next: SetupStep[];
        try {
            next = await inferenceSetupSteps(forEngine);
        } catch {
            next = [];
        }
        // A quicker answer for a later click must not be overwritten by this one.
        if (engine === forEngine) steps = next;
    }

    async function selectEngine(next: EngineKind) {
        const previous = engine;
        engine = next;
        if (!(await engineSaver.save({ kind: "inferenceEngine", value: next }))) {
            if (engine === next) engine = previous;
            return;
        }
        await loadSteps(next);
    }

    const U32_MAX = 4294967295;

    /** Writes a tuning field on `change`; an empty field means "let the engine decide" and writes null. */
    function saveTuning(e: Event & { currentTarget: HTMLInputElement }, field: "llamaGpuLayers" | "llamaCtxSize") {
        const value = field === "llamaGpuLayers" ? gpuLayers : ctxSize;
        // Text the browser cannot parse as a number also reads back as an empty field.
        const valid = !e.currentTarget.validity.badInput && (value === null || (Number.isInteger(value) && value >= 0 && value <= U32_MAX));
        if (!valid) {
            tuningSaver.reject(m.settings_engine_invalid_number());
            return;
        }
        tuningSaver.save({ kind: field, value });
    }

    async function installFoundry() {
        installLog = [];
        await install.run("install-foundry", async () => {
            const channel = new Channel<FoundryInstallEvent>();
            channel.onmessage = (e) => {
                if (e.kind === "Output") installLog = [...installLog, e.line];
            };
            await installFoundryLocal(channel);
        });
        // Re-probe so the install button gives way to "Installed"; a failed probe keeps the last answer.
        try {
            specs = await detectMachineSpecs();
        } catch {
            specs ??= null;
        }
    }

    onMount(async () => {
        try {
            const s = await getSettings();
            engine = s.inferenceEngine;
            gpuLayers = s.llamaGpuLayers;
            ctxSize = s.llamaCtxSize;
        } catch {
            // Keep the defaults; the first write re-reads the file anyway.
        }
        await loadSteps(engine);
        try {
            specs = await detectMachineSpecs();
        } catch {
            specs = null;
        }
    });

    const installing = $derived(install.busy === "install-foundry");
    const error = $derived(engineSaver.error || tuningSaver.error || install.error);
</script>

<Card.Root data-engine-card>
    <Card.Header>
        <div class="flex items-center gap-1">
            <Card.Title class="mb-0">{m.settings_engine_title()}</Card.Title>
            <Explainer
                title={m.settings_engine_what_title()}
                body={m.settings_engine_what_body()}
                data-explainer="engine"
                contentProps={{ "data-explainer-card": "engine" }}
            />
        </div>
        <Card.Description>{m.settings_engine_description()}</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
        <div class="@container">
            <div class="grid grid-cols-1 gap-4 @xl:grid-cols-2" data-active-engine={engine}>
                {#each CHOICES as choice (choice.id)}
                    {@const copy = choiceCopy[choice.id]}
                    {@const selected = engine === choice.id}
                    <div
                        class={[
                            "bg-card text-card-foreground relative flex flex-col rounded-md border-2 shadow-md",
                            selected && "border-primary",
                        ]}
                    >
                        <button
                            type="button"
                            data-engine={choice.id}
                            data-selected={selected}
                            aria-pressed={selected}
                            onclick={() => selectEngine(choice.id)}
                            class="hover:bg-muted/50 focus-visible:ring-ring flex w-full cursor-pointer flex-col items-start gap-3 rounded-md p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset"
                        >
                            <span class="bg-muted flex size-12 items-center justify-center rounded-md border-2">
                                <HugeiconsIcon icon={choice.icon} size={28} />
                            </span>
                            <span class="flex flex-col gap-1 pr-6">
                                <span class="font-head text-base">{copy.title()}</span>
                                <span class="text-muted-foreground text-sm">{copy.detail()}</span>
                            </span>
                        </button>
                        <span class="absolute top-2 right-2">
                            <Explainer
                                title={copy.explainer().title}
                                body={copy.explainer().body}
                                data-explainer={choice.id}
                                contentProps={{ "data-explainer-card": choice.id }}
                            />
                        </span>
                        {#if choice.id === "foundry"}
                            <div class="flex items-center gap-3 px-4 pb-4 text-sm" data-foundry-status>
                                {#if specs === undefined}
                                    <span class="text-muted-foreground">{m.settings_engine_checking()}</span>
                                {:else if specs?.foundryInstalled}
                                    <span class="text-emerald-600 dark:text-emerald-400">{m.settings_engine_installed()}</span>
                                {:else if specs?.foundryInstallable}
                                    <Button size="sm" data-foundry-install loading={installing} disabled={installing} onclick={installFoundry}>
                                        {installing ? m.settings_engine_installing() : m.settings_engine_install()}
                                    </Button>
                                {:else}
                                    <span class="text-amber-600 dark:text-amber-400">{m.settings_engine_unavailable()}</span>
                                {/if}
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>
        </div>
        {#if engineSaver.saved}
            <span class="animate-fade-in text-sm text-emerald-600 dark:text-emerald-400" data-saved>{m.settings_saved()}</span>
        {/if}

        <AdvancedSection label={m.settings_for_those_who_know()} data-advanced-section="tuning">
            <Field.Group>
                <p class="text-muted-foreground text-sm">{m.settings_engine_tuning_note()}</p>
                {#if engine === "llama"}
                    <Field.Field>
                        <Field.Label for="settings-gpu-layers">{m.settings_llama_gpu_layers()}</Field.Label>
                        <Input
                            id="settings-gpu-layers"
                            type="number"
                            min="0"
                            step="1"
                            bind:value={gpuLayers}
                            placeholder={m.settings_llama_gpu_layers_placeholder()}
                            onchange={(e) => saveTuning(e, "llamaGpuLayers")}
                        />
                    </Field.Field>
                    <Field.Field>
                        <Field.Label for="settings-ctx-size">{m.settings_llama_ctx_size()}</Field.Label>
                        <Input
                            id="settings-ctx-size"
                            type="number"
                            min="0"
                            step="1"
                            bind:value={ctxSize}
                            placeholder={m.settings_llama_ctx_size_placeholder()}
                            onchange={(e) => saveTuning(e, "llamaCtxSize")}
                        />
                    </Field.Field>
                    {#if tuningSaver.saved}
                        <span class="animate-fade-in text-sm text-emerald-600 dark:text-emerald-400" data-saved>{m.settings_saved()}</span>
                    {/if}
                {/if}
                <Field.Field>
                    <Field.Label>{MODELS_PAGE.wakeSteps}</Field.Label>
                    <RuntimeSteps {steps} />
                </Field.Field>
                {#if installLog.length > 0}
                    <Field.Field>
                        <Field.Label>{m.settings_engine_install_output()}</Field.Label>
                        <div class="text-muted-foreground max-h-32 overflow-auto font-mono text-xs">
                            {#each installLog as line, i (i)}<div>{line}</div>{/each}
                        </div>
                    </Field.Field>
                {/if}
            </Field.Group>
        </AdvancedSection>
        {#if error}<p class="text-destructive text-sm">{error}</p>{/if}
    </Card.Content>
</Card.Root>
