<script lang="ts">
    import { HugeiconsIcon } from "@hugeicons/svelte";
    import { ComputerIcon, MoonIcon, SunIcon } from "@hugeicons/core-free-icons";
    import { setMode, userPrefersMode } from "mode-watcher";
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Card from "$lib/components/ui/card";
    import { m } from "$lib/paraglide/messages.js";
    import { getLocale, locales, setLocale } from "$lib/paraglide/runtime.js";

    const THEMES = [
        { id: "light", icon: SunIcon, label: () => m.settings_theme_light() },
        { id: "dark", icon: MoonIcon, label: () => m.settings_theme_dark() },
        { id: "system", icon: ComputerIcon, label: () => m.settings_theme_system() },
    ] as const;

    // Language endonyms: each language in its own name, deliberately not translated.
    const LANGUAGE_NAMES: Record<(typeof locales)[number], string> = {
        en: "English",
        de: "Deutsch",
        ru: "Русский",
        es: "Español",
    };
</script>

<Card.Root data-appearance>
    <Card.Header>
        <Card.Title>{m.settings_appearance_title()}</Card.Title>
        <Card.Description>{m.settings_appearance_description()}</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
            <span class="text-sm font-medium">{m.settings_theme_label()}</span>
            <div class="flex flex-wrap gap-2" role="group" aria-label={m.settings_theme_label()}>
                {#each THEMES as theme (theme.id)}
                    {@const selected = userPrefersMode.current === theme.id}
                    <Button
                        data-theme-choice={theme.id}
                        data-selected={selected}
                        aria-pressed={selected}
                        variant={selected ? "default" : "outline"}
                        onclick={() => setMode(theme.id)}
                    >
                        <HugeiconsIcon icon={theme.icon} />
                        {theme.label()}
                    </Button>
                {/each}
            </div>
        </div>
        <div class="flex flex-col gap-2">
            <span class="text-sm font-medium">{m.settings_language_label()}</span>
            <div class="flex flex-wrap gap-2" role="group" aria-label={m.settings_language_label()}>
                {#each locales as locale (locale)}
                    {@const selected = getLocale() === locale}
                    <Button
                        data-locale-choice={locale}
                        data-selected={selected}
                        aria-pressed={selected}
                        lang={locale}
                        variant={selected ? "default" : "outline"}
                        onclick={() => setLocale(locale)}
                    >
                        {LANGUAGE_NAMES[locale]}
                    </Button>
                {/each}
            </div>
        </div>
    </Card.Content>
</Card.Root>
