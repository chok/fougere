---
'@fougere/nuxt': patch
---

Under Nuxt the app receives the config whole — the config file, with the module options of `nuxt.config` over it — where `state:`, `conventions:`, `maxBodyBytes` and `server:` were dropped. A module option that holds code is refused, naming `fougere.config.ts`.
