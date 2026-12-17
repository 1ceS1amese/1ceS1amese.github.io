import { SITE } from '../../config/site'
import { getResolvedTheme, getThemeMode, type ThemeMode } from '../theme/theme'
import type {
  ReadmePayload,
  SingleLinkPayload,
  TerminalCommand,
} from './command-types'

const DESTINATIONS: Record<string, { label: string; text: string; url: string }> = {
  blog: { label: '博客', text: SITE.blogHost, url: SITE.blogUrl },
  github: { label: 'GitHub', text: SITE.githubHost, url: SITE.githubUrl },
}

const THEME_LABELS: Record<ThemeMode, string> = {
  light: '浅色模式 (light)',
  dark: '深色模式 (dark)',
  system: '跟随系统 (system)',
}

export const commandRegistry: TerminalCommand[] = [
  {
    name: 'help',
    description: '显示可用命令',
    usage: 'help',
    execute: () => ({
      type: 'multiline',
      content: commandRegistry.map((c) => ({
        cmd: c.usage,
        desc: c.description,
      })),
    }),
  },
  {
    name: 'readme',
    aliases: ['cat'],
    description: '查看个人简介',
    usage: 'readme',
    execute: () => {
      const payload: ReadmePayload = {
        title: SITE.name,
        bio: SITE.bio,
        links: [
          { label: '博客', text: SITE.blogHost, href: SITE.blogUrl },
          { label: 'GitHub', text: SITE.githubHost, href: SITE.githubUrl },
        ],
      }
      return { type: 'readme', content: payload }
    },
  },
  {
    name: 'open',
    aliases: ['blog', 'goto'],
    description: '打开博客或 GitHub',
    usage: 'open <blog|github>',
    execute: (args, _context, invokedName) => {
      const name = invokedName === 'blog' ? 'blog' : args[0]?.toLowerCase()
      if (!name) {
        return {
          type: 'text',
          content: '可打开的目标：blog、github（例如：open blog）',
        }
      }
      const dest = DESTINATIONS[name]
      if (!dest) {
        return {
          type: 'error',
          content: `未知目标「${name}」，支持：blog、github`,
          status: 'error',
        }
      }
      window.open(dest.url, '_blank', 'noopener,noreferrer')
      const payload: SingleLinkPayload = {
        prefix: `正在打开${dest.label}：`,
        text: dest.text,
        href: dest.url,
      }
      return { type: 'link', content: payload }
    },
  },
  {
    name: 'theme',
    description: '查看或切换配色主题',
    usage: 'theme [light|dark|system]',
    execute: (args, context) => {
      const arg = args[0]?.toLowerCase()
      if (!arg) {
        const mode = getThemeMode()
        const resolved = getResolvedTheme() === 'dark' ? '深色' : '浅色'
        const suffix = mode === 'system' ? `，当前解析为${resolved}` : ''
        return {
          type: 'text',
          content: `当前主题：${THEME_LABELS[mode]}${suffix}\n用法：theme light | dark | system`,
        }
      }
      if (arg !== 'light' && arg !== 'dark' && arg !== 'system') {
        return {
          type: 'error',
          content: `无效的主题模式「${arg}」，支持：light、dark、system`,
          status: 'error',
        }
      }
      context.setTheme(arg as ThemeMode)
      return {
        type: 'system',
        content: `已切换主题为：${THEME_LABELS[arg as ThemeMode]}`,
      }
    },
  },
  {
    name: 'clear',
    aliases: ['cls'],
    description: '清空终端输出',
    usage: 'clear',
    execute: (_args, context) => {
      context.clearHistory()
      return { type: 'clear', content: '' }
    },
  },
]

export function findCommand(name: string): TerminalCommand | undefined {
  return commandRegistry.find(
    (cmd) => cmd.name === name || cmd.aliases?.includes(name),
  )
}

export function getAutocompleteSuggestion(rawInput: string): string | null {
  if (!rawInput) return null

  const parts = rawInput.split(/\s+/)
  if (parts.length === 1) {
    const query = parts[0].toLowerCase()
    const match = commandRegistry
      .map((c) => c.name)
      .find((name) => name.startsWith(query))
    return match ? `${match} ` : null
  }

  const cmd = parts[0].toLowerCase()
  const partial = (parts[parts.length - 1] ?? '').toLowerCase()

  if (cmd === 'open' || cmd === 'goto') {
    const match = Object.keys(DESTINATIONS).find((dest) => dest.startsWith(partial))
    return match ? `${parts[0]} ${match}` : null
  }

  if (cmd === 'theme') {
    const modes: ThemeMode[] = ['light', 'dark', 'system']
    const match = modes.find((m) => m.startsWith(partial))
    return match ? `${parts[0]} ${match}` : null
  }

  return null
}
