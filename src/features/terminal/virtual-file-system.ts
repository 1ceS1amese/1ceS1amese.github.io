import { SITE } from '../../config/site'

export interface VirtualNode {
  name: string
  type: 'file' | 'directory'
  path: string
  description?: string
  content?: string
  children?: VirtualNode[]
}

export const virtualFileSystem: VirtualNode = {
  name: '~',
  type: 'directory',
  path: '~',
  description: '主目录',
  children: [
    {
      name: 'README.md',
      type: 'file',
      path: '~/README.md',
      description: '个人简介',
      content: `# ${SITE.name}

${SITE.bio}

Blog   : ${SITE.blogUrl}
Book   : ${SITE.bookUrl}
GitHub : ${SITE.githubUrl}

Type 'open blog' or 'open book' to visit.`,
    },
    {
      name: 'blog',
      type: 'directory',
      path: '~/blog',
      description: '技术博客',
      children: [
        {
          name: 'README.md',
          type: 'file',
          path: '~/blog/README.md',
          description: '博客入口',
          content: `# Blog

Personal writing on software engineering, security, and tools.
URL: ${SITE.blogUrl}

Type 'open blog' to visit.`,
        },
      ],
    },
    {
      name: 'book',
      type: 'directory',
      path: '~/book',
      description: '个人笔记与文档库',
      children: [
        {
          name: 'README.md',
          type: 'file',
          path: '~/book/README.md',
          description: '笔记库入口',
          content: `# Book

A structured collection of study notes and handbooks.
URL: ${SITE.bookUrl}

Type 'open book' to visit.`,
        },
      ],
    },
  ],
}

export function getNodeByPath(path: string): VirtualNode | null {
  const normalized = path === '~' ? '~' : path.replace(/\/+$/, '')
  if (normalized === '~') return virtualFileSystem
  if (!normalized.startsWith('~/')) return null
  const parts = normalized.slice(2).split('/').filter(Boolean)
  let current: VirtualNode = virtualFileSystem
  for (const part of parts) {
    const child = current.children?.find((c) => c.name === part)
    if (!child) return null
    current = child
  }
  return current
}

export function listDirectory(path: string): VirtualNode[] {
  const node = getNodeByPath(path)
  if (!node || node.type !== 'directory') return []
  return node.children ?? []
}

export function resolvePath(current: string, target: string): string {
  const trimmed = target.trim()
  if (!trimmed || trimmed === '~') return '~'

  const baseParts = trimmed.startsWith('~/')
    ? []
    : current === '~'
      ? []
      : current.slice(2).split('/').filter(Boolean)

  const segments = (trimmed.startsWith('~/') ? trimmed.slice(2) : trimmed)
    .split('/')
    .filter(Boolean)

  for (const seg of segments) {
    if (seg === '.') continue
    if (seg === '..') {
      baseParts.pop()
    } else {
      baseParts.push(seg)
    }
  }

  return baseParts.length === 0 ? '~' : `~/${baseParts.join('/')}`
}
