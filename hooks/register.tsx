import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

// Per-session state ($.state, never $.store): concise replies are ON when a session starts.
const isOn = atom({ plugin: 'concise-reply', key: 'isOn' } as const, true)

const RULE =
  'Reply style: give only a short overview first (a few lines, key points only). ' +
  'Give details only when the user asks for them (e.g. via the detail button or a follow-up question).'

// What the band's detail button sends: the skill does the asking and the expanding.
const DETAIL_TEXT =
  '直前の回答を詳しく知りたいです。concise-reply:detail スキルの手順に従って、話題が複数なら先にどれにするか聞いてください。'

// The one toggle, shared by the /concise command and the band's button.
const toggle = ($: Parameters<typeof update>[0]) => update($, isOn, on => !on)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'concise', description: 'Toggle concise replies on/off' })
    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)
    if (!(await read($, isOn))) return out
    return {
      sections: [...out.sections, { id: 'concise-reply:rule', text: RULE, scope: 'session' }],
    }
  })

  on('command.run', { command: 'concise' }, async $ => {
    await toggle($)
    return { text: `Concise replies: ${(await read($, isOn)) ? 'ON' : 'OFF'}` }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const isConcise = await read($, isOn)
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Text dimColor>簡潔モード: {isConcise ? 'ON' : 'OFF'} </Text>
        <Button
          key="toggle"
          label={isConcise ? 'OFFにする' : 'ONにする'}
          onPress={() => toggle($)}
        />
        <Text> </Text>
        <Button
          key="detail"
          label="詳細"
          onPress={() => { void $.prompt.submit({ text: DETAIL_TEXT, asUser: true }) }}
        />
      </Box>
    )
  })
}
