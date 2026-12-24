<script lang="ts">
    import { ensureProxyStatus, proxyStatusFor } from "$lib/proxy/status.svelte";
    import { openForwardsFor } from "$lib/network/state.svelte";
    import { deploymentFor } from "$lib/sandbox/state.svelte";
    import { formatBytes, formatCpu, translateStatus } from "$lib/sandbox";
    import { latestSampleFor } from "$lib/sandbox/resources.svelte";
    import { m } from "$lib/paraglide/messages.js";
    import type { DashboardSectionId } from "./sections";

    let {
        sandboxName,
        showRemote,
        onOpen,
    }: {
        sandboxName: string;
        showRemote: boolean;
        onOpen: (id: DashboardSectionId) => void;
    } = $props();

    $effect(() => {
        ensureProxyStatus(sandboxName);
    });

    const proxy = $derived(proxyStatusFor(sandboxName));
    const network = $derived.by(() => {
        if (proxy.error !== null) return m.dashboard_summary_network_unknown();
        const status = proxy.value;
        if (!status) return "…";
        if (!status.exists) return m.dashboard_summary_network_off();
        if (!status.running) return m.dashboard_summary_network_stopped();
        return m.dashboard_summary_network_recorded();
    });
    const portCount = $derived(
        openForwardsFor(sandboxName).filter((f) => f.kind.kind === "exposed").length,
    );
    // Only running sandboxes are sampled, so a sample is also the running check.
    const sample = $derived(latestSampleFor(sandboxName));
    const resources = $derived.by(() => {
        if (!sample) return null;
        const used = formatBytes(sample.memoryUsed);
        const limit = formatBytes(sample.memoryLimit);
        return sample.cpu === null
            ? m.dashboard_summary_memory({ used, limit })
            : m.dashboard_summary_memory_cpu({ used, limit, cpu: formatCpu(sample.cpu) });
    });
    const deployment = $derived(deploymentFor(sandboxName));
    const remote = $derived(
        deployment ? `${deployment.host} (${translateStatus(deployment.status)})` : m.dashboard_summary_local(),
    );
</script>

<p class="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs" data-status-summary>
    <button type="button" class="hover:underline" data-summary-part="network" onclick={() => onOpen("network")}>
        {m.dashboard_summary_network({ status: network })}
    </button>
    <span aria-hidden="true">·</span>
    <button type="button" class="hover:underline" data-summary-part="ports" onclick={() => onOpen("ports")}>
        {m.dashboard_summary_ports({ count: portCount })}
    </button>
    {#if resources}
        <span aria-hidden="true">·</span>
        <span data-summary-part="resources">{resources}</span>
    {/if}
    {#if showRemote}
        <span aria-hidden="true">·</span>
        <button type="button" class="hover:underline" data-summary-part="remote" onclick={() => onOpen("remote")}>
            {remote}
        </button>
    {/if}
</p>
