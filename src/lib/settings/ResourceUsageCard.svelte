<script lang="ts">
    import { getResourceHistory } from "$lib/api/sandbox";
    import { onMount } from "svelte";
    import { toast } from "svelte-sonner";
    import { HugeiconsIcon } from "@hugeicons/svelte";
    import { Copy01Icon } from "@hugeicons/core-free-icons";
    import Button from "$lib/components/ui/button/button.svelte";
    import * as Card from "$lib/components/ui/card";
    import AdvancedSection from "$lib/components/AdvancedSection.svelte";
    import { parseError } from "$lib/errors";
    import { providerLabel } from "$lib/providers";
    import { formatBytes, formatCpu } from "$lib/sandbox";
    import { poolRow, sandboxRow, type UsageRow } from "$lib/settings/usage";
    import { PAGE, REPORT, USAGE } from "./copy";

    let rows = $state<UsageRow[]>([]);
    let loaded = $state(false);
    let error = $state("");

    onMount(async () => {
        try {
            const history = await getResourceHistory("week");
            const sandboxes = history.sandboxes.flatMap((s) => sandboxRow(s.name, s.rollups) ?? []);
            const pool = poolRow(REPORT.poolName, history.podmanPool);
            rows = pool ? [...sandboxes, pool] : sandboxes;
        } catch (e) {
            error = parseError(e).message;
        } finally {
            loaded = true;
        }
    });

    function providerText(row: UsageRow): string {
        return providerLabel(row.provider ?? "podman");
    }

    function cells(row: UsageRow): string[] {
        return [
            row.name,
            providerText(row),
            formatBytes(row.memoryLimit),
            formatBytes(row.peakMemory),
            formatBytes(row.p95Memory),
            String(row.minutesHigh),
            row.meanCpu === null ? "—" : formatCpu(row.meanCpu),
            String(row.minutes),
        ];
    }

    function sentence(row: UsageRow): string {
        const name = row.provider === null ? USAGE.poolName : row.name;
        return USAGE.summary(name, formatBytes(row.peakMemory), formatBytes(row.memoryLimit), row.minutesHigh, row.provider === null);
    }

    function reportText(): string {
        const headers = [...REPORT.headers];
        const table = [headers, ...rows.map(cells)];
        const widths = headers.map((_, i) => Math.max(...table.map((r) => r[i].length)));
        const lines = table.map((r) => r.map((c, i) => c.padEnd(widths[i])).join("  ").trimEnd());
        return [REPORT.title, "", ...lines, "", USAGE.tableNote].join("\n");
    }

    async function copyReport() {
        try {
            await navigator.clipboard.writeText(reportText());
            toast.success(USAGE.reportCopied);
        } catch (e) {
            toast.error(parseError(e).message);
        }
    }
</script>

<Card.Root data-resource-usage>
    <Card.Header>
        <Card.Title>{USAGE.title}</Card.Title>
        <Card.Description>{USAGE.description}</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
        {#if error}
            <p class="text-destructive text-sm">{error}</p>
        {:else if loaded && rows.length === 0}
            <p class="text-muted-foreground text-sm" data-resource-usage-empty>{USAGE.empty}</p>
        {:else if rows.length > 0}
            <ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
                {#each rows as row (row.name + (row.provider ?? "pool"))}
                    <li data-usage-summary={row.provider === null ? "podman-machine" : row.name}>{sentence(row)}</li>
                {/each}
            </ul>
        {/if}

        <AdvancedSection label={PAGE.forThoseWhoKnow} data-advanced-section="usage">
            <div class="flex flex-col gap-3">
                {#if rows.length > 0}
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs">
                            <thead class="text-muted-foreground">
                                <tr>
                                    {#each REPORT.headers as header (header)}<th class="py-1 pr-3 font-medium whitespace-nowrap">{header}</th>{/each}
                                </tr>
                            </thead>
                            <tbody>
                                {#each rows as row (row.name + (row.provider ?? "pool"))}
                                    <tr class="border-t" data-usage-row={row.provider === null ? "podman-machine" : row.name}>
                                        {#each cells(row) as cell, i (i)}<td class="py-1 pr-3 whitespace-nowrap">{cell}</td>{/each}
                                    </tr>
                                {/each}
                            </tbody>
                        </table>
                    </div>
                    <p class="text-muted-foreground m-0 text-xs">{USAGE.tableNote}</p>
                {/if}
                <div>
                    <Button size="sm" variant="outline" disabled={rows.length === 0} onclick={copyReport} data-copy-report>
                        <HugeiconsIcon icon={Copy01Icon} size={16} />
                        {USAGE.copyReport}
                    </Button>
                </div>
            </div>
        </AdvancedSection>
    </Card.Content>
</Card.Root>
