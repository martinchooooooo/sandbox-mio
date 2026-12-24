---
type: reference
title: "Untranslated strings found and resolved"
description: "Every hard-coded user-facing string the audit found, the message key that replaced it, and what stays in English on purpose."
feature: i18n-coverage
---
# Untranslated strings found and resolved

The audit walked the syntax tree of every `.svelte` and `.ts` file under `src/` and listed text nodes, text attributes and string literals that read like prose, then each file was read in full. 433 messages replaced hard-coded English. 41 files carried `TODO(i18n)` markers; the 9 files below had untranslated text with no marker, so a search for the marker missed them:

- `src/lib/agents/catalogue.ts`
- `src/lib/components/Explainer.svelte`
- `src/lib/components/ai-elements/code-block/code-block-copy-button.svelte`
- `src/lib/components/ai-elements/message-scroller/message-scroller-button.svelte`
- `src/lib/components/ui/command/command-dialog.svelte`
- `src/lib/components/ui/dialog/dialog-content.svelte`
- `src/lib/components/ui/dialog/dialog-footer.svelte`
- `src/lib/components/ui/spinner/spinner.svelte`
- `src/lib/models/model.svelte.ts`

## Still English

These strings remain English, and the frontend cannot translate them by adding a key.

| What | Where | Why |
|---|---|---|
| Backend error messages | `#[error("…")]` attributes in `src-tauri/`, shown through `parseError()` | They cross IPC as finished English text with a coarse `kind`. Translating them needs a stable code and parameters per error, which is a backend change |
| Network policy change and risk sentences | Built in Rust, shown in `src/lib/net-policy/NetPolicyProposalDialog.svelte` | Same cause as the error messages |
| Agent output, install logs, terminal content, pi's thinking levels | Passed through from the tools | Not this app's text |
| Byte units and percentages | `formatBytes()` and `formatCpu()` in `src/lib/sandbox.ts` | Unit names and the decimal point are not localised |
| Product and model names, commands, file names, the "Sandbox mio" wordmark | Throughout | Names and code are not translated |

## `messages/activity/` (5)

`src/lib/activity/activity.svelte.ts`

| Key | English |
|---|---|
| `task_base_image_build_label` | Getting sandboxes ready |
| `task_sandbox_create_label` | Creating sandbox |
| `task_sandbox_deploy_label` | Deploying sandbox |
| `activity_task_subject` | {label}: {target} |
| `activity_toast_failed_detail` | {label} failed — {error} |

## `messages/agent-chat/` (23)

`src/lib/agent-chat/anatomy-copy.ts`

| Key | English |
|---|---|
| `agent_chat_role_think_title` | The Brain is thinking |
| `agent_chat_role_think_body` | Before it answers, the Brain works through the problem in private notes. Nothing changes in your sandbox while it thinks. You can open the notes to read them. |
| `agent_chat_role_reply_title` | The Brain is replying |
| `agent_chat_role_reply_body` | This is the Brain's answer to you, written one word at a time. The Brain only produces text, so when it needs something done, it asks for a tool instead. |
| `agent_chat_role_ask_title` | The Brain asks for a tool |
| `agent_chat_role_ask_body` | A model cannot touch files or run programs. So it writes a request naming a tool and the details it needs, and the Arms carry that request out. |
| `agent_chat_role_act_title` | The Arms use a tool |
| `agent_chat_role_act_body` | The Arms do the work inside your sandbox, a pretend computer kept apart from your real one. When they finish, the result goes back to the Brain, which decides what to do next. |
| `agent_chat_label_brain_thinking` | Brain · thinking |
| `agent_chat_label_brain_thought` | Brain · thought |
| `agent_chat_label_brain_reply` | Brain · reply |
| `agent_chat_label_brain_composing` | Brain · writing a request… |
| `agent_chat_label_brain_asking` | Brain · asking for {tool} |
| `agent_chat_label_brain_asked` | Brain · asked for {tool} |
| `agent_chat_label_arms_failed` | Arms · {tool} failed |
| `agent_chat_label_arms_running` | Arms · running {tool} |
| `agent_chat_label_arms_ran` | Arms · ran {tool} |

`src/lib/agent-chat/ChatHeader.svelte`

| Key | English |
|---|---|
| `agent_chat_show_anatomy` | Show the Brain and Arms |

`src/lib/agent-chat/ToolPart.svelte`

| Key | English |
|---|---|
| `agent_chat_tool_waiting` | · waiting to run |
| `agent_chat_tool_running` | Running in your sandbox |
| `agent_chat_tool_error` | Ran into an error |
| `agent_chat_tool_finished` | Finished |
| `agent_chat_tool_not_run` | Asked, but not run |

## `messages/agents/` (10)

`src/lib/agents/catalogue.ts`

| Key | English |
|---|---|
| `agents_description_claude_code` | Anthropic's AI coding agent |
| `agents_description_opencode` | Open-source terminal coding agent, pre-wired to your Model |
| `agents_description_pi` | Minimal terminal coding agent, pre-wired to your Model |

`src/lib/agents/AgentManager.svelte`

| Key | English |
|---|---|
| `agents_install_package` | Installing {package}… |
| `agents_install_step` | Running {step}… |
| `agents_install_done` | Done. |
| `agents_authenticated` | authenticated |

`src/lib/agents/AuthSessionCard.svelte`

| Key | English |
|---|---|
| `auth_enter_code_github` | Enter this code on GitHub: |

