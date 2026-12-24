---
type: feature
title: "i18n-coverage"
description: "Every user-facing frontend string goes through Paraglide, in catalogs split by feature area, in English, German, Russian and Spanish."
status: implemented
depends_on: [onboarding-story, chat-agent-anatomy, settings-ux]
---

# i18n-coverage

Every user-facing frontend string goes through Paraglide, in catalogs split by feature area, in English, German, Russian and Spanish.

## Status note

Implemented without a separate build plan. [audit.md](audit.md) lists every string found, the key that replaced it, and what stays in English. The German, Russian and Spanish text of the new keys, and all Spanish text, is machine-translated and has not been reviewed by a native speaker.

- **Catalogs.** `messages/{locale}.json` became `messages/<area>/{locale}.json`, extending the layout the onboarding book already used. The rules for adding a key, an area or a locale are in the Translations section of the root `AGENTS.md`.
- **Inline markup.** A sentence with code or emphasis inside it is one message with Paraglide markup, rendered by `src/lib/components/RichText.svelte` (`Prose.svelte` in the onboarding kit), so translators control word order.
- **Spanish.** One neutral Latin American variant (`es`), addressing the user as "tú".
- **Dates and numbers.** They follow the app language through `formatLocale()` in `src/lib/locale.ts`, in the user's regional variant when the system has one.
- **Not covered.** Error messages and network policy change descriptions are written in Rust and reach the frontend as finished English text; translating them needs error codes with parameters on the IPC boundary.
