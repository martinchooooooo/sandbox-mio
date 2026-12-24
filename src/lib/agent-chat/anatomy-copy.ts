// Copy for learning mode: the explainer shown by each avatar's info icon and the avatar labels.
import { m } from "$lib/paraglide/messages.js";
import type { Frame, Role } from "./anatomy";

interface RoleCopy {
    title: string;
    body: string;
}

export const ROLE_COPY: Record<Role, RoleCopy> = {
    "brain-think": {
        get title() { return m.agent_chat_role_think_title(); },
        get body() { return m.agent_chat_role_think_body(); },
    },
    "brain-reply": {
        get title() { return m.agent_chat_role_reply_title(); },
        get body() { return m.agent_chat_role_reply_body(); },
    },
    "brain-ask": {
        get title() { return m.agent_chat_role_ask_title(); },
        get body() { return m.agent_chat_role_ask_body(); },
    },
    "arms-act": {
        get title() { return m.agent_chat_role_act_title(); },
        get body() { return m.agent_chat_role_act_body(); },
    },
};

/** The participant label of a part's avatar row, like a name in a group chat. */
export function avatarLabel(role: Role, frame: Frame | null, tool: string, live: boolean): string {
    switch (role) {
        case "brain-think":
            return live ? m.agent_chat_label_brain_thinking() : m.agent_chat_label_brain_thought();
        case "brain-reply":
            return m.agent_chat_label_brain_reply();
        case "brain-ask":
            if (frame === "compose") return m.agent_chat_label_brain_composing();
            return frame === "request" ? m.agent_chat_label_brain_asking({ tool }) : m.agent_chat_label_brain_asked({ tool });
        case "arms-act":
            if (frame === "failed") return m.agent_chat_label_arms_failed({ tool });
            return frame === "act" ? m.agent_chat_label_arms_running({ tool }) : m.agent_chat_label_arms_ran({ tool });
    }
}
