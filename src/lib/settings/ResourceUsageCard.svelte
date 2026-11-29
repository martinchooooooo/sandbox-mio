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
    import { m } from "$lib/paraglide/messages.js";

    let rows = $state<UsageRow[]>([]);
    let loaded = $state(false);
    let error = $state("");

    const REPORT_HEADERS = () => [
        m.settings_report_header_sandbox(),
        m.settings_report_header_engine(),
        m.settings_report_header_memory_limit(),
        m.settings_report_header_peak(),
        m.settings_report_header_p95(),
        m.settings_report_header_minutes_high(),
        m.settings_report_header_mean_cpu(),
        m.settings_report_header_minutes_sampled(),
    ];

    onMount(async () => {
        try {
            const history = await getResourceHistory("week");
            const sandboxes = history.sandboxes.flatMap((s) => sandboxRow(s.name, s.rollups) ?? []);
            const pool = poolRow(m.settings_report_pool_name(), history.podmanPool);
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
        const shared = row.provider === null;
        const name = shared ? m.settings_usage_pool_name() : row.name;
        const busy = row.minutesHigh > 0 ? m.settings_usage_busy({ count: row.minutesHigh }) : "";
        const params = { name, peak: formatBytes(row.peakMemory), limit: formatBytes(row.memoryLimit), busy };
        return shared ? m.settings_usage_summary_shared(params) : m.settings_usage_summary_own(params);
    }

    function reportText(): string {
        const headers = REPORT_HEADERS();
        const table = [headers, ...rows.map(cells)];
        const widths = headers.map((_, i) => Math.max(...table.map((r) => r[i].length)));
        const lines = table.map((r) => r.map((c, i) => c.padEnd(widths[i])).join("  ").trimEnd());
        return [m.settings_report_title(), "", ...lines, "", m.settings_usage_table_note()].join("\n");
    }

    async function copyReport() {
        try {
            await navigator.clipboard.writeText(reportText());
            toast.success(m.settings_usage_report_copied());
        } catch (e) {
            toast.error(parseError(e).message);
        }
    }
</script>

<Card.Root data-resource-usage>
    <Card.Header>
        <Card.Title>{m.settings_usage_title()}</Card.Title>
        <Card.Description>{m.settings_usage_description()}</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
        {#if error}
            <p class="text-destructive text-sm">{error}</p>
        {:else if loaded && rows.length === 0}
            <p class="text-muted-foreground text-sm" data-resource-usage-empty>{m.settings_usage_empty()}</p>
        {:else if rows.length > 0}
            <ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
                {#each rows as row (row.name + (row.provider ?? "pool"))}
                    <li data-usage-summary={row.provider === null ? "podman-machine" : row.name}>{sentence(row)}</li>
                {/each}
            </ul>
        {/if}

        <AdvancedSection label={m.settings_for_those_who_know()} data-advanced-section="usage">
            <div class="flex flex-col gap-3">
                {#if rows.length > 0}
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs">
                            <thead class="text-muted-foreground">
                                <tr>
                                    {#each REPORT_HEADERS() as header (header)}<th class="py-1 pr-3 font-medium whitespace-nowrap">{header}</th>{/each}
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
                    <p class="text-muted-foreground m-0 text-xs">{m.settings_usage_table_note()}</p>
                {/if}
                <div>
                    <Button size="sm" variant="outline" disabled={rows.length === 0} onclick={copyReport} data-copy-report>
                        <HugeiconsIcon icon={Copy01Icon} size={16} />
                        {m.settings_usage_copy_report()}
                    </Button>
                </div>
            </div>
        </AdvancedSection>
    </Card.Content>
</Card.Root>
