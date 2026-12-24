<script lang="ts">
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Dialog from "$lib/components/ui/dialog";
    import { m } from "$lib/paraglide/messages.js";
    import { answerDiscard, discardDialogOpen, discardSandboxName } from "$lib/sandbox/discard.svelte";

    function setOpen(open: boolean) {
        if (!open) answerDiscard(false);
    }
</script>

<Dialog.Root open={discardDialogOpen()} onOpenChange={setOpen}>
    <Dialog.Content data-discard-dialog>
        <Dialog.Header>
            <Dialog.Title>{m.workspace_discard_title()}</Dialog.Title>
            <Dialog.Description>{m.workspace_discard_body({ sandbox: discardSandboxName() })}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button variant="outline" data-discard-cancel onclick={() => answerDiscard(false)}>
                {m.projects_cancel()}
            </Button>
            <Button variant="destructive" data-discard-confirm onclick={() => answerDiscard(true)}>
                {m.workspace_discard_confirm()}
            </Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
