<script lang="ts">
    import { m } from "$lib/paraglide/messages.js";
    import { Act, Glossary, GlossaryItem, Page, Prose } from "../../book";
    import { HARNESSES, MAKERS, OPEN, TIED, andList } from "./copy";
    import * as act1 from "./act1.scenes";
    import * as act2 from "./act2.scenes";
    import * as act3 from "./act3.scenes";
    import * as act4 from "./act4.scenes";
    import * as act5 from "./act5.scenes";

    // Vocabulary is fixed across this chapter: model = brain, agent = arms, tool = something the
    // arms pick up, chat = where you type, terminal = typed commands, sandbox = pretend computer.

    const makerExamples = MAKERS.slice(0, 3)
        .map((maker) => m.onboarding_brains_maker_makes({ maker: maker.name, models: andList(maker.models) }))
        .join(" ");
    const otherMakers = andList(MAKERS.slice(3).map((maker) => maker.name));
</script>

<Act label={m.onboarding_act_1()}>
    <Page title={m.onboarding_meet_brain_title()} scene={act1.meetTheBrain}>
        <Prose parts={m.onboarding_meet_brain_body_1.parts({})} />
        <p>{m.onboarding_meet_brain_body_2()}</p>
    </Page>

    <Page title={m.onboarding_chat_reply_title()} scene={act1.chatAndReply}>
        <Prose parts={m.onboarding_chat_reply_body_1.parts({})} />
        <p>{m.onboarding_chat_reply_body_2()}</p>
    </Page>

    <Page title={m.onboarding_click_along_title()} scene={act1.clickAlong}>
        <p>{m.onboarding_click_along_body_1()}</p>
        <Prose parts={m.onboarding_click_along_body_2.parts({})} />
    </Page>
</Act>

<Act label={m.onboarding_act_2()}>
    <Page title={m.onboarding_arms_appear_title()} scene={act2.armsAppear}>
        <Prose parts={m.onboarding_arms_appear_body_1.parts({})} />
        <Prose parts={m.onboarding_arms_appear_body_2.parts({})} />
    </Page>

    <Page title={m.onboarding_mouse_terminal_title()} scene={act2.mouseVsTerminal}>
        <Prose parts={m.onboarding_mouse_terminal_body_1.parts({})} />
        <p>{m.onboarding_mouse_terminal_body_2()}</p>
    </Page>

    <Page title={m.onboarding_new_loop_title()} scene={act2.theNewLoop}>
        <p>{m.onboarding_new_loop_body_1()}</p>
        <p>{m.onboarding_new_loop_body_2()}</p>
    </Page>
</Act>

<Act label={m.onboarding_act_3()}>
    <Page title={m.onboarding_brains_title()} scene={act3.manyBrains}>
        <Prose parts={m.onboarding_brains_body_1.parts({ examples: makerExamples, others: otherMakers })} />
        <p>{m.onboarding_brains_body_2()}</p>
    </Page>

    <Page title={m.onboarding_names_title()} scene={act3.manyNames}>
        <Prose parts={m.onboarding_names_body_1.parts({})} />
        <p>{m.onboarding_names_body_2({ harnesses: andList(HARNESSES.map((h) => h.name)), tied: TIED.name, maker: TIED.onlyFrom!, open: OPEN.name })}</p>
    </Page>

    <Page title={m.onboarding_tools_title()} scene={act3.armsCarryTools}>
        <Prose parts={m.onboarding_tools_body_1.parts({})} />
        <p>{m.onboarding_tools_body_2()}</p>
    </Page>

    <Page title={m.onboarding_compare_title()} scene={act3.hardToCompare}>
        <p>{m.onboarding_compare_body_1()}</p>
        <p>{m.onboarding_compare_body_2({ tied: TIED.name, maker: TIED.onlyFrom! })}</p>
    </Page>
</Act>

<Act label={m.onboarding_act_4()}>
    <Page title={m.onboarding_mistake_title()} scene={act4.mistakeOnRealPc}>
        <p>{m.onboarding_mistake_body_1()}</p>
        <Prose parts={m.onboarding_mistake_body_2.parts({})} />
    </Page>

    <Page title={m.onboarding_sandbox_title()} scene={act4.sandboxAppears}>
        <Prose parts={m.onboarding_sandbox_body_1.parts({})} />
        <p>{m.onboarding_sandbox_body_2()}</p>
    </Page>

    <Page title={m.onboarding_sharing_title()} scene={act4.sharingOneFolder}>
        <Prose parts={m.onboarding_sharing_body_1.parts({})} />
        <p>{m.onboarding_sharing_body_2()}</p>
    </Page>
</Act>

<Act label={m.onboarding_act_5()}>
    <Page title={m.onboarding_layers_title()} scene={act5.layersOfDefence}>
        <Prose parts={m.onboarding_layers_body_1.parts({})} />
        <p>{m.onboarding_layers_body_2()}</p>
        <p>{m.onboarding_layers_body_3()}</p>
    </Page>

    <Page title={m.onboarding_out_you_title()} scene={act5.outThroughYou}>
        <p>{m.onboarding_out_you_body_1()}</p>
        <Prose parts={m.onboarding_out_you_body_2.parts({})} />
    </Page>
</Act>

<Act label={m.onboarding_act_recap()}>
    <Page title={m.onboarding_whole_title()} scene={act5.wholePicture}>
        <Glossary>
            <GlossaryItem term={m.onboarding_term_model()}>
                {m.onboarding_glossary_model({ models: andList(MAKERS.slice(0, 3).map((maker) => maker.models[0])) })}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_agent()}>
                {m.onboarding_glossary_agent({ harnesses: andList(HARNESSES.slice(0, 3).map((h) => h.name)) })}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_tool()}>
                {m.onboarding_glossary_tool()}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_chat()}>
                {m.onboarding_glossary_chat()}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_terminal()}>
                {m.onboarding_glossary_terminal()}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_sandbox()}>
                {m.onboarding_glossary_sandbox()}
            </GlossaryItem>
            <GlossaryItem term={m.onboarding_term_shared_folder()}>
                {m.onboarding_glossary_shared_folder()}
            </GlossaryItem>
        </Glossary>
    </Page>
</Act>
