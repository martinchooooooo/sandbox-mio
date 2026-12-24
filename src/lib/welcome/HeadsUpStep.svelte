<script lang="ts">
    import Button from "$lib/components/ui/button/button.svelte";
    import { Text } from "$lib/components/ui/text";
    import AdvancedSection from "$lib/components/AdvancedSection.svelte";
    import { modelOffer, specsProbed } from "$lib/onboarding/setup.svelte";
    import { m } from "$lib/paraglide/messages.js";
    import { formatLocale } from "$lib/locale";

    let {
        onconfirm,
        ondecline,
    }: {
        onconfirm: () => void;
        /** Goes on without a Model; never blocks onboarding. */
        ondecline: () => void;
    } = $props();

    const offer = $derived(modelOffer());
    // The low-RAM consent depends on the probe, so confirming waits for it.
    const checking = $derived(!specsProbed());
    const sizeGb = $derived(offer?.descriptor.llama ? (offer.descriptor.llama.sizeBytes / 1024 ** 3).toLocaleString(formatLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null);
</script>

<!-- The one place outside the tour that says "Brain", introduced as "Brain (AKA Model)". -->
<div class="max-w-lg space-y-5 text-center" data-welcome-heads-up data-low-ram={offer?.lowRam ? "" : undefined}>
    <Text as="h1">{m.welcome_headsup_title()}</Text>
    {#if offer && offer.lowRam}
        <p class="text-muted-foreground">
            {m.welcome_headsup_low_ram({ size: sizeGb ?? "" })}
        </p>
        <div class="flex flex-col items-center gap-2">
            <Button onclick={onconfirm} data-welcome-begin data-welcome-try-anyway>{m.models_try_anyway()}</Button>
            <Button variant="link" size="sm" onclick={ondecline} data-welcome-decline>{m.welcome_headsup_without_model()}</Button>
        </div>
    {:else}
        <p class="text-muted-foreground">
            {sizeGb ? m.welcome_headsup_body_with_size({ size: sizeGb }) : m.welcome_headsup_body()}
        </p>
        {#if checking}<p class="text-muted-foreground text-sm" aria-live="polite" data-welcome-checking>{m.welcome_headsup_checking()}</p>{/if}
        <div class="flex flex-col items-center gap-2">
            <Button onclick={onconfirm} disabled={checking} data-welcome-begin>{m.welcome_headsup_start()}</Button>
            <Button variant="link" size="sm" onclick={ondecline} data-welcome-decline>{m.welcome_headsup_without_model()}</Button>
        </div>
    {/if}
    <AdvancedSection label={m.settings_for_those_who_know()}>
        <p class="text-left text-sm text-muted-foreground">
            {#if offer?.descriptor.llama}
                {m.welcome_headsup_model_detail({ label: offer.descriptor.label, file: offer.descriptor.llama.file })}
            {/if}
            {m.welcome_headsup_vm_detail()}
        </p>
    </AdvancedSection>
</div>
