import { useEffect, useState, type ReactNode } from 'react'
import { NAV_ITEMS, SITE } from '../config/site'
import { getResolvedTheme, subscribeThemeChange, toggleTheme } from '../features/theme/theme'
import { IconButton } from './ui/Primitives'

interface SiteLayoutProps {
  children: ReactNode
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

export default function SiteLayout({ children }: SiteLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [, setThemeTick] = useState(() => getResolvedTheme())

  useEffect(() => {
    return subscribeThemeChange(() => {
      setThemeTick(getResolvedTheme())
    })
  }, [])

  const year = new Date().getFullYear()

  const renderNavLink = (item: (typeof NAV_ITEMS)[number]) => (
    <a
      key={item.label}
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className="nav-link"
      onClick={() => setMenuOpen(false)}
    >
      <span>{item.label}</span>
      <span className="nav-ext-icon" aria-hidden="true">↗</span>
    </a>
  )

  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="site-header">
        <div className="app-container">
          <div className="header-inner">
            <a href="./" className="brand-link">
              <span className="brand-glyph" aria-hidden="true">&gt;_</span>
              <span>{SITE.name}</span>
            </a>

            <div className="header-controls">
              <nav className="desktop-nav" aria-label="Primary navigation">
                {NAV_ITEMS.map(renderNavLink)}
              </nav>

              <IconButton
                onClick={() => toggleTheme()}
                title="Toggle color scheme"
              >
                <span className="theme-toggle-moon">
                  <MoonIcon />
                  <span className="sr-only">Switch to dark theme</span>
                </span>
                <span className="theme-toggle-sun">
                  <SunIcon />
                  <span className="sr-only">Switch to light theme</span>
                </span>
              </IconButton>

              <IconButton
                className="mobile-menu-btn"
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                {menuOpen ? <CloseIcon /> : <MenuIcon />}
              </IconButton>
            </div>
          </div>

          {menuOpen && (
            <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
              {NAV_ITEMS.map(renderNavLink)}
            </nav>
          )}
        </div>
      </header>

      <main id="main-content" className="site-main app-container">
        {children}
      </main>

      <footer className="site-footer app-container">
        <div className="footer-inner">
          <span>© {year} {SITE.author}</span>
          <div className="footer-links">
            <a href={SITE.blogUrl} target="_blank" rel="noopener noreferrer" className="footer-link">
              Blog
            </a>
            <a href={SITE.bookUrl} target="_blank" rel="noopener noreferrer" className="footer-link">
              Book
            </a>
            <a href={SITE.githubUrl} target="_blank" rel="noopener noreferrer" className="footer-link">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
