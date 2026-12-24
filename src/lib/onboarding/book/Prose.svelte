<script lang="ts">
    import RichText from "$lib/components/RichText.svelte";
    import type { MessagePart } from "$lib/paraglide/runtime.js";
    import Term from "./Term.svelte";

    // One translated paragraph of a page. `{#term}…{/term}` in the message becomes a `<Term>`.
    let { parts }: { parts: MessagePart[] } = $props();
</script>

{#snippet term(text: string)}<Term>{text}</Term>{/snippet}

<p><RichText {parts} tags={{ term }} /></p>
