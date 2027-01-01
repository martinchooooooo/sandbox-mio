<script lang="ts">
    // Fixed decorative list, deliberately not derived from the supported-locale list in `messages/`
    // (docs/features/welcome-onboarding/02_dev.md, Resolved Decisions).
    // The `word` keyframes below split their cycle into four turns, one per entry.
    const words = [
        { word: "mio", lang: "it" },
        { word: "Mine", lang: "en" },
        { word: "Meins", lang: "de" },
        { word: "Мой", lang: "ru" },
    ];

    const arms = [
        { d: "M62 20 Q34 -8 30 22", hand: 30 },
        { d: "M158 20 Q186 -8 190 22", hand: 190 },
    ];
</script>

<!-- Mio is the onboarding story's Brain with its Arms, holding the sandbox the word sits in.
     static/logo.svg draws the same figure. -->
<h1 class="flex flex-wrap items-baseline justify-center gap-x-4 font-head text-4xl sm:text-5xl" aria-label="Sandbox mio">
    <span aria-hidden="true">Sandbox</span>
    <span class="mio relative mt-28 inline-block" aria-hidden="true" data-mio-hero>
        <svg class="absolute -top-24 left-1/2 w-[220px] max-w-none -translate-x-1/2" viewBox="0 0 220 110">
            <g transform="translate(110 66)">
                <g class="bob">
                    <circle class="brain" r="58" />
                    <path
                        class="fold"
                        d="M0 -58 C-9 -42 8 -32 0 -14 M-34 -40 q14 -4 18 10 M-50 -14 q12 -12 24 -4 M34 -40 q-14 -4 -18 10 M50 -14 q-12 -12 -24 -4"
                    />
                    <g class="eyes">
                        <circle cx="-19" cy="8" r="7" />
                        <circle cx="19" cy="8" r="7" />
                    </g>
                </g>
            </g>
        </svg>
        <span class="relative block min-w-52 rounded-xl border-[3px] border-dashed border-foreground bg-card px-6 pb-3 pt-4 text-center">
            <!-- The stack is sized by the longest word so the headline never reflows mid-cycle. -->
            <span class="words inline-grid text-primary">
                {#each words as entry, i (entry.lang)}
                    <span lang={entry.lang} class="word col-start-1 row-start-1 whitespace-nowrap" style:--turn={i}>{entry.word}</span>
                {/each}
            </span>
        </span>
        <svg class="absolute -top-6 left-1/2 w-[220px] max-w-none -translate-x-1/2 overflow-visible" viewBox="0 0 220 50">
            {#each arms as arm (arm.hand)}
                <path class="arm-out" d={arm.d} />
                <path class="arm-in" d={arm.d} />
                <circle class="hand" cx={arm.hand} cy="24" r="10" />
            {/each}
        </svg>
    </span>
</h1>

<style>
    /* Mio keeps the whiteboard's light palette in dark mode.
       Values mirror --s-ink, --s-muted and --s-primary in src/lib/story-stage/stage.css. */
    .mio {
        --ink: #2f1b14;
        --skin: #ffcab0;
        --arm: #ff6b35;
    }

    .brain { fill: var(--skin); stroke: var(--ink); stroke-width: 3; }
    .fold { fill: none; stroke: var(--ink); stroke-width: 2.5; stroke-linecap: round; }
    .eyes { fill: var(--ink); transform-box: fill-box; transform-origin: center; }
    .arm-out, .arm-in { fill: none; stroke-linecap: round; }
    .arm-out { stroke: var(--ink); stroke-width: 12; }
    .arm-in { stroke: var(--arm); stroke-width: 6.5; }
    .hand { fill: var(--arm); stroke: var(--ink); stroke-width: 2.5; }

    /* Archivo Black has no Cyrillic: bold picks a heavy fallback face for "Мой", and disabling
       synthesis keeps the other words from being emboldened twice. */
    .words { font-weight: 700; font-synthesis: none; }

    /* The delay starts the first word fully shown, past its own fade. */
    .word { opacity: 0; animation: word 8s calc(var(--turn) * 2s - 0.4s) infinite; }

    @keyframes word {
        0% { opacity: 0; translate: 0 calc(2.5 * var(--motion-rise)); animation-timing-function: ease-out; }
        5%, 25% { opacity: 1; translate: 0 0; animation-timing-function: ease-in; }
        30%, 100% { opacity: 0; translate: 0 calc(-2.5 * var(--motion-rise)); }
    }

    @media (prefers-reduced-motion: no-preference) {
        .bob { animation: bob 2.4s ease-in-out infinite alternate; }
        .eyes { animation: blink 4.5s infinite; }
    }

    @keyframes bob { to { transform: translateY(-5px); } }
    @keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
</style>