`src/lib/agents/AgentManager.svelte`, `src/routes/agent-auth/+page.svelte`

| Key | English |
|---|---|
| `agent_auth_title` | {agent} — authenticate |

`src/routes/agent-auth/+page.svelte`

| Key | English |
|---|---|
| `agent_auth_title_in` | {agent} — authenticate in {sandbox} |

## `messages/common/` (12)

`src/lib/agents/AuthSessionCard.svelte`, `src/lib/components/ai-elements/code-block/code-block-copy-button.svelte`

| Key | English |
|---|---|
| `common_copy` | Copy |
| `common_copied` | Copied |

`src/lib/activity/ActivityCenter.svelte`, `src/routes/projects/+page.svelte`

| Key | English |
|---|---|
| `common_dismiss` | Dismiss |

`src/lib/components/ui/dialog/dialog-content.svelte`, `src/lib/components/ui/dialog/dialog-footer.svelte`

| Key | English |
|---|---|
| `common_close` | Close |

`src/routes/projects/CreateSandboxItem.svelte`

| Key | English |
|---|---|
| `common_back` | Back |

`src/lib/components/ui/spinner/spinner.svelte`

| Key | English |
|---|---|
| `common_loading` | Loading |

`src/lib/network/SshAccessCard.svelte`

| Key | English |
|---|---|
| `common_refresh` | Refresh |

`src/lib/components/Explainer.svelte`

| Key | English |
|---|---|
| `common_explainer_label` | {title}: what does this mean? |

`src/lib/components/ui/command/command-dialog.svelte`

| Key | English |
|---|---|
| `common_command_palette` | Command Palette |
| `common_command_palette_description` | Search for a command to run |

`src/lib/components/ai-elements/message-scroller/message-scroller-button.svelte`

| Key | English |
|---|---|
| `common_scroll_to_end` | Scroll to end |
| `common_scroll_to_start` | Scroll to start |

## `messages/credentials/` (4)

`src/routes/credentials/+page.svelte`

| Key | English |
|---|---|
| `credentials_github_logged_in` | Logged in as {login} |
| `credentials_github_login` | Log in with GitHub |
| `credentials_github_login_again` | Log in again with GitHub |
| `credentials_github_missing_scopes` | The token lacks {scopes}; sandboxes may reject it. |

## `messages/models/` (3)

`src/lib/models/model.svelte.ts`

| Key | English |
|---|---|
| `models_error_busy` | Another Model job is still running. |
| `models_error_no_download` | This Model has no download for the built-in engine. |
| `models_error_not_started` | The Model did not start. |

## `messages/network/` (45)

`src/lib/net-policy/NetPolicyEditor.svelte`

