# concise-reply

A mod that makes Claude answer with a short overview first and give details only when asked.

## Install

```
/plugin install concise-reply --marketplace macha434/session-list
```

## Use

- Adds one short style instruction to the end of the system prompt (`prompt.compose`) while concise mode is on.
- The state is per session (`$.state`) and is ON when a session starts.
- The band above the input shows `簡潔モード: ON` / `OFF` with a button that toggles it.
- `/concise` toggles it too (same logic as the button).
- `/detail` asks for the detailed version of the previous answer.

Prototype: `/detail` only leaves a hidden note for the model; you may still need to send a message for it to expand.
