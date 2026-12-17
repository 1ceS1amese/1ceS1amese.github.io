export interface NavItem {
  label: string
  href: string
  external?: boolean
  description?: string
}

export const SITE = {
  name: '1ceS1amese',
  tagline: '個人の世界',
  bio: 'Software Engineering student interested in AI, cryptography, and network security. SU member.',
  author: '1ceS1amese',
  githubUrl: 'https://github.com/1ceS1amese',
  blogUrl: 'https://blog.1ces1amese.cn/',
  bookUrl: 'https://docs.1ces1amese.cn/',
} as const

export const NAV_ITEMS: NavItem[] = [
  { label: 'Blog', href: SITE.blogUrl, external: true, description: '技术博客与文章记录' },
  { label: 'Book', href: SITE.bookUrl, external: true, description: '知识库与个人笔记' },
  { label: 'GitHub', href: SITE.githubUrl, external: true, description: '开源项目与代码仓库' },
]

export const HUB_LINKS: NavItem[] = [
  { label: 'Blog', href: SITE.blogUrl, external: true, description: '技术博客 · blog.1ces1amese.cn' },
  { label: 'Book', href: SITE.bookUrl, external: true, description: '文档笔记 · docs.1ces1amese.cn' },
  { label: 'GitHub', href: SITE.githubUrl, external: true, description: '开源代码 · github.com/1ceS1amese' },
]
