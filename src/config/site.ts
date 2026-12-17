export interface NavItem {
  label: string
  href: string
}

export const SITE = {
  name: '1ceS1amese',
  bio: '软件工程在读，关注 AI、密码学与网络安全，SU 成员。',
  author: '1ceS1amese',
  blogHost: 'blog.1ces1amese.cn',
  blogUrl: 'https://blog.1ces1amese.cn/',
  githubHost: 'github.com/1ceS1amese',
  githubUrl: 'https://github.com/1ceS1amese',
} as const

export const NAV_ITEMS: NavItem[] = [
  { label: SITE.blogHost, href: SITE.blogUrl },
  { label: 'GitHub', href: SITE.githubUrl },
]
