// Act 2 · Then: the brain gets arms (the agent) and drives the computer through a terminal.
import { m } from "$lib/paraglide/messages.js";
import type { Scene, ScreenButton } from "$lib/story-stage";

export const armsAppear: Scene = ({ sleep, cap, pc, scrSettings, reach, typing, keys }) => ({
    layout: { you: [80, 215, 0.8, 0.35], chat: [240, 205, 0.7, 0.35], brain: [500, 205], pc: [830, 200] },
    setup() {
        scrSettings(pc);
    },
    async play() {
        await sleep(1000);
        cap(m.onboarding_arms_appear_cap_1());
        await sleep(1900);
        cap(m.onboarding_arms_appear_cap_2());
        await reach(keys("pc"), 1500);
        await sleep(500);
        cap(m.onboarding_arms_appear_cap_3());
        typing(true);
        await sleep(1800);
        typing(false);
    },
});

export const mouseVsTerminal: Scene = ({ sleep, cap, pc, scrSettings, scrTerm, termType, termPrint, clickThrough, reach, typing, keys }) => {
    let btns: ScreenButton[] = [];
    return {
        layout: { brain: [230, 215, 0.9], pc: [690, 190, 1.45] },
        setup() {
            btns = scrSettings(pc);
        },
        async play() {
            await sleep(1000);
            cap(m.onboarding_mouse_terminal_cap_1());
            await clickThrough(pc, btns, true);
            await sleep(600);
            cap(m.onboarding_mouse_terminal_cap_2());
            scrTerm(pc);
            await reach(keys("pc"), 900);
            typing(true);
            await termType(pc, "passwd");
            termPrint(pc, m.onboarding_mouse_terminal_new_password());
            await sleep(700);
            typing(false);
            termPrint(pc, m.onboarding_board_password_updated(), "ok");
            cap(m.onboarding_mouse_terminal_cap_3());
        },
    };
};

export const theNewLoop: Scene = ({ sleep, cap, think, send, at, chatSay, pc, scrTerm, termType, termPrint, reach, typing, keys }) => ({
    layout: { you: [80, 215, 0.9], chat: [250, 205, 0.8], brain: [500, 205, 0.85], pc: [820, 200] },
    setup() {
        scrTerm(pc);
    },
    async play() {
        await sleep(1000);
        cap(m.onboarding_new_loop_cap_1());
        chatSay("me", m.onboarding_new_loop_bubble_request().split("\n"));
        await sleep(1300);
        cap(m.onboarding_new_loop_cap_2());
        await send(at("chat", 112, -30), at("brain", -62, 0), m.onboarding_board_packet_request());
        think(true);
        cap(m.onboarding_new_loop_cap_3());
        await sleep(1500);
        think(false);
        cap(m.onboarding_new_loop_cap_4());
        await reach(keys("pc"), 800);
        await send(at("brain", 60, -14), at("pc", -50, -14), "passwd", "cmd");
        typing(true);
        await termType(pc, "passwd");
        typing(false);
        termPrint(pc, m.onboarding_board_password_updated(), "ok");
        await sleep(500);
        cap(m.onboarding_new_loop_cap_5());
        await send(at("pc", -100, -14), at("brain", 62, -14), m.onboarding_new_loop_packet_worked(), "reply");
        think(true);
        await sleep(800);
        think(false);
        cap(m.onboarding_new_loop_cap_6());
        await send(at("brain", -62, 0), at("chat", 112, 0), m.onboarding_board_packet_done(), "reply");
        chatSay("ai", m.onboarding_new_loop_bubble_done().split("\n"));
    },
});
