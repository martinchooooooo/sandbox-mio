<script lang="ts">
    import { toast } from "svelte-sonner";
    import { parseError } from "$lib/errors";
    import Button from "$lib/components/ui/button/button.svelte";
    import { Text } from "$lib/components/ui/text";
    import MioHero from "./MioHero.svelte";
    import HeadsUpStep from "./HeadsUpStep.svelte";
    import SetupProgress from "./SetupProgress.svelte";
    import ActivityCenter from "$lib/activity/ActivityCenter.svelte";
    import type { ActivityHeadline } from "$lib/activity/types";
    import OnboardingBook from "$lib/onboarding/OnboardingBook.svelte";
    import {
        firstSandboxReady,
        firstSandboxWanted,
        requestFirstSandbox,
        setupComplete,
        setupHeadline,
        skipModelSetup,
        startBackgroundSetup,
        startFirstSandbox,
        startModelSetup,
    } from "$lib/onboarding/setup.svelte";
    import {
        cancelHandoff,
        handoffError,
        handoffPhase,
        retryHandoff,
        startHandoff,
    } from "$lib/onboarding/handoff.svelte";
    import { recordMilestone } from "$lib/onboarding/milestones";
    import { completeOnboarding } from "$lib/settings/onboarding.svelte";
    import { m } from "$lib/paraglide/messages.js";

    let { variant }: { variant: "onboarding" | "replay" } = $props();

    // Component-local on purpose: a step machine that should reset when the route is left
    // (src/AGENTS.md's rune-store convention).
    let step = $state<"hero" | "consent" | "story" | "actions">("hero");

    let cancelling = $state(false);

    // Leaves for the sandbox list at any point of the wait; unfinished jobs keep running in their module-scoped store.
    async function cancelHandoffToList() {
        cancelling = true;
        cancelHandoff();
        try {
            await completeOnboarding();
        } catch (e) {
            toast.error(parseError(e).message);
        } finally {
            cancelling = false;
        }
    }

    // Consent is given here, so everything starts from this one action and nowhere else: not the
    // tour's pages, a skip or a replay (docs/features/fastest-time-to-wow/02_dev.md, Phase E).
    function confirmHeadsUp() {
        recordMilestone("heads-up-confirmed");
        requestFirstSandbox();
        startBackgroundSetup();
        void startModelSetup();
        step = "story";
    }

    function declineModel() {
        skipModelSetup();
        requestFirstSandbox();
        startBackgroundSetup();
        step = "story";
    }

    // The first sandbox is built in the background as soon as machine and image are ready, in
    // parallel with the model. A machine or image retried from its card chains on through
    // `startBackgroundSetup`, so this effect catches whichever of them finishes last.
    $effect(() => {
        if (variant === "onboarding" && firstSandboxWanted() && setupComplete()) void startFirstSandbox();
    });

    // The progress page hands over to the first sandbox on its own once everything is ready.
    $effect(() => {
        if (variant === "onboarding" && step === "actions" && firstSandboxReady() && handoffPhase() === "idle") {
            void startHandoff();
        }
    });

    const headline = $derived.by((): ActivityHeadline | null => {
        const summary = setupHeadline("podman", variant === "onboarding");
        if (!summary) return null;
        return {
            ...summary,
            hint:
                summary.state === "running"
                    ? m.welcome_status_hint()
                    : undefined,
            action:
                summary.state === "attention" && step !== "actions"
                    ? { label: m.welcome_go_to_setup(), onclick: () => (step = "actions") }
                    : undefined,
        };
    });
</script>

<div class="flex min-h-full flex-col">
<!-- A bar rather than the usual corner bell: the corner is where the book's Next button sits, and
     a first-run user has no reason to look there. A replay runs inside the navigation column,
     which already has an activity center. -->
{#if variant === "onboarding" && headline}
    <header class="sticky top-0 z-40 flex items-center justify-between gap-3 border-b-2 bg-background px-4 py-2 animate-fade-in" data-welcome-status-bar>
        <span class="flex items-center gap-2 font-head text-sm">
            <img src="/logo-small.svg" alt="" class="size-6" />
            Sandbox mio
        </span>
        <ActivityCenter {headline} placement="inline" />
    </header>
{/if}
<main class={["flex flex-1 flex-col items-center justify-center @max-[640px]:px-3", step === "story" ? "px-8 py-4" : "p-8"]} data-welcome-step={step}>
    {#if step === "hero"}
        <div class="space-y-10">
            <MioHero />
            <div class="text-center">
                <Button onclick={() => (step = variant === "onboarding" ? "consent" : "story")} data-welcome-get-started>{m.welcome_get_started()}</Button>
            </div>
        </div>
    {:else if step === "consent"}
        <HeadsUpStep onconfirm={confirmHeadsUp} ondecline={declineModel} />
    {:else if step === "story"}
        <div class="flex w-full flex-col items-center gap-2">
            <OnboardingBook
                onfinish={() => (step = "actions")}
                finishLabel={m.welcome_finish_tour()}
                class="max-h-[calc(100vh-9.5rem)] min-h-[420px]"
            />
            <Button variant="link" size="sm" onclick={() => (step = "actions")} data-welcome-skip>{m.welcome_skip_tour()}</Button>
        </div>
    {:else}
        <div class="w-full max-w-3xl space-y-6 pb-16">
            <Text as="h1" class="text-center">{m.setup_getting_ready()}</Text>
            <SetupProgress showModel={variant === "onboarding"} onleave={variant === "onboarding" ? cancelHandoffToList : undefined} />
            {#if variant === "onboarding" && firstSandboxReady()}
                <div class="text-center space-y-2" data-welcome-handoff={handoffPhase()}>
                    {#if handoffPhase() === "failed"}
                        <p class="text-destructive text-sm">{m.welcome_handoff_failed({ error: handoffError() })}</p>
                        <Button onclick={retryHandoff}>{m.welcome_try_again()}</Button>
                    {:else}
                        <p class="text-sm font-medium">{m.welcome_handoff_opening()}</p>
                    {/if}
                </div>
            {/if}
            <div class="flex items-center justify-center gap-3">
                <Button variant="outline" onclick={() => (step = "story")} data-welcome-back-to-story>{m.welcome_back_to_tour()}</Button>
                {#if variant === "onboarding"}
                    <Button variant="outline" loading={cancelling} onclick={cancelHandoffToList} data-welcome-cancel>{m.welcome_go_to_sandbox_list()}</Button>
                {/if}
            </div>
        </div>
    {/if}
</main>
</div>
