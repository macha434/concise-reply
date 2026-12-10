import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

// Per-session state ($.state, never $.store): concise replies are ON when a session starts.
const isOn = atom({ plugin: 'concise-reply', key: 'isOn' } as const, true)

// The answer shape is fixed on purpose: a shape is easier to keep than "be short".
const RULE = [
  '簡潔モード。返答は、詳細を求められたときも含めて、必ず次の形にする。',
  '1行目: 結論または答えを1文で。',
  '続けて: 要点を番号付きリスト(1. 2. 3.)で3つまで。各1行。箇条書き(- や ・)は使わない。',
  '全体で8行以内。背景・補足・長いコードは書かない。',
  '詳細は、ユーザーが詳細ボタンや質問で求めたときだけ書く。求められたときも、同じ形で、求められた1つの話題だけを答える。',
].join('\n')

// Added next to every prompt the user sends: close to the newest message, so it keeps working in a long session.
const REMINDER = '[concise-reply] 簡潔モード中。結論1文 + 番号付きの要点3つまで、全体8行以内。詳細を求められたときも同じ形で、1話題だけ答える。'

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

  on('prompt.submit', async ($, e, next) => {
    // Not for slash commands, engine-made prompts, or the detail request itself.
    if (e.command || e.isMeta || e.text === DETAIL_TEXT) return next(e)
    if (!(await read($, isOn))) return next(e)
    return next({ ...e, context: [...(e.context ?? []), REMINDER] })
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