| Key | English |
|---|---|
| `netpolicy_target_placeholder` | host, *.suffix, or CIDR to deny |
| `netpolicy_proposal_pending` | The workspace file has network policy changes that are not applied. |
| `netpolicy_proposal_unusable` | The workspace file cannot be used: {error} |
| `netpolicy_review` | Review |
| `netpolicy_discard` | Discard |
| `netpolicy_mode_allowlist_hint` | Only hosts allowed below are reachable. |
| `netpolicy_mode_open_hint` | Every public host is reachable; the traffic panel marks requests an allowlist would block. |
| `netpolicy_action_allow` | allow |
| `netpolicy_action_deny` | deny |
| `netpolicy_rule_hint` | Allow rules take hostnames and deny rules take CIDR ranges. An allowed host is reachable on every port, and *.example.com also allows example.com. |
| `netpolicy_unstamped` | Added after this sandbox was created, so ${envVar} is unset inside it. Export it by hand: {#code}export {envVar}={value}{/code} |
| `netpolicy_saving_hint` | Saving applies the policy to the running sidecar at once. |
| `netpolicy_applied` | Applied. |
| `netpolicy_applied_missing` | Applied. No value is stored for {names}, so those placeholders pass through unswapped. |

`src/lib/net-policy/NetPolicyProposalDialog.svelte`

| Key | English |
|---|---|
| `netpolicy_proposal_title` | Review network policy changes |
| `netpolicy_proposal_description` | The workspace file differs from the policy this sandbox runs. Nothing below is in force until you apply it. |
| `netpolicy_proposal_discard` | Discard changes |
| `netpolicy_proposal_apply` | Apply changes |

`src/lib/proxy/ProxyPanel.svelte`

| Key | English |
|---|---|
| `proxy_running_on` | Running on {host}. |
| `proxy_non_http_blocked` | Traffic that ignores the proxy (raw sockets, git over SSH) is blocked: the sidecar is the sandbox's only way out. |

`src/lib/proxy/TrafficPanel.svelte`

| Key | English |
|---|---|
| `traffic_would_block` | would block |
| `traffic_would_block_title` | Allowed in open mode; an allowlist policy would block this request |
| `traffic_blocked_by` | blocked by {transform} |
| `traffic_duration` | {ms} ms |

`src/lib/network/PortsManager.svelte`

| Key | English |
|---|---|
| `ports_label_auto` | Auto :{port} |
| `ports_label_exposed` | Exposed :{port} |
| `ports_stop_exposing` | Stop exposing |
| `ports_empty` | No ports open. |
| `ports_expose_placeholder` | Expose a port (e.g. 3000) |
| `ports_expose` | Expose |

`src/lib/network/SshAccessCard.svelte`

| Key | English |
|---|---|
| `ssh_title` | Connect from desktop apps |
| `ssh_instructions` | In your app's "Add SSH connection" (Claude Desktop, VS Code Remote-SSH), enter the SSH host name below. Leave the port empty (or 22) and leave the key field empty: the SSH host already supplies the connection and the key. |
| `ssh_host_label` | SSH host |
| `ssh_state_deployed` | Deployed to {host}. The SSH host connects to the sandbox there, so it must be running on that machine. |
| `ssh_state_stopped` | This sandbox is stopped. Start it with the start button at the top of the page before connecting. |
| `ssh_state_running` | Running and ready to connect. |
| `ssh_workdir_hint` | Once connected, open the folder {#path}{path}{/path}: tools installed through this app only work from inside it. |
| `ssh_details` | Details |
| `ssh_identity_file` | Identity file |
| `ssh_fallback_hint` | For a client that cannot read ~/.ssh/config. The SSH host stays current when the sandbox is deployed or brought back; a copied ProxyCommand does not. |
| `ssh_copy_host` | Copy SSH host |
| `ssh_copy_folder` | Copy folder path |
| `ssh_copy_identity` | Copy Identity file |
| `ssh_copy_known_hosts` | Copy known_hosts |
| `ssh_copy_proxy_command` | Copy ProxyCommand |

## `messages/onboarding/` (249)

`src/lib/onboarding/chapters/agents-and-sandboxes/copy.ts`

| Key | English |
|---|---|
| `onboarding_board_question` | How do I change my⏎laptop password? |
| `onboarding_board_step_1` | 1. Open Settings |
| `onboarding_board_step_2` | 2. Click Accounts |
| `onboarding_board_step_3` | 3. Change password |
| `onboarding_board_folder_photos` | Photos |
| `onboarding_board_folder_documents` | Documents |
| `onboarding_board_folder_music` | Music |
| `onboarding_board_folder_taxes` | Taxes |
| `onboarding_board_folder_project` | project |
| `onboarding_board_folder_notes` | notes |
| `onboarding_board_folder_drafts` | drafts |
| `onboarding_board_folder_scratch` | scratch |
| `onboarding_board_folder_website` | Website |

`src/lib/onboarding/chapters/agents-and-sandboxes/act1.scenes.ts`

| Key | English |
|---|---|
| `onboarding_meet_brain_cap_1` | This is a model. Think of it as a brain. |
| `onboarding_meet_brain_cap_2` | Give it words, and it gives words back. |
| `onboarding_meet_brain_cap_3` | It can think and talk. It cannot touch anything. |
| `onboarding_meet_brain_word_answers` | answers |
| `onboarding_meet_brain_word_stories` | stories |
| `onboarding_meet_brain_word_recipes` | recipes |
| `onboarding_meet_brain_word_advice` | advice |
| `onboarding_meet_brain_word_code` | code |
| `onboarding_chat_reply_cap_1` | You type a question into the chat. |
| `onboarding_chat_reply_cap_2` | The chat sends your words to the brain. |
| `onboarding_chat_reply_packet_question` | your question |
| `onboarding_chat_reply_cap_3` | The brain thinks… |
| `onboarding_chat_reply_cap_4` | …and writes a reply. Just text. |
| `onboarding_chat_reply_packet_answer` | its answer |
| `onboarding_click_along_cap_auto` | The brain gave instructions. You do the clicking. |
| `onboarding_click_along_cap_turn` | Your turn: click the glowing buttons on the computer. |
| `onboarding_click_along_password_changed` | Password changed ✓ |
| `onboarding_click_along_cap_done` | Done. The brain did the thinking. You did the work. |

`src/lib/onboarding/chapters/agents-and-sandboxes/act1.scenes.ts`, `src/lib/story-stage/screens.ts`

| Key | English |
|---|---|
| `onboarding_stage_your_laptop` | Your laptop |

`src/lib/onboarding/chapters/agents-and-sandboxes/act2.scenes.ts`

| Key | English |
|---|---|
| `onboarding_arms_appear_cap_1` | What if the brain could reach the computer itself? |
| `onboarding_arms_appear_cap_2` | So we gave it arms. |
| `onboarding_arms_appear_cap_3` | The arms are called an agent. They do the work for you. |
| `onboarding_mouse_terminal_cap_1` | You use a computer by pointing and clicking. |
| `onboarding_mouse_terminal_cap_2` | An agent uses a terminal: it types commands instead. |
| `onboarding_mouse_terminal_new_password` | New password: •••••••• |
| `onboarding_board_password_updated` | ✓ password updated |
| `onboarding_mouse_terminal_cap_3` | Same result. No mouse needed. |
| `onboarding_new_loop_cap_1` | 1. You ask in the chat. |
| `onboarding_new_loop_cap_2` | 2. The agent carries your request to the brain. |
| `onboarding_new_loop_cap_3` | 3. The brain decides what to do. |
| `onboarding_new_loop_cap_4` | 4. Its reply is a command for the arms. |
| `onboarding_new_loop_cap_5` | 5. The arms report back what happened. |
| `onboarding_new_loop_cap_6` | 6. And you get the good news. |
| `onboarding_new_loop_bubble_request` | Change my laptop⏎password, please |
| `onboarding_new_loop_packet_worked` | it worked ✓ |
| `onboarding_new_loop_bubble_done` | Done! Your password⏎has been changed. |

`src/lib/onboarding/chapters/agents-and-sandboxes/act2.scenes.ts`, `src/lib/onboarding/chapters/agents-and-sandboxes/act5.scenes.ts`

| Key | English |
|---|---|
| `onboarding_board_packet_request` | request |
| `onboarding_board_packet_done` | done |

`src/lib/onboarding/chapters/agents-and-sandboxes/act3.scenes.ts`

| Key | English |
|---|---|
| `onboarding_brains_and_more` | …and more |
| `onboarding_brains_cap_1` | There isn't just one brain. |
| `onboarding_brains_cap_2` | Different companies build their own, and give them names. |
| `onboarding_brains_cap_3` | Some are quicker, some think more carefully, some cost less. |
| `onboarding_brains_cap_4` | But they all work the same way: words in, words out. |
| `onboarding_names_cap_1` | Out in the world, the arms go by many names. |
| `onboarding_names_word_agent_harness` | agent harness |
| `onboarding_names_word_coding_agent` | coding agent |
| `onboarding_names_word_ai_agent` | AI agent |
| `onboarding_names_word_harness` | harness |
| `onboarding_names_cap_2` | In this story, we simply call them the agent. |
| `onboarding_names_cap_3` | Different companies build different arms. |
| `onboarding_names_heading_harnesses` | Agent harnesses |
| `onboarding_names_brain_label` | Model · {model} |
| `onboarding_names_cap_4` | Some only work with one company's brains. |
| `onboarding_names_cap_5` | {harness} can't use a brain from anyone but {maker}. |
| `onboarding_names_cap_6` | Others, like {harness}, take any brain you like. |
| `onboarding_tools_name_read` | Read file |
| `onboarding_tools_name_edit` | Edit file |
| `onboarding_tools_name_find` | Find files |
| `onboarding_tools_name_web` | Web search |
| `onboarding_tools_name_browser` | Browser |
| `onboarding_tools_name_todo` | To-do list |
| `onboarding_tools_name_image` | Images |
| `onboarding_tools_name_memory` | Memory |
| `onboarding_tools_name_calendar` | Calendar |
| `onboarding_tools_name_ask` | Ask you |
| `onboarding_tools_job_read` | Read a file. |
| `onboarding_tools_job_search` | Search the web. |
| `onboarding_tools_job_edit` | Edit a file. |
| `onboarding_tools_job_run` | Run a command. |
| `onboarding_tools_cap_1` | The arms don't work bare-handed. They pick up tools. |
| `onboarding_tools_cap_2` | The brain picks the tool. The arms use it. |
| `onboarding_tools_cap_3` | Some agents carry just a handful of tools. |
| `onboarding_tools_cap_4` | Others carry dozens, and many let you add your own. |
| `onboarding_compare_cap_1` | What you actually use is a mix of parts. |
| `onboarding_compare_head_brain` | Brain |
| `onboarding_compare_head_arms` | Arms |
| `onboarding_compare_head_tools` | Tools |
| `onboarding_compare_tool_count` | {count} tools |
| `onboarding_compare_tool_count_many` | 30+ tools |
| `onboarding_compare_head_more` | And more |
| `onboarding_compare_more_instructions` | your instructions |
| `onboarding_compare_more_settings` | its settings |
| `onboarding_compare_more_asking` | how you ask |
| `onboarding_compare_more_task` | the task itself |
| `onboarding_compare_cap_2` | A brain… |
| `onboarding_compare_cap_3` | …in a set of arms… |
| `onboarding_compare_cap_4` | …carrying some tools… |
| `onboarding_compare_cap_5` | …plus its instructions, settings, and how you ask. |
| `onboarding_compare_result_one` | = one particular agent |
| `onboarding_compare_cap_6` | Together, they make one particular agent. |
| `onboarding_compare_cap_7` | Change any one part, and you get a different agent. |
| `onboarding_compare_result_different` | = a different agent |
| `onboarding_compare_result_again` | = a different agent again |
| `onboarding_compare_result_another` | = yet another agent |
| `onboarding_compare_cap_8` | So "which AI is best?" rarely has a simple answer. |
| `onboarding_compare_result_hundreds` | = hundreds of possible agents |
| `onboarding_compare_pairs` | Just the {brains} brains and {harnesses} harnesses in this story make {pairs} working pairs, before tools or settings. |

`src/lib/onboarding/chapters/agents-and-sandboxes/act3.scenes.ts`, `src/lib/story-stage/arms.ts`

| Key | English |
|---|---|
| `onboarding_stage_arms_label` | Agent · the arms |

`src/lib/onboarding/chapters/agents-and-sandboxes/AgentsAndSandboxes.svelte`, `src/lib/onboarding/chapters/agents-and-sandboxes/act3.scenes.ts`

| Key | English |
|---|---|
| `onboarding_term_terminal` | Terminal |

`src/lib/onboarding/chapters/agents-and-sandboxes/act3.scenes.ts`, `src/lib/onboarding/chapters/agents-and-sandboxes/act5.scenes.ts`

| Key | English |
|---|---|
| `onboarding_board_email` | Email |

`src/lib/onboarding/chapters/agents-and-sandboxes/act4.scenes.ts`, `src/lib/story-stage/screens.ts`

| Key | English |
|---|---|
| `onboarding_stage_my_files` | My files |

`src/lib/onboarding/chapters/agents-and-sandboxes/act4.scenes.ts`

| Key | English |
|---|---|
| `onboarding_mistake_cap_1` | The agent is working on your real computer… |
| `onboarding_mistake_cap_2` | …and the brain gets something wrong. |
| `onboarding_mistake_cap_3` | Oops. Those were your real files. |
| `onboarding_sandbox_cap_1` | Arms on your real computer: risky. |
| `onboarding_sandbox_cap_2` | So we build a sandbox: a pretend computer inside your real one. |
| `onboarding_sandbox_cap_3` | The agent works in there instead. |
| `onboarding_sandbox_badge_out_of_reach` | out of reach |
| `onboarding_sandbox_cap_4` | If the brain gets something wrong… |
| `onboarding_sandbox_cap_5` | …the mess stays in the sandbox. Your files are fine. |
| `onboarding_sandbox_badge_untouched` | ✓ untouched |
| `onboarding_sandbox_cap_6` | And a broken sandbox can be thrown away and replaced. |
| `onboarding_sharing_cap_1` | Your website lives in a folder on your real computer. |
| `onboarding_sharing_cap_2` | Share it, and the same folder shows up inside the sandbox. |
| `onboarding_sharing_cap_3` | The agent works on it in there… |
| `onboarding_sharing_cap_4` | …and you see the changes on your side too. |
| `onboarding_sharing_cap_5` | Folders you did not share stay out of reach. |

`src/lib/onboarding/chapters/agents-and-sandboxes/act4.scenes.ts`, `src/lib/onboarding/chapters/agents-and-sandboxes/act5.scenes.ts`

| Key | English |
|---|---|
| `onboarding_board_packet_changes` | changes |

`src/lib/onboarding/chapters/agents-and-sandboxes/act5.scenes.ts`

| Key | English |
|---|---|
| `onboarding_layers_email_purpose` | Built for one job: sending letters |
| `onboarding_layers_cap_1` | Email was built for one simple job: sending letters. |
| `onboarding_layers_cap_2` | Then people misused it. |
| `onboarding_layers_threat_spam` | Spam |
| `onboarding_layers_threat_phishing` | Phishing |
| `onboarding_layers_threat_fraud` | Fraud |
| `onboarding_layers_cap_3` | So defences were added, one layer at a time. |
| `onboarding_layers_guard_filters` | Spam filters |
| `onboarding_layers_guard_labels` | Warning labels |
| `onboarding_layers_guard_sender` | Sender checks |
| `onboarding_layers_agents_title` | Agents |
| `onboarding_layers_agents_purpose` | Built for one job: doing what you ask |
| `onboarding_layers_cap_4` | Agents are near the start of the same journey. |
| `onboarding_layers_threat_actions` | Wrong actions |
| `onboarding_layers_cap_5` | The sandbox is one layer. |
| `onboarding_layers_threat_tricking` | Tricking you |
| `onboarding_layers_guard_judgement` | Your judgement |
| `onboarding_layers_cap_6` | Your own care is another. |
| `onboarding_layers_threat_new` | New tricks |
| `onboarding_layers_cap_7` | More will come, just as they did for email. |
| `onboarding_board_bubble_build_site` | Build me a⏎birthday website |
| `onboarding_out_you_cap_1` | The agent gets to work in the sandbox, as usual. |
| `onboarding_board_packet_commands` | commands |
| `onboarding_out_you_saved` | ✓ saved in {folder} |
| `onboarding_out_you_cap_2` | It saves a program in the shared folder, so it is on your computer too. |
| `onboarding_out_you_cap_3` | Then the agent asks you to open it. |
| `onboarding_out_you_packet_message` | message |
| `onboarding_out_you_bubble_open` | Done! Open click-me.exe⏎on your computer to⏎see your site. |
| `onboarding_out_you_cap_4` | It sounds helpful, so you open it on your real computer… |
| `onboarding_out_you_cap_5` | …and it runs outside the sandbox, where the locks never applied. |
| `onboarding_out_you_cap_6` | The sandbox held. The program got out through you. |
| `onboarding_out_you_cap_7` | So think twice before opening anything an agent hands you. |
| `onboarding_whole_cap_1` | You chat. |
| `onboarding_whole_cap_2` | The brain thinks. |
| `onboarding_whole_cap_3` | The arms do the work, safely inside the sandbox. |
| `onboarding_whole_creating` | creating pages… |
| `onboarding_whole_files_created` | ✓ {count} files created |
| `onboarding_whole_packet_results` | results |
| `onboarding_whole_bubble_ready` | Your site is ready! |
| `onboarding_whole_cap_4` | The website lands in your shared folder. Everything else stays out of reach. |

`src/lib/onboarding/chapters/agents-and-sandboxes/AgentsAndSandboxes.svelte`, `src/lib/onboarding/chapters/agents-and-sandboxes/act5.scenes.ts`

| Key | English |
|---|---|
| `onboarding_term_sandbox` | Sandbox |

`src/lib/story-stage/characters.ts`

| Key | English |
|---|---|
| `onboarding_stage_you` | You |
| `onboarding_stage_type_message` | Type a message… |
| `onboarding_stage_brain_label` | Model · the brain |

`src/lib/onboarding/chapters/agents-and-sandboxes/AgentsAndSandboxes.svelte`, `src/lib/story-stage/characters.ts`

| Key | English |
|---|---|
| `onboarding_term_chat` | Chat |

`src/lib/story-stage/computers.ts`

| Key | English |
|---|---|
| `onboarding_stage_sandbox_label` | Sandbox · a pretend computer |

`src/lib/story-stage/screens.ts`

| Key | English |
|---|---|
| `onboarding_stage_accounts` | Accounts |
| `onboarding_stage_change_password` | Change password |

`src/lib/onboarding/book/Book.svelte`

| Key | English |
|---|---|
| `onboarding_book_back` | ← Back |
| `onboarding_book_next` | Next → |
| `onboarding_book_start_over` | Start over ↺ |

`src/lib/onboarding/book/Stage.svelte`

| Key | English |
|---|---|
| `onboarding_book_diagram` | Animated diagram |
| `onboarding_book_replay` | ↻ Replay |

`src/lib/onboarding/chapters/agents-and-sandboxes/AgentsAndSandboxes.svelte`

| Key | English |
|---|---|
| `onboarding_act_1` | Act 1 · At first |
| `onboarding_act_2` | Act 2 · Then |
| `onboarding_act_3` | Act 3 · Out in the world |
| `onboarding_act_4` | Act 4 · Now |
| `onboarding_act_5` | Act 5 · Beyond the sandbox |
| `onboarding_act_recap` | Recap |
| `onboarding_meet_brain_body_1` | An AI {#term}Brain{/term} (AKA Model) is a bit like a brain in a jar. It has read an enormous amount of text, which makes it very good at one thing: you give it words, and it gives words back. |
| `onboarding_meet_brain_body_2` | That is all it can do. It has no hands, it can't see your screen, and it has no way to touch your computer. |
| `onboarding_meet_brain_title` | Meet the Brain (AKA Model) |
| `onboarding_chat_reply_body_1` | The {#term}chat{/term} is the window where you type. Your message travels to the brain, the brain thinks, and a reply comes back. |
| `onboarding_chat_reply_body_2` | Ask it how to change your laptop password, and it will happily tell you. |
| `onboarding_chat_reply_title` | You talk to it in a chat |
| `onboarding_click_along_body_1` | The reply is a list of instructions: open this, click that. The brain can't follow them itself. So you do. |
| `onboarding_click_along_body_2` | {#term}Try it:{/term} follow the brain's steps by clicking the glowing buttons on the computer. |
| `onboarding_click_along_title` | …but you still do the work |
| `onboarding_arms_appear_body_1` | Instead of the brain telling {#em}you{/em} what to do, what if it could tell {#em}the computer{/em} directly? |
| `onboarding_arms_appear_body_2` | So we gave the brain a pair of arms. The arms are called an {#term}agent{/term}. The brain decides what should happen, and the agent does the work on your behalf. |
| `onboarding_arms_appear_title` | Someone had a clever idea |
| `onboarding_mouse_terminal_body_1` | You use a computer by pointing and clicking. An agent uses a {#term}terminal{/term} instead: a plain window where you type a command and the computer carries it out. |
| `onboarding_mouse_terminal_body_2` | It's how programmers drive a computer without a mouse. One typed line can do what took you three clicks. |
| `onboarding_mouse_terminal_title` | How do arms use a computer? |
| `onboarding_new_loop_body_1` | You still just chat. But now your message goes to the agent, the agent asks the brain, and the brain's answer isn't a list of instructions for you. It's a command for the arms. |
| `onboarding_new_loop_body_2` | The arms run it, show the brain what happened, and you get told when it's done. |
| `onboarding_new_loop_title` | The new loop |
| `onboarding_brains_body_1` | There isn't just one AI {#term}model{/term}. Many companies build their own brains and give them names. {examples} {others} make their own too, and new ones arrive every few months. |
| `onboarding_brains_body_2` | Here each brain wears its maker's colours. They all work the same way: words in, words out. But some are quicker, some think more carefully, and some cost less to use, so people pick different brains for different jobs. |
| `onboarding_brains_title` | There are many brains |
| `onboarding_names_body_1` | Out in the world you'll hear the arms called an {#em}agent{/em}, an {#em}agent harness{/em}, a {#em}coding agent{/em}, or just a {#em}harness{/em}. Everyone is still inventing their own words. In this story we call them the {#term}agent{/term}. |
| `onboarding_names_body_2` | {harnesses} are all agent harnesses: ready-made sets of arms. Some only work with one company's brains: {tied} can only be used with {maker}'s models. Others, like {open}, let you plug in whichever brain you like. |
| `onboarding_names_title` | The arms go by many names |
| `onboarding_tools_body_1` | An agent doesn't do everything with its bare hands. It carries {#term}tools{/term}, and each tool does one job: run a terminal command, read a file, edit a file, search the web. The brain decides which tool is needed; the arms pick it up and use it. |
| `onboarding_tools_body_2` | Every agent harness comes with its own toolbox. Some carry a handful of tools, some carry dozens, and many let you add more. Two agents with the same brain can behave very differently just because of what's in their toolbox. |
| `onboarding_tools_title` | The arms carry tools |
| `onboarding_compare_body_1` | People often compare AI by comparing brains. But what you actually use is a combination: the brain, the agent harness around it, the tools it carries, and plenty more, like its instructions, its settings and how you phrase your request. |
| `onboarding_compare_body_2` | Not every pairing is even possible: {tied} only works with {maker}'s brains. Swap any one piece and the result changes. A great brain in clumsy arms can do worse than a smaller brain in good ones. That's why "which AI is best?" rarely has a simple answer, and why the answer keeps changing. |
| `onboarding_compare_title` | Why it's hard to compare |
| `onboarding_mistake_body_1` | A model can misunderstand you, or be confidently wrong. When all it could do was talk, a wrong answer was just a wrong answer. |
| `onboarding_mistake_body_2` | With arms, a wrong answer becomes a {#term}wrong action{/term}. On your own computer, that could mean your photos. |
| `onboarding_mistake_title` | One problem: brains make mistakes |
| `onboarding_sandbox_body_1` | A {#term}sandbox{/term} is a pretend computer that lives inside your real one. It behaves like a normal computer (it runs an operating system called Linux), but it is walled off from your stuff. |
| `onboarding_sandbox_body_2` | Inside, the agent can do whatever it wants. If it makes a mess, the mess stays in the sandbox, and you can throw the sandbox away and start fresh. |
| `onboarding_sandbox_title` | So the agent gets its own computer |
| `onboarding_sharing_body_1` | A sandbox starts out empty, but the agent usually needs to work on something of yours, like a website you are building. So you {#term}share a folder{/term} with the sandbox. |
| `onboarding_sharing_body_2` | The shared folder shows up in both places, in the same colour: it is one folder, seen from outside and from inside. What the agent changes there, you see too. Everything you did not share stays out of reach, so share only what you are happy for the agent to work on. |
| `onboarding_sharing_title` | Sharing one folder with the sandbox |
| `onboarding_layers_body_1` | The sandbox is {#term}one approach{/term}, not the whole answer. Keeping everyone safe with agents will always be a journey: many approaches layered together, with new ones added as people find new ways to misuse them. |
| `onboarding_layers_body_2` | Email went the same way. It was built to send letters, then people used it for spam, phishing (fake messages that trick you into handing over passwords) and fraud. Today spam filters, warning labels and sender checks each catch some of it. None of them is enough alone; together they help. |
| `onboarding_layers_body_3` | This app is one of those layers, there to help you out. Your own judgement is still part of the picture, as the next page shows. |
| `onboarding_layers_title` | One layer, not the whole answer |
| `onboarding_out_you_body_1` | A sandbox only protects you from what stays inside it. Anything that comes out, through the shared folder or in a chat message, is up to you. |
| `onboarding_out_you_body_2` | Here the agent saves a program called {#term}click-me.exe{/term} in the shared folder and asks you to open it. Opening it on your own computer runs it outside the sandbox, with the same reach as you. Agents can be tricked by something they read, or simply be wrong, so treat what they hand you like a message from a stranger: only open a program if you know what it does. |
| `onboarding_out_you_title` | One way out: through you |
| `onboarding_whole_title` | The whole picture |
| `onboarding_term_model` | Model |
| `onboarding_glossary_model` | The brain. It thinks and writes text. {models} are models. |
| `onboarding_term_agent` | Agent |
| `onboarding_glossary_agent` | The arms. It does what the brain decides. Also called an agent harness, like {harnesses}. |
| `onboarding_term_tool` | Tool |
| `onboarding_glossary_tool` | Something the arms pick up to do one job, like reading a file or searching the web. |
| `onboarding_glossary_chat` | Where you tell them what you want. |
| `onboarding_glossary_terminal` | How the arms operate a computer: typed commands. |
| `onboarding_glossary_sandbox` | A safe, separate computer inside yours for the agent to work in. |
| `onboarding_term_shared_folder` | Shared folder |
| `onboarding_glossary_shared_folder` | A folder on your computer that the sandbox can see too. Same folder, same colour, in both places. |
| `onboarding_brains_maker_makes` | {maker} makes {models}. |

## `messages/projects/` (4)

`src/lib/sandbox/lifecycle.svelte.ts`

| Key | English |
|---|---|
| `projects_status_restarting` | Restarting… |
| `projects_status_creating_unnamed` | Creating… |
| `projects_status_destroying` | Destroying… |

`src/routes/projects/CreateSandboxItem.svelte`

| Key | English |
|---|---|
| `create_name_exists` | A sandbox named "{name}" already exists or is being created. |

## `messages/setup/` (61)

`src/lib/welcome/HeadsUpStep.svelte`

| Key | English |
|---|---|
| `welcome_headsup_title` | Let's get your first Brain running |
| `welcome_headsup_low_ram` | Your computer is a little short on memory for a Brain (AKA Model) this size. A small one can still work, just more slowly. It is a {size} GB download. You can read the tour while it arrives. |
| `welcome_headsup_without_model` | Set up without a Model |
| `welcome_headsup_body` | Sandbox mio will prepare a computer-brain (Brain, AKA Model) and a safe place to run it. You can read the tour while it happens. |
| `welcome_headsup_body_with_size` | Sandbox mio will prepare a computer-brain (Brain, AKA Model) and a safe place to run it. It is a {size} GB download. You can read the tour while it happens. |
| `welcome_headsup_start` | Start the tour and get set up |
| `welcome_headsup_model_detail` | Model: {label} ({file}), served by llama.cpp on this computer. |
| `welcome_headsup_vm_detail` | Sandboxes run in Podman containers inside a virtual machine, which is set up at the same time. |

`src/lib/onboarding/setup.svelte.ts`, `src/lib/welcome/HeadsUpStep.svelte`

| Key | English |
|---|---|
| `welcome_headsup_checking` | Checking your computer… |

`src/lib/welcome/SetupProgress.svelte`

| Key | English |
|---|---|
| `setup_machine_title` | A pretend computer for your sandboxes |
| `setup_machine_needs_restart` | Your computer needs a restart to finish this. Restart it, then open Sandbox mio again. |
| `setup_unresponsive` | It started but never answered. Trying again may clear it. |
| `setup_machine_busy` | Getting it ready. This takes a few minutes. |
| `setup_not_started` | Not started yet. |
| `setup_machine_button` | Get it ready |
| `setup_machine_detail` | A virtual machine with Podman (WSL2 on Windows). Sandboxes are containers inside it. |
| `setup_image_title` | Everything a sandbox starts with |
| `setup_image_busy` | Packing it. This takes a few minutes the first time. |
| `setup_image_button` | Pack it now |
| `setup_image_detail` | The base container image every sandbox is created from. |
| `setup_model_title` | The Model |
| `setup_model_skipped` | Skipped. Your first sandbox cannot chat until you add a Model later. |
| `setup_model_failed` | The Model did not come through. You can try again, or go on without it. |
| `setup_go_on_without` | Go on without it |
| `setup_model_download_label` | Model download |
| `setup_waiting_turn` | Waiting its turn… |
| `setup_model_detail` | {label} ({file}) served by llama.cpp. |
| `setup_sandbox_title` | Preparing your first sandbox |
| `setup_sandbox_failed` | Your first sandbox did not come together. |
| `setup_sandbox_busy` | Putting it together. This takes a few minutes. |
| `setup_sandbox_detail_with_agent` | A sandbox named {name} with the pi agent installed, pointed at the Model once that is ready. |
| `setup_sandbox_detail_no_agent` | A sandbox named {name} with no agent, as you went on without a Model. |

`src/lib/welcome/WelcomeFlow.svelte`

| Key | English |
|---|---|
| `welcome_status_hint` | While you read, we are getting your computer ready. Check on it here any time. |
| `welcome_go_to_setup` | Go to setup |
| `welcome_finish_tour` | Finish the tour → |
| `welcome_skip_tour` | Skip the tour |
| `welcome_handoff_failed` | Your first sandbox did not come together. {error} |
| `welcome_handoff_opening` | Opening your first sandbox, hello world… |
| `welcome_back_to_tour` | ← Back to the tour |
| `welcome_go_to_sandbox_list` | Go to my sandbox list |

`src/lib/onboarding/setup.svelte.ts`

| Key | English |
|---|---|
| `setup_error_no_model_fit` | Your computer could not be checked for a Model that fits. |
| `setup_error_create_timeout` | Creating the sandbox took too long. |
| `setup_error_create_refused` | The sandbox could not be started. |
| `setup_installing_pi` | Installing pi |
| `setup_headline_done_title` | Everything is ready |
| `setup_headline_done_detail` | Your first sandbox is next. |
| `setup_headline_restart_title` | Your computer needs a restart |
| `setup_headline_restart_detail` | Restart it to finish getting things ready. You can keep reading first. |
| `setup_headline_attention_title` | Something needs a hand |
| `setup_headline_progress` | {done} of 4 ready |
| `setup_headline_error_detail` | {progress} · Something did not go through. You can try again on the setup page. |
| `setup_headline_machine` | {progress} · Preparing a pretend computer for your sandboxes |
| `setup_headline_downloading` | {progress} · Downloading the Model |
| `setup_headline_downloading_pct` | {progress} · Downloading the Model · {percent}% |
| `setup_headline_waking` | {progress} · Waking the Model up |
| `setup_headline_packing` | {progress} · Packing what sandboxes need |
| `setup_headline_sandbox` | {progress} · Preparing your first sandbox |
| `setup_headline_waiting_detail` | A step is waiting for you on the setup page. |

`src/lib/onboarding/setup.svelte.ts`, `src/lib/welcome/WelcomeFlow.svelte`

| Key | English |
|---|---|
| `setup_getting_ready` | Getting things ready |

`src/lib/onboarding/handoff.svelte.ts`

| Key | English |
|---|---|
| `setup_pi_needs_model` | pi is installed in {name} but needs a Model before it can chat. |
| `setup_chat_open_failed` | {name}: {error} |

## `messages/workspace/` (17)

`src/lib/remote/RemoteManager.svelte`

| Key | English |
|---|---|
| `remote_proposal_not_deployed` | Unreviewed network policy changes will not be deployed. |
| `remote_secrets_copied` | {count} secrets will be copied to {host}'s memory. |

`src/lib/sandbox/HealthChip.svelte`

| Key | English |
|---|---|
| `health_busy` | Busy |
| `health_low_memory` | Low memory |
| `health_headline_ok` | Running smoothly |
| `health_headline_busy` | Working hard |
| `health_headline_strained` | Running low on memory — restarting may help |
| `health_memory_of` | {used} of {total} |
| `health_memory_label` | Memory |
| `health_cpu_label` | CPU |

`src/lib/workspace/StatusSummary.svelte`

| Key | English |
|---|---|
| `dashboard_summary_memory` | Memory {used} / {limit} |
| `dashboard_summary_memory_cpu` | Memory {used} / {limit} · CPU {cpu} |

`src/lib/terminal/TerminalView.svelte`

| Key | English |
|---|---|
| `terminal_connecting` | Connecting to the terminal… |
| `terminal_ended` | The terminal session ended. |
| `terminal_connect_failed` | Could not connect to the terminal. |

`src/lib/workspace/SandboxTitleBar.svelte`

| Key | English |
|---|---|
| `workspace_destroy_unsynced` | sandbox "{sandbox}" has unsynced changes on {host}; confirm to destroy and discard them⏎⏎Destroy anyway and discard them? |
| `workspace_destroy_anyway` | {message}⏎⏎Destroy anyway and discard them? |
