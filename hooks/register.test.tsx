import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'concise-reply',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const CONCISE = {
  command: 'concise',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: false, columns: 80 },
} as const

const SURFACES = ['terminal', 'desktop'] as const

test('a session starts with concise mode ON, shown in the band', async ($, on) => {
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /簡潔モード: ON/ }))?.text).toMatch(/ON/)
    await ui.unmount()
  }
})

test('/concise toggles the state and the band follows', async ($, on) => {
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  const off = await $.command.run(CONCISE)
  expect(off.text).toBe('Concise replies: OFF')
  expect(await ui.find({ type: 'Text', text: /簡潔モード: OFF/ })).toBeDefined()

  const again = await $.command.run(CONCISE)
  expect(again.text).toBe('Concise replies: ON')
  expect(await ui.find({ type: 'Text', text: /簡潔モード: ON/ })).toBeDefined()
  await ui.unmount()
})

test('the band button toggles it, and /concise agrees', async ($, on) => {
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })

    await ui.press({ key: 'toggle' })
    expect(await ui.find({ type: 'Text', text: /簡潔モード: OFF/ })).toBeDefined()

    await ui.press({ key: 'toggle' })
    expect(await ui.find({ type: 'Text', text: /簡潔モード: ON/ })).toBeDefined()

    // The command shares the same state: one press, then the command flips it back.
    await ui.press({ key: 'toggle' })
    expect((await $.command.run(CONCISE)).text).toBe('Concise replies: ON')
    await ui.unmount()
  }
})

test('the style rule is composed only while ON', async ($, on) => {
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.compose', () => ({ sections: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ids = async () => (await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] })).sections.map(s => s.id)
  expect(await ids()).toContain('concise-reply:rule')
  await $.command.run(CONCISE)
  expect(await ids()).not.toContain('concise-reply:rule')
})

test('the detail button submits the detail request', async ($, on) => {
  const sent: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => { sent.push(e.text); return { text: e.text } })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'detail' })
  expect(sent).toHaveLength(1)
  expect(sent.every(t => t.includes('concise-reply:detail'))).toBe(true)
  await ui.unmount()
})

test('every prompt gets a short reminder while ON, but not when OFF or for the detail request', async ($, on) => {
  const seen: (readonly string[])[] = []
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => { seen.push(e.context ?? []); return { text: e.text } })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })
  expect(seen.at(-1)?.some(c => c.includes('[concise-reply]'))).toBe(true)

  await $.prompt.submit({ text: '直前の回答を詳しく知りたいです。concise-reply:detail スキルの手順に従って、話題が複数なら先にどれにするか聞いてください。', wait: false, origin: { kind: 'composer' } })
  expect(seen.at(-1)?.some(c => c.includes('[concise-reply]'))).toBe(false)

  await $.command.run(CONCISE)
  await $.prompt.submit({ text: 'hello again', wait: false, origin: { kind: 'composer' } })
  expect(seen.at(-1)?.some(c => c.includes('[concise-reply]'))).toBe(false)
})

test('the rule asks for a numbered list and the same shape for details', async ($, on) => {
  on('command.register', () => ({ value: { command: 'concise' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.compose', () => ({ sections: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const out = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] })
  const text = out.sections.find(s => s.id === 'concise-reply:rule')?.text ?? ''
  expect(text).toContain('番号付きリスト')
  expect(text).toContain('詳細を求められたときも')
  expect(text).not.toContain('話題名')
})
