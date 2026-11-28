<script lang="ts">
    import { Text } from "$lib/components/ui/text";
    import { m } from "$lib/paraglide/messages.js";
    import AppearanceCard from "$lib/settings/AppearanceCard.svelte";
    import EngineCard from "$lib/settings/EngineCard.svelte";
    import ResourceUsageCard from "$lib/settings/ResourceUsageCard.svelte";
    import TroubleshootingCard from "$lib/settings/TroubleshootingCard.svelte";
    import { PAGE } from "$lib/settings/copy";
</script>

<main class="mx-auto w-full max-w-3xl p-6 pb-16 @max-[420px]:p-3">
    <Text as="h1" class="mb-2">{m.settings_title()}</Text>
    <p class="mb-6 text-sm text-muted-foreground">{PAGE.intro}</p>

    <div class="stagger flex flex-col gap-6">
        <AppearanceCard />
        <EngineCard />
        <ResourceUsageCard />
        <TroubleshootingCard />
    </div>
</main>
