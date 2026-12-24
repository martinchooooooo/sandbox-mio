// Act 5 · Beyond the sandbox: one layer of many, and one way an agent can still get out.
// The recap scene lives here too: it shares the last page's arrangement, so the two read as one.
import { m } from "$lib/paraglide/messages.js";
import type { FileIcon, Placement, Scene } from "$lib/story-stage";
import { myFiles, shared } from "./copy";

// ----- layers of defence, email then agents -----

const ROWS = [185, 245, 305];
const THREAT_W = 140;
const GUARD_W = 150;
const EMAIL_L = 80;
const AGENT_L = 572;

export const layersOfDefence: Scene = ({ el, sleep, cap, pop, drawBrain, layers }) => {
    /** A fixed-width pill with its left edge at x, centred on y. */
    function tag(x: number, y: number, w: number, text: string, cls: "threat" | "guard" | "todo") {
        const g = el("g", { class: "tag " + cls }, layers.fx);
        el("rect", { x, y: y - 15, width: w, height: 30, rx: 15 }, g);
        el("text", { x: x + w / 2, y: y + 5, "text-anchor": "middle" }, g, text);
        pop(g);
    }

    /** One row: a misuse, then an arrow to the defence against it. */
    const threat = (L: number, row: number, text: string) => tag(L, ROWS[row], THREAT_W, text, "threat");
    function guard(L: number, row: number, text: string, cls: "guard" | "todo" = "guard") {
        const y = ROWS[row];
        const x = L + THREAT_W + 10;
        pop(el("path", { class: "arrow", d: `M${x} ${y} h26 m-8 -7 l8 7 l-8 7` }, layers.fx));
        tag(x + 36, y, GUARD_W, text, cls);
    }

    /** A dashed panel with an icon, a title and a one-line purpose; pills go in its rows. */
    function panel(L: number, title: string, purpose: string, drawIcon: (g: SVGGElement, cx: number, cy: number) => void) {
        const g = el("g", {}, layers.fx);
        el("rect", { class: "group", x: L - 22, y: 65, width: 390, height: 280, rx: 16 }, g);
        drawIcon(g, L + 20, 105);
        el("text", { class: "result", x: L + 54, y: 115 }, g, title);
        el("text", { class: "result-sub", x: L, y: 149 }, g, purpose);
        pop(g);
    }

    function envelope(parent: SVGGElement, cx: number, cy: number) {
        el("rect", { class: "ico", x: cx - 20, y: cy - 14, width: 40, height: 28, rx: 3 }, parent);
        el("path", { class: "ico line", d: `M${cx - 20} ${cy - 14} L${cx} ${cy + 2} L${cx + 20} ${cy - 14}` }, parent);
    }

    function smallBrain(parent: SVGGElement, cx: number, cy: number) {
        drawBrain(el("g", { transform: `translate(${cx} ${cy}) scale(0.34)` }, parent));
    }

    return {
        layout: {},
        async play() {
            await sleep(600);
            panel(EMAIL_L, m.onboarding_board_email(), m.onboarding_layers_email_purpose(), envelope);
            cap(m.onboarding_layers_cap_1());
            await sleep(2200);
            cap(m.onboarding_layers_cap_2());
            for (const [i, text] of [
                m.onboarding_layers_threat_spam(),
                m.onboarding_layers_threat_phishing(),
                m.onboarding_layers_threat_fraud(),
            ].entries()) {
                threat(EMAIL_L, i, text);
                await sleep(500);
            }
            await sleep(1200);
            cap(m.onboarding_layers_cap_3());
            for (const [i, text] of [
                m.onboarding_layers_guard_filters(),
                m.onboarding_layers_guard_labels(),
                m.onboarding_layers_guard_sender(),
            ].entries()) {
                guard(EMAIL_L, i, text);
                await sleep(600);
            }
            await sleep(2400);
            panel(AGENT_L, m.onboarding_layers_agents_title(), m.onboarding_layers_agents_purpose(), smallBrain);
            cap(m.onboarding_layers_cap_4());
            await sleep(2200);
            threat(AGENT_L, 0, m.onboarding_layers_threat_actions());
            guard(AGENT_L, 0, m.onboarding_term_sandbox());
            cap(m.onboarding_layers_cap_5());
            await sleep(2200);
            threat(AGENT_L, 1, m.onboarding_layers_threat_tricking());
            guard(AGENT_L, 1, m.onboarding_layers_guard_judgement());
            cap(m.onboarding_layers_cap_6());
            await sleep(2200);
            threat(AGENT_L, 2, m.onboarding_layers_threat_new());
            guard(AGENT_L, 2, "?", "todo");
            cap(m.onboarding_layers_cap_7());
        },
    };
};

// ----- the whole cast, with the sandbox on the host's screen -----

const HOST: Placement = [772, 228, 0.88];
const desk = () => [...myFiles(), shared()];

