<script lang="ts">
    import { onMount } from "svelte";
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Card from "$lib/components/ui/card";
    import { Progress } from "$lib/components/ui/progress";
    import AdvancedSection from "$lib/components/AdvancedSection.svelte";
    import RuntimeSteps from "$lib/models/RuntimeSteps.svelte";
    import WakeUpStatus from "$lib/models/WakeUpStatus.svelte";
    import { modelsState } from "$lib/models/model.svelte";
    import MachineSteps from "$lib/machine/MachineSteps.svelte";
    import { ensureMachineReadiness, machineReadiness } from "$lib/machine/readiness.svelte";
    import type { ProviderId } from "$lib/machine/types";
    import { podmanRebootRequired } from "$lib/podman/setup.svelte";
    import {
        FIRST_SANDBOX,
        imageRun,
        machineRun,
        modelRun,
        probeImage,
        startBackgroundSetup,
        retryModelSetup,
        runImageDownload,
        retryFirstSandbox,
        sandboxRun,
        skipModelSetup,
    } from "$lib/onboarding/setup.svelte";
    import { m } from "$lib/paraglide/messages.js";

    let {
        provider = "podman" as ProviderId,
        showModel = true,
        onleave,
    }: {
        provider?: ProviderId;
        /** False on a replay, which starts no Model and no first sandbox. */
        showModel?: boolean;
        /** Leaves onboarding for the sandbox list while a failed job stays unfinished. */
        onleave?: () => void;
    } = $props();

    // All three jobs live in the shared store: the background run may already be working when
    // this page mounts, and a second run from here would race it.
    const machine = $derived(machineRun());
    const image = $derived(imageRun());
    const model = $derived(modelRun());
    const sandbox = $derived(sandboxRun());
    const wake = $derived(modelsState().wake);
    const status = $derived(machineReadiness(provider));

    const machineDone = $derived(!status.probing && status.readiness.ready);
    const imageDone = $derived(!image.probing && image.ready);

    onMount(() => {
        ensureMachineReadiness(provider);
        if (!image.busy) probeImage();
    });

    // A retry continues into the next job, as the first background run did.
    async function retryMachine(forceProbe: boolean) {
        if (forceProbe) await ensureMachineReadiness(provider, true);
        void startBackgroundSetup(provider);
    }

    // The raw backend message belongs in the "For those who know" disclosure, never the visible text.
    const machineDetail = $derived(machine.error || machine.rebootMessage || status.error);
    const imageDetail = $derived(image.error || image.probeError);
</script>

