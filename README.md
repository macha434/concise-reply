# concise-reply

A mod that makes Claude answer with a short overview first and give details only when asked.

## Install

```
/plugin install concise-reply --marketplace macha434/concise-reply
```

## Use

- Adds one short style instruction to the end of the system prompt (`prompt.compose`) while concise mode is on.
- The state is per session (`$.state`) and is ON when a session starts.
- The band above the input shows `簡潔モード: ON` / `OFF` with a button that toggles it.
- `/concise` toggles it too (same logic as the button).
- The band above the prompt shows the mode, a toggle button and a 詳細 (detail) button. The detail button runs the `concise-reply:detail` skill: it asks which topic to expand when the last answer had several.

Prototype: not yet tried in a live session (band look, clicks and the skill's question are untested).
