# concise-reply

A mod that makes Claude answer with a short overview first and give details only when asked.

- Adds one short style instruction to the end of the system prompt (`prompt.compose`).
- `/concise` toggles it on or off (kept in `$.state`, default on).
- `/detail` asks for the detailed version of the previous answer.

Prototype: `/detail` only leaves a hidden note for the model; you may still need to send a message for it to expand.