<div class="grid grid-cols-1 gap-4" data-setup-progress>
    <Card.Root class="gap-3 p-5" data-step="create-vm" data-done={machineDone}>
        <Card.Title>{m.setup_machine_title()}</Card.Title>
        <div class="flex flex-col gap-3" aria-live="polite">
            {#if status.probing}
                <p class="text-muted-foreground text-sm">{m.welcome_checking()}</p>
            {:else if machineDone}
                <p class="text-sm font-medium">{m.models_ready()}</p>
            {:else if machine.rebootMessage || podmanRebootRequired()}
                <p class="text-destructive text-sm">{m.setup_machine_needs_restart()}</p>
            {:else if status.errorKind === "PodmanUnresponsive"}
                <p class="text-destructive text-sm" data-error="podman-unresponsive">{m.setup_unresponsive()}</p>
                <Button onclick={() => retryMachine(true)}>{m.welcome_try_again()}</Button>
            {:else if machine.error || status.error}
                <p class="text-destructive text-sm">{m.models_failed()}</p>
                <Button onclick={() => retryMachine(Boolean(status.error))}>{m.welcome_try_again()}</Button>
            {:else}
                <p class="text-muted-foreground text-sm">
                    {machine.busy ? m.setup_machine_busy() : m.setup_not_started()}
                </p>
                <Button loading={machine.busy} disabled={machine.busy} onclick={() => retryMachine(false)}>{m.setup_machine_button()}</Button>
            {/if}
        </div>
        <AdvancedSection label={m.settings_for_those_who_know()}>
            <p class="text-muted-foreground text-sm">
                {m.setup_machine_detail()}
            </p>
            {#if machineDetail}<p class="text-xs text-foreground/80">{machineDetail}</p>{/if}
            {#if !machineDone}<MachineSteps steps={status.steps} events={machine.events} />{/if}
        </AdvancedSection>
    </Card.Root>

    <Card.Root class="gap-3 p-5" data-step="download-necessities" data-done={imageDone}>
        <Card.Title>{m.setup_image_title()}</Card.Title>
        <div class="flex flex-col gap-3" aria-live="polite">
            {#if image.probing}
                <p class="text-muted-foreground text-sm">{m.welcome_checking()}</p>
            {:else if imageDone}
                <p class="text-sm font-medium">{m.models_ready()}</p>
            {:else if image.probeErrorKind === "PodmanUnresponsive"}
                <p class="text-destructive text-sm" data-error="podman-unresponsive">{m.setup_unresponsive()}</p>
                <Button onclick={() => startBackgroundSetup(provider)}>{m.welcome_try_again()}</Button>
            {:else if image.error || image.probeError}
                <p class="text-destructive text-sm">{m.models_failed()}</p>
                <Button onclick={() => startBackgroundSetup(provider)}>{m.welcome_try_again()}</Button>
            {:else}
                <p class="text-muted-foreground text-sm">
                    {image.busy ? m.setup_image_busy() : m.setup_not_started()}
                </p>
                <Button loading={image.busy} disabled={image.busy} onclick={runImageDownload}>{m.setup_image_button()}</Button>
            {/if}
        </div>
        <AdvancedSection label={m.settings_for_those_who_know()}>
            <p class="text-muted-foreground text-sm">{m.setup_image_detail()}</p>
            {#if imageDetail}<p class="text-xs text-foreground/80">{imageDetail}</p>{/if}
        </AdvancedSection>
    </Card.Root>

    {#if showModel}
    <Card.Root class="gap-3 p-5" data-step="model" data-done={model.ready}>
        <Card.Title>{m.setup_model_title()}</Card.Title>
        <div class="flex flex-col gap-3" aria-live="polite">
            {#if model.ready}
                <p class="text-sm font-medium">{m.models_ready()}</p>
            {:else if model.skipped}
                <p class="text-muted-foreground text-sm">{m.setup_model_skipped()}</p>
            {:else if model.error}
                <p class="text-destructive text-sm">{m.setup_model_failed()}</p>
                <div class="flex gap-2">
                    <Button onclick={retryModelSetup}>{m.welcome_try_again()}</Button>
                    <Button variant="outline" onclick={skipModelSetup} data-model-skip>{m.setup_go_on_without()}</Button>
                </div>
            {:else if model.downloading}
                <p class="text-muted-foreground text-sm">{m.models_downloading({ percent: model.downloadPct ?? 0 })}</p>
                <Progress value={model.downloadPct ?? 0} aria-label={m.setup_model_download_label()} />
                <Button variant="outline" onclick={skipModelSetup} data-model-skip>{m.setup_go_on_without()}</Button>
            {:else if model.starting}
                <WakeUpStatus />
                <Button variant="outline" onclick={skipModelSetup} data-model-skip>{m.setup_go_on_without()}</Button>
            {:else}
                <p class="text-muted-foreground text-sm">{m.setup_waiting_turn()}</p>
            {/if}
        </div>
        <AdvancedSection label={m.settings_for_those_who_know()}>
            {#if model.choice?.llama}
                <p class="text-muted-foreground text-sm">{m.setup_model_detail({ label: model.choice.label, file: model.choice.llama.file })}</p>
            {/if}
            {#if model.error}<p class="text-xs text-foreground/80">{model.error}</p>{/if}
            {#if wake.steps.length > 0}<RuntimeSteps steps={wake.steps} events={wake.events} />{/if}
        </AdvancedSection>
    </Card.Root>

    <Card.Root class="gap-3 p-5" data-step="first-sandbox" data-done={sandbox.ready}>
        <Card.Title>{m.setup_sandbox_title()}</Card.Title>
        <div class="flex flex-col gap-3" aria-live="polite">
            {#if sandbox.ready}
                <p class="text-sm font-medium">{m.models_ready()}</p>
            {:else if sandbox.error}
                <p class="text-destructive text-sm">{m.setup_sandbox_failed()}</p>
                <div class="flex gap-2">
                    <Button onclick={retryFirstSandbox} data-first-sandbox-retry>{m.welcome_try_again()}</Button>
                    {#if onleave}<Button variant="outline" onclick={onleave} data-first-sandbox-skip>{m.setup_go_on_without()}</Button>{/if}
                </div>
            {:else if sandbox.busy}
                <p class="text-muted-foreground text-sm">{m.setup_sandbox_busy()}</p>
            {:else}
                <p class="text-muted-foreground text-sm">{m.setup_waiting_turn()}</p>
            {/if}
        </div>
        <AdvancedSection label={m.settings_for_those_who_know()}>
            <p class="text-muted-foreground text-sm">
                {(sandbox.ready ? sandbox.installed : !model.skipped)
                    ? m.setup_sandbox_detail_with_agent({ name: FIRST_SANDBOX })
                    : m.setup_sandbox_detail_no_agent({ name: FIRST_SANDBOX })}
            </p>
            {#if sandbox.busy && sandbox.step}<p class="text-xs text-foreground/80">{sandbox.step}</p>{/if}
            {#if sandbox.error}<p class="text-xs text-foreground/80">{sandbox.error}</p>{/if}
        </AdvancedSection>
    </Card.Root>
    {/if}
</div>
