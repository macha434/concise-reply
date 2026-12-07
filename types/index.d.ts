declare module 'claude-code' {
  interface PluginState {
    'concise-reply': {
      /** Concise replies on/off. Per session ($.state); unset means ON. */
      isOn: boolean
    }
  }
}
