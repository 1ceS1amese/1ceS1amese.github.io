import type { ThemeMode } from '../theme/theme'

export type TerminalOutputType =
  | 'text'
  | 'error'
  | 'system'
  | 'multiline'
  | 'readme'
  | 'link'
  | 'clear'

export interface ReadmePayload {
  title: string
  bio: string
  links: { label: string; text: string; href: string }[]
}

export interface SingleLinkPayload {
  prefix: string
  text: string
  href: string
}

export interface CommandRecord {
  id: string
  input: string
  outputType: TerminalOutputType
  output: unknown
  status: 'success' | 'error'
}

export interface CommandContext {
  clearHistory: () => void
  setTheme: (theme: ThemeMode) => void
}

export interface CommandResult {
  type: TerminalOutputType
  content: unknown
  status?: 'success' | 'error'
}

export interface TerminalCommand {
  name: string
  aliases?: string[]
  description: string
  usage: string
  execute: (args: string[], context: CommandContext, invokedName: string) => CommandResult
}