export const outThroughYou: Scene = ({ sleep, tween, cap, pop, at, send, chatSay, host, box, scrDesktop, scrDoc, deskSlot, scrTerm, termType, termPrint, cursor, wreck, lockFile, link, reach, typing, keys, armsOver, jolt, sandboxIn }) => {
    let mine: FileIcon[] = [];
    return {
        layout: { you: [65, 240, 0.85], chat: [220, 228, 0.75], brain: [430, 228, 0.8], host: HOST, box: sandboxIn(HOST) },
        setup() {
            mine = scrDesktop(host, desk());
            mine[myFiles().length].classList.add("shared");
            mine.slice(0, -1).forEach(lockFile);
            scrTerm(box, shared())?.classList.add("shared");
            armsOver();
        },
        async play() {
            const sharedFolder = mine[myFiles().length];
            await sleep(1000);
            link(at("host", 62, 43), at("box", 90, -62));
            chatSay("me", m.onboarding_board_bubble_build_site().split("\n"));
            await reach(keys("box"), 800);
            cap(m.onboarding_out_you_cap_1());
            await send(at("brain", 60, 10), at("box", -50, -14), m.onboarding_board_packet_commands(), "cmd");
            typing(true);
            await termType(box, "make click-me.exe");
            termPrint(box, m.onboarding_out_you_saved({ folder: shared() }), "ok");
            typing(false);
            await sleep(600);
            cap(m.onboarding_out_you_cap_2());
            await send(at("box", 60, -62), at("host", 82, 42), "click-me.exe", "shared", 900);
            pop(sharedFolder, "ping");
            // The free slot beside the shared folder, so the program reads as having come out of it.
            const exe = scrDoc(host, "click-me.exe", deskSlot(myFiles().length + 1), "shared");
            pop(exe);
            await sleep(2400);
            cap(m.onboarding_out_you_cap_3());
            await send(at("brain", -62, 0), at("chat", 112, 0), m.onboarding_out_you_packet_message(), "reply");
            chatSay("ai", m.onboarding_out_you_bubble_open().split("\n"));
            await sleep(2600);
            cap(m.onboarding_out_you_cap_4());
            const pointer = cursor(host);
            const from = [210, 96];
            const to = [exe.x + 2, exe.y];
            await tween(900, (t) =>
                pointer.setAttribute("transform", `translate(${from[0] + (to[0] - from[0]) * t} ${from[1] + (to[1] - from[1]) * t})`),
            );
            exe.classList.add("hot");
            await sleep(600);
            pop(exe, "ping");
            await sleep(500);
            pointer.remove();
            exe.classList.remove("hot");
            cap(m.onboarding_out_you_cap_5());
            await wreck(host, mine.slice(0, -1));
            jolt("host", "shake");
            await sleep(2400);
            cap(m.onboarding_out_you_cap_6());
            await sleep(2800);
            cap(m.onboarding_out_you_cap_7());
        },
    };
};

export const wholePicture: Scene = ({ sleep, cap, think, send, at, chatSay, pop, host, box, scrDesktop, scrTerm, termType, termPrint, lockFile, link, reach, typing, keys, armsOver, sandboxIn }) => {
    let mine: FileIcon[] = [];
    return {
        layout: { you: [65, 240, 0.85], chat: [220, 228, 0.75], brain: [430, 228, 0.8], host: HOST, box: sandboxIn(HOST) },
        setup() {
            mine = scrDesktop(host, desk());
            mine[mine.length - 1].classList.add("shared");
            mine.slice(0, -1).forEach(lockFile);
            scrTerm(box, shared())?.classList.add("shared");
            armsOver();
        },
        async play() {
            await sleep(1000);
            // From the shared folder to the terminal's title bar: the agent is working inside that folder.
            link(at("host", 62, 43), at("box", 90, -62));
            await reach(keys("box"), 800);
            cap(m.onboarding_whole_cap_1());
            chatSay("me", m.onboarding_board_bubble_build_site().split("\n"));
            await sleep(1300);
            await send(at("chat", 112, -30), at("brain", -62, 0), m.onboarding_board_packet_request());
            cap(m.onboarding_whole_cap_2());
            think(true);
            await sleep(1400);
            think(false);
            cap(m.onboarding_whole_cap_3());
            await send(at("brain", 60, 10), at("box", -50, -14), m.onboarding_board_packet_commands(), "cmd");
            typing(true);
            await termType(box, "build website");
            termPrint(box, m.onboarding_whole_creating());
            await sleep(800);
            termPrint(box, m.onboarding_whole_files_created({ count: 12 }), "ok");
            typing(false);
            await send(at("box", 60, -62), at("host", 82, 42), m.onboarding_board_packet_changes(), "shared", 800);
            pop(mine[mine.length - 1], "ping");
            await send(at("box", -100, -14), at("brain", 62, 10), m.onboarding_whole_packet_results(), "reply");
            await send(at("brain", -62, 0), at("chat", 112, 0), m.onboarding_board_packet_done(), "reply");
            chatSay("ai", m.onboarding_whole_bubble_ready().split("\n"));
            cap(m.onboarding_whole_cap_4());
        },
    };
};
