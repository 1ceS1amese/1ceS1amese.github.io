import { HUB_LINKS, SITE } from '../../config/site'
import { getResolvedTheme, getThemeMode, type ThemeMode } from '../theme/theme'
import type { LinkOutputItem, ListItem, TerminalCommand } from './command-types'
import {
  getNodeByPath,
  listDirectory,
  resolvePath,
  virtualFileSystem,
} from './virtual-file-system'

type Destination = { type: 'external'; url: string }

export const DESTINATIONS: Record<string, Destination> = {
  blog: { type: 'external', url: SITE.blogUrl },
  book: { type: 'external', url: SITE.bookUrl },
  notes: { type: 'external', url: SITE.bookUrl },
  github: { type: 'external', url: SITE.githubUrl },
}

const PUBLIC_DESTINATIONS = ['blog', 'book', 'github']

export const commandRegistry: TerminalCommand[] = [
  {
    name: 'help',
    description: '显示所有可用命令',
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
    name: 'ls',
    aliases: ['dir'],
    description: '列出当前或指定目录内容',
    usage: 'ls [path]',
    execute: (args, context) => {
      const targetPath = args[0]
        ? resolvePath(context.currentPath, args[0])
        : context.currentPath
      const items = listDirectory(targetPath)
      if (items.length === 0) {
        const node = getNodeByPath(targetPath)
        if (!node) {
          return { type: 'error', content: `ls: ${targetPath}: No such directory`, status: 'error' }
        }
        if (node.type === 'file') {
          return { type: 'error', content: `ls: ${targetPath}: Not a directory`, status: 'error' }
        }
        return { type: 'text', content: '(empty directory)' }
      }
      const list: ListItem[] = items.map((n) => ({
        name: n.name,
        type: n.type,
        path: n.path,
        description: n.description,
      }))
      return { type: 'list', content: list }
    },
  },
  {
    name: 'cd',
    description: '切换虚拟目录',
    usage: 'cd [path]',
    execute: (args, context) => {
      const target = args[0] ?? '~'
      const newPath = resolvePath(context.currentPath, target)
      const node = getNodeByPath(newPath)
      if (!node) {
        return { type: 'error', content: `cd: ${target}: No such directory`, status: 'error' }
      }
      if (node.type === 'file') {
        return { type: 'error', content: `cd: ${target}: Not a directory`, status: 'error' }
      }
      context.setPath(newPath)
      return { type: 'system', content: `moved to ${newPath}` }
    },
  },
  {
    name: 'pwd',
    description: '显示当前虚拟路径',
    usage: 'pwd',
    execute: (_args, context) => ({ type: 'text', content: context.currentPath }),
  },
  {
    name: 'cat',
    description: '查看文件内容',
    usage: 'cat <file>',
    execute: (args, context) => {
      if (!args[0]) {
        return { type: 'error', content: 'cat: missing file operand', status: 'error' }
      }
      const filePath = resolvePath(context.currentPath, args[0])
      const node = getNodeByPath(filePath)
      if (!node) {
        return { type: 'error', content: `cat: ${args[0]}: No such file`, status: 'error' }
      }
      if (node.type === 'directory') {
        return { type: 'error', content: `cat: ${args[0]}: Is a directory`, status: 'error' }
      }
      return { type: 'text', content: node.content ?? '(empty file)' }
    },
  },
  {
    name: 'open',
    aliases: ['goto', 'visit'],
    description: '打开外部站点',
    usage: 'open <name>',
    execute: (args) => {
      const name = args[0]?.toLowerCase()
      if (!name) {
        return { type: 'text', content: `Available destinations: ${PUBLIC_DESTINATIONS.join(', ')}` }
      }
      const dest = DESTINATIONS[name]
      if (!dest) {
        return {
          type: 'error',
          content: `open: unknown destination "${name}". Available: ${PUBLIC_DESTINATIONS.join(', ')}`,
          status: 'error',
        }
      }
      window.open(dest.url, '_blank', 'noopener,noreferrer')
      return { type: 'system', content: `opening ${name} (${dest.url})...` }
    },
  },
  {
    name: 'links',
    description: '列出站点链接',
    usage: 'links',
    execute: () => {
      const items: LinkOutputItem[] = HUB_LINKS.map((item) => ({
        label: item.label,
        href: item.href,
        description: item.description,
        external: item.external,
      }))
      return { type: 'links', content: items }
    },
  },
  {
    name: 'tree',
    description: '显示虚拟文件系统结构',
    usage: 'tree',
    execute: () => {
      function buildTree(node: typeof virtualFileSystem, prefix: string): string[] {
        const lines: string[] = []
        const children = node.children ?? []
        children.forEach((child, idx) => {
          const isLast = idx === children.length - 1
          const connector = isLast ? '└── ' : '├── '
          const childPrefix = isLast ? '    ' : '│   '
          lines.push(`${prefix}${connector}${child.name}${child.type === 'directory' ? '/' : ''}`)
          if (child.children) lines.push(...buildTree(child, prefix + childPrefix))
        })
        return lines
      }
      return { type: 'text', content: ['~/', ...buildTree(virtualFileSystem, '')].join('\n') }
    },
  },
  {
    name: 'theme',
    description: '查看或切换配色主题 (light | dark | system)',
    usage: 'theme [mode]',
    execute: (args, context) => {
      const arg = args[0]?.toLowerCase()
      if (!arg) {
        const mode = getThemeMode()
        const resolved = getResolvedTheme()
        return {
          type: 'text',
          content: `Current theme: ${mode}${mode === 'system' ? ` (${resolved})` : ''}\nUsage: theme <light|dark|system>`,
        }
      }
      if (arg !== 'light' && arg !== 'dark' && arg !== 'system') {
        return {
          type: 'error',
          content: `theme: invalid mode "${arg}". Expected: light, dark, or system`,
          status: 'error',
        }
      }
      context.setTheme(arg as ThemeMode)
      return { type: 'system', content: `theme set to ${arg}` }
    },
  },
  {
    name: 'whoami',
    description: '显示当前访客身份',
    usage: 'whoami',
    execute: () => ({
      type: 'text',
      content: `guest@${SITE.name} — visitor`,
    }),
  },
  {
    name: 'echo',
    description: '输出文本',
    usage: 'echo <text>',
    execute: (args) => ({ type: 'text', content: args.join(' ') }),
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

export function getAutocompleteSuggestion(rawInput: string, currentPath: string): string | null {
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
  const partial = parts[parts.length - 1] ?? ''

  if (cmd === 'open' || cmd === 'goto' || cmd === 'visit') {
    const match = PUBLIC_DESTINATIONS.find((dest) => dest.startsWith(partial.toLowerCase()))
    if (!match) return null
    return `${parts[0]} ${match}`
  }

  if (cmd === 'theme') {
    const modes: ThemeMode[] = ['light', 'dark', 'system']
    const match = modes.find((m) => m.startsWith(partial.toLowerCase()))
    if (!match) return null
    return `${parts[0]} ${match}`
  }

  if (cmd === 'cat' || cmd === 'cd' || cmd === 'ls') {
    const nodes = listDirectory(currentPath)
    const filtered = cmd === 'cd' ? nodes.filter((n) => n.type === 'directory') : nodes
    const match = filtered.find((n) => n.name.toLowerCase().startsWith(partial.toLowerCase()))
    if (!match) return null
    const suffix = match.type === 'directory' ? '/' : ''
    return `${parts.slice(0, -1).join(' ')} ${match.name}${suffix}`
  }

  return null
}
