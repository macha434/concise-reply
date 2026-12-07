import type { Register } from 'claude-code'

const isOn = { plugin: 'concise-reply', key: 'isOn' } as const

const RULE =
  'Reply style: give only a short overview first (a few lines, key points only). ' +
  'Give details only when the user asks for them (e.g. via /detail or a follow-up question).'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'concise', description: 'Toggle concise replies on/off' })
    await $.command.register({ name: 'detail', description: 'Ask for the detailed version of the last answer' })
    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)
    const { value = true } = await $.state.get(isOn)
    if (!value) return out
    return {
      sections: [...out.sections, { id: 'concise-reply:rule', text: RULE, scope: 'session' }],
    }
  })

  on('command.run', { command: 'concise' }, async $ => {
    const { value = true } = await $.state.get(isOn)
    await $.state.set(isOn, !value)
    return { text: `Concise replies: ${!value ? 'ON' : 'OFF'}` }
  })

  on('command.run', { command: 'detail' }, async () => ({
    text: 'Detail requested.',
    context: ['The user asked for the detailed version of your previous answer. Expand it fully in your next reply.'],
  }))
}
