import type { ThemeMode } from '../theme/theme'

export type TerminalOutputType =
  | 'text'
  | 'error'
  | 'list'
  | 'system'
  | 'multiline'
  | 'links'
  | 'clear'

export interface ListItem {
  name: string
  type: 'file' | 'directory'
  path: string
  description?: string
}

export interface LinkOutputItem {
  label: string
  href: string
  description?: string
  external?: boolean
}

export interface CommandRecord {
  id: string
  input: string
  path: string
  outputType: TerminalOutputType
  output: unknown
  status: 'success' | 'error'
}

export interface CommandContext {
  currentPath: string
  setPath: (path: string) => void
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
  execute: (args: string[], context: CommandContext) => CommandResult | Promise<CommandResult>
}
