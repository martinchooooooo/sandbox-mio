// Act 4 · Now: brains make mistakes, so the agent works in a sandbox on your computer, with one shared folder.
import { m } from "$lib/paraglide/messages.js";
import type { FileIcon, Placement, Scene } from "$lib/story-stage";
import { boxFiles, myFiles, shared } from "./copy";

// The shared folder goes last, into the desktop slot nearest the sandbox (see `scrDesktop`).
const desk = () => [...myFiles(), shared()];
const HOST: Placement = [600, 228, 1.15];

export const mistakeOnRealPc: Scene = ({ sleep, cap, pc, scrFiles, wreck, reach, typing, keys, jolt }) => {
    let files: FileIcon[] = [];
    return {
        layout: { brain: [230, 215, 0.9], pc: [690, 190, 1.45] },
        setup() {
            files = scrFiles(pc, m.onboarding_stage_my_files(), myFiles());
        },
        async play() {
            await sleep(1000);
            await reach(keys("pc"), 900);
            cap(m.onboarding_mistake_cap_1());
            typing(true);
            await sleep(1800);
            cap(m.onboarding_mistake_cap_2());
            jolt("brain", "wobble");
            await sleep(700);
            await wreck(pc, files.slice(0, 2));
            typing(false);
            jolt("pc", "shake");
            cap(m.onboarding_mistake_cap_3());
        },
    };
};

export const sandboxAppears: Scene = ({ sleep, cap, place, actors, host, box, scrFiles, scrDesktop, wreck, setBadge, reach, typing, keys, armsOver, jolt, sandboxIn }) => {
    let files: FileIcon[] = [];
    return {
        layout: { brain: [185, 230, 0.95], host: HOST },
        setup() {
            scrDesktop(host, desk());
            files = scrFiles(box, "Linux", boxFiles());
            armsOver();
            // Start the sandbox hidden but already on the screen, so it grows in rather than
            // sliding from the centre.
            const [x, y, s = 1] = sandboxIn(HOST);
            actors.box.g.style.transform = `translate(${x}px,${y}px) scale(${s * 0.7})`;
        },
        async play() {
            await sleep(1000);
            await reach(keys("host"), 800);
            cap(m.onboarding_sandbox_cap_1());
            await sleep(1900);
            cap(m.onboarding_sandbox_cap_2());
            place("box", sandboxIn(HOST));
            await sleep(2200);
            cap(m.onboarding_sandbox_cap_3());
            await reach(keys("box"), 1000);
            setBadge(host, m.onboarding_sandbox_badge_out_of_reach());
            typing(true);
            await sleep(1800);
            cap(m.onboarding_sandbox_cap_4());
            jolt("brain", "wobble");
            await sleep(700);
            await wreck(box, files.slice(0, 2));
            typing(false);
            jolt("box", "shake");
            await sleep(900);
            cap(m.onboarding_sandbox_cap_5());
            setBadge(host, m.onboarding_sandbox_badge_untouched());
            await sleep(2600);
            cap(m.onboarding_sandbox_cap_6());
            scrFiles(box, "Linux", boxFiles(), true);
        },
    };
};

export const sharingOneFolder: Scene = ({ sleep, cap, send, at, pop, host, box, scrFiles, scrDesktop, lockFile, link, reach, typing, keys, armsOver, sandboxIn }) => {
    let mine: FileIcon[] = [];
    let inside: FileIcon[] = [];
    return {
        layout: { brain: [185, 230, 0.95], host: HOST, box: sandboxIn(HOST) },
        setup() {
            mine = scrDesktop(host, desk());
            inside = scrFiles(box, "Linux", [...boxFiles().slice(1), shared()]);
            inside[3].style.opacity = "0";
            armsOver();
        },
        async play() {
            const outer = mine[mine.length - 1];
            const copy = inside[3];
            await sleep(1000);
            cap(m.onboarding_sharing_cap_1());
            pop(outer, "ping");
            await sleep(2000);
            cap(m.onboarding_sharing_cap_2());
            outer.classList.add("shared");
            // From the folder's left edge to its copy's right edge.
            link(at("host", 62, 43), at("box", 62, 17));
            await sleep(600);
            copy.style.opacity = "";
            copy.classList.add("shared");
            pop(copy);
            await sleep(2200);
            cap(m.onboarding_sharing_cap_3());
            await reach(keys("box"), 900);
            typing(true);
            await sleep(600);
            pop(copy, "ping");
            await sleep(900);
            typing(false);
            await send(at("box", 42, 16), at("host", 82, 42), m.onboarding_board_packet_changes(), "shared", 800);
            pop(outer, "ping");
            cap(m.onboarding_sharing_cap_4());
            await sleep(2400);
            cap(m.onboarding_sharing_cap_5());
            for (const f of mine.slice(0, -1)) {
                lockFile(f);
                await sleep(250);
            }
        },
    };
};
