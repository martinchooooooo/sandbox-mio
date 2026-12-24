// Act 1 · At first: the brain, the chat, and doing the work yourself.
import { m } from "$lib/paraglide/messages.js";
import type { Scene, ScreenButton } from "$lib/story-stage";
import { question, steps } from "./copy";

export const meetTheBrain: Scene = ({ el, sleep, cap, think, layers }) => ({
    layout: { brain: [500, 195, 1.25] },
    async play() {
        cap(m.onboarding_meet_brain_cap_1());
        await sleep(1700);
        think(true);
        cap(m.onboarding_meet_brain_cap_2());
        const words: [string, number, number][] = [
            [m.onboarding_meet_brain_word_answers(), 290, 120],
            [m.onboarding_meet_brain_word_stories(), 715, 125],
            [m.onboarding_meet_brain_word_recipes(), 275, 285],
            [m.onboarding_meet_brain_word_advice(), 725, 280],
            [m.onboarding_meet_brain_word_code(), 500, 60],
        ];
        for (const [w, x, y] of words) {
            el("text", { class: "word", x, y, "text-anchor": "middle" }, layers.fx, w);
            await sleep(500);
        }
        think(false);
        await sleep(600);
        cap(m.onboarding_meet_brain_cap_3());
    },
});

export const chatAndReply: Scene = ({ sleep, cap, think, send, at, chatSay }) => ({
    layout: { you: [110, 210], chat: [340, 205], brain: [720, 205] },
    async play() {
        await sleep(900);
        cap(m.onboarding_chat_reply_cap_1());
        chatSay("me", question());
        await sleep(1500);
        cap(m.onboarding_chat_reply_cap_2());
        await send(at("chat", 112, -40), at("brain", -62, 0), m.onboarding_chat_reply_packet_question());
        think(true);
        cap(m.onboarding_chat_reply_cap_3());
        await sleep(1600);
        think(false);
        cap(m.onboarding_chat_reply_cap_4());
        await send(at("brain", -62, 0), at("chat", 112, 0), m.onboarding_chat_reply_packet_answer(), "reply");
        chatSay("ai", steps());
    },
});

export const clickAlong: Scene = ({ el, sleep, cap, chatSay, pc, scrSettings, scrMsg, clickThrough, layers, AUTO }) => {
    let btns: ScreenButton[] = [];
    return {
        layout: { you: [90, 215], chat: [285, 205, 0.85], brain: [520, 205, 0.7, 0.4], pc: [820, 200] },
        setup() {
            chatSay("me", question());
            chatSay("ai", steps());
            btns = scrSettings(pc);
        },
        async play() {
            await sleep(900);
            el("path", { class: "guide", d: "M100 290 C220 405 600 405 700 270" }, layers.fxBack);
            cap(AUTO ? m.onboarding_click_along_cap_auto() : m.onboarding_click_along_cap_turn());
            await clickThrough(pc, btns, AUTO);
            scrMsg(pc, m.onboarding_stage_your_laptop(), m.onboarding_click_along_password_changed());
            cap(m.onboarding_click_along_cap_done());
        },
    };
};
