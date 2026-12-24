<script lang="ts" module>
    import type { Snippet } from "svelte";
    import type { MessagePart } from "$lib/paraglide/runtime.js";

    /** Tag name -> snippet that renders that tag's text. */
    export type RichTextTags = Record<string, Snippet<[string]>>;
</script>

<script lang="ts">
    // Renders a message that carries inline markup, e.g. "Open the {#code}{path}{/code} folder".
    // Pass `m.some_key.parts(inputs)`. `em`, `strong` and `code` work out of the box; any other tag
    // needs a snippet in `tags`. Tags do not nest.
    let { parts, tags = {} }: { parts: MessagePart[]; tags?: RichTextTags } = $props();

    const runs = $derived.by(() => {
        const out: { tag?: string; text: string }[] = [];
        let tag: string | undefined;
        for (const part of parts) {
            if (part.type === "markup-start") tag = part.name;
            else if (part.type === "markup-end") tag = undefined;
            else if (part.type === "text") {
                const last = out.at(-1);
                if (last && last.tag === tag) last.text += part.value;
                else out.push({ tag, text: part.value });
            }
        }
        return out;
    });
</script>

{#each runs as run, i (i)}{#if run.tag && tags[run.tag]}{@render tags[run.tag](run.text)}{:else if run.tag === "em"}<i>{run.text}</i>{:else if run.tag === "strong"}<b>{run.text}</b>{:else if run.tag === "code"}<code>{run.text}</code>{:else}{run.text}{/if}{/each}
