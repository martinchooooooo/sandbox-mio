<script lang="ts">
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Card from "$lib/components/ui/card";
    import * as Dialog from "$lib/components/ui/dialog";
    import { Label } from "$lib/components/ui/label";
    import { Separator } from "$lib/components/ui/separator";
    import { Switch } from "$lib/components/ui/switch";
    import { Text } from "$lib/components/ui/text";
    import AdvancedSection from "$lib/components/AdvancedSection.svelte";
    import { resetStuckPodmanMachine } from "$lib/api/machine";
    import { createActionRunner } from "$lib/actions.svelte";
    import { m } from "$lib/paraglide/messages.js";
    import { restartOnboarding } from "$lib/settings/onboarding.svelte";
    import { destroySandbox } from "$lib/sandbox/lifecycle.svelte";
    import { refreshSandboxState, sandboxesList } from "$lib/sandbox/state.svelte";
    import { FIRST_SANDBOX } from "$lib/onboarding/handoff.svelte";
    import { closeSandbox } from "$lib/workspace/navigation.svelte";

    const action = createActionRunner();

    let confirmingRepair = $state(false);
    let repaired = $state(false);

    async function repairSandboxes() {
        confirmingRepair = false;
        repaired = false;
        if (await action.run("reset-podman-machine", () => resetStuckPodmanMachine())) {
            repaired = true;
        }
    }

    // Off by default: the sandbox may hold the user's work.
    let deleteFirstSandbox = $state(false);

    async function restartTour() {
        await action.run("restart-onboarding", async () => {
            if (deleteFirstSandbox) {
                await refreshSandboxState();
                // Without the sandbox, the handoff creates it afresh instead of opening the old one.
                if (sandboxesList().some((p) => p.name === FIRST_SANDBOX)) {
                    const confirmForce = (message: string) => confirm(m.settings_debugging_restart_onboarding_force_confirm({ message }));
                    if (!(await destroySandbox(FIRST_SANDBOX, { confirmForce }))) return;
                    // The reload below resets webview state, but the sandbox's native panes live on the Rust side.
                    await closeSandbox(FIRST_SANDBOX);
                }
            }
            await restartOnboarding();
        });
    }
</script>

<Card.Root data-troubleshooting>
    <Card.Header>
        <Card.Title>{m.settings_trouble_title()}</Card.Title>
        <Card.Description>{m.settings_trouble_description()}</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
        <section class="flex flex-col gap-2">
            <Text as="h4" class="m-0">{m.settings_trouble_repair_title()}</Text>
            <p class="m-0 text-sm font-medium">{m.settings_trouble_repair_question()}</p>
            <p class="text-muted-foreground m-0 text-sm">{m.settings_trouble_repair_body()}</p>
            <div class="flex flex-wrap items-center gap-3">
                <Button
                    data-reset-podman-machine
                    variant="outline"
                    loading={action.busy === "reset-podman-machine"}
                    disabled={action.busy !== null}
                    onclick={() => (confirmingRepair = true)}
                >{m.settings_trouble_repair_button()}</Button>
                {#if repaired}
                    <p data-reset-podman-machine-done class="animate-fade-in m-0 text-sm text-emerald-600 dark:text-emerald-400">{m.settings_trouble_repair_done()}</p>
                {/if}
            </div>
        </section>

        <Separator />

        <section class="flex flex-col gap-2">
            <Text as="h4" class="m-0">{m.settings_trouble_tour_title()}</Text>
            <p class="text-muted-foreground m-0 text-sm">{m.settings_trouble_tour_body()}</p>
            <div class="flex items-center gap-3">
                <Switch
                    id="restart-onboarding-delete-sandbox"
                    data-restart-onboarding-delete-sandbox
                    checked={deleteFirstSandbox}
                    onCheckedChange={(v) => (deleteFirstSandbox = v)}
                />
                <Label for="restart-onboarding-delete-sandbox">
                    {m.settings_trouble_tour_delete_sandbox({ name: FIRST_SANDBOX })}
                </Label>
            </div>
            <div>
                <Button
                    data-settings-restart-onboarding
                    variant="outline"
                    loading={action.busy === "restart-onboarding"}
                    disabled={action.busy !== null}
                    onclick={restartTour}
                >{m.settings_trouble_tour_button()}</Button>
            </div>
        </section>

        {#if action.error}<p class="text-destructive m-0 text-sm">{action.error}</p>{/if}

        <AdvancedSection label={m.settings_for_those_who_know()} data-advanced-section="troubleshooting">
            <p class="text-muted-foreground m-0 text-sm">{m.settings_trouble_technical()}</p>
        </AdvancedSection>
    </Card.Content>
</Card.Root>

<Dialog.Root bind:open={confirmingRepair}>
    <Dialog.Content data-reset-podman-machine-dialog>
        <Dialog.Header>
            <Dialog.Title>{m.settings_trouble_repair_dialog_title()}</Dialog.Title>
            <Dialog.Description>{m.settings_trouble_repair_dialog_body()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button variant="outline" onclick={() => (confirmingRepair = false)}>{m.projects_cancel()}</Button>
            <Button variant="destructive" data-reset-podman-machine-confirm disabled={action.busy !== null} onclick={repairSandboxes}>
                {m.settings_trouble_repair_dialog_confirm()}
            </Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
