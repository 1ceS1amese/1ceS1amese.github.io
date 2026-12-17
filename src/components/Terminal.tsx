import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SITE } from '../config/site'
import { parseCommand } from '../features/terminal/command-parser'
import {
  findCommand,
  getAutocompleteSuggestion,
} from '../features/terminal/command-registry'
import type {
  CommandRecord,
  ReadmePayload,
  SingleLinkPayload,
  TerminalOutputType,
} from '../features/terminal/command-types'
import {
  getResolvedTheme,
  setThemeMode,
  subscribeThemeChange,
  toggleTheme,
} from '../features/theme/theme'
import { ChipButton, IconButton, Kbd, StatusPill } from './ui/Primitives'

let idCounter = 0
function nextId(): string {
  return String(++idCounter)
}

function makeRecord(
  input: string,
  outputType: TerminalOutputType,
  output: unknown,
  status: 'success' | 'error' = 'success',
): CommandRecord {
  return { id: nextId(), input, outputType, output, status }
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

function Prompt() {
  return (
    <span className="input-prompt">
      <span className="prompt-host">{SITE.name}</span>
      <span className="prompt-sep">:</span>
      <span className="prompt-path">~</span>
      <span className="prompt-dollar">$</span>
    </span>
  )
}

function OutputRenderer({ record }: { record: CommandRecord }) {
  const { outputType, output } = record

  if (outputType === 'error') {
    return <div className="output-error">{String(output)}</div>
  }

  if (outputType === 'system') {
    if (!output) return null
    return <div className="output-system">{String(output)}</div>
  }

  if (outputType === 'readme') {
    const data = output as ReadmePayload
    return (
      <div className="readme-output">
        <div className="readme-bio">{data.bio}</div>
        <div className="help-table">
          {data.links.map((item) => (
            <div key={item.label} className="help-row">
              <span className="help-cmd">{item.label}</span>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-accent-link"
              >
                <span>{item.text}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (outputType === 'link') {
    const data = output as SingleLinkPayload
    return (
      <div className="output-system">
        <span>{data.prefix}</span>
        <a
          href={data.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-accent-link"
        >
          <span>{data.text}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    )
  }

  if (outputType === 'multiline') {
    const rows = output as { cmd: string; desc: string }[]
    return (
      <div className="help-table">
        {rows.map((row) => (
          <div key={row.cmd} className="help-row">
            <span className="help-cmd">{row.cmd}</span>
            <span className="help-desc">{row.desc}</span>
          </div>
        ))}
      </div>
    )
  }

  return <div className="output-text">{String(output)}</div>
}

const QUICK_CMDS = ['help', 'readme', 'open blog', 'theme', 'clear']

export default function Terminal() {
  const [history, setHistory] = useState<CommandRecord[]>([])
  const [input, setInput] = useState('')
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [cmdHistIdx, setCmdHistIdx] = useState(-1)
  const [, setThemeTick] = useState(() => getResolvedTheme())

  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const suggestion = useMemo(() => getAutocompleteSuggestion(input), [input])
  const year = new Date().getFullYear()

  useEffect(() => {
    return subscribeThemeChange(() => {
      setThemeTick(getResolvedTheme())
    })
  }, [])

  useEffect(() => {
    const el = outputRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [history])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault()
          inputRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', handleGlobalKey)
    return () => window.removeEventListener('keydown', handleGlobalKey)
  }, [])

  const appendRecord = useCallback((record: CommandRecord) => {
    setHistory((prev) => [...prev, record])
  }, [])

  const executeInput = useCallback(
    (raw: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return

      setCmdHistory((prev) => [trimmed, ...prev.slice(0, 99)])
      setCmdHistIdx(-1)

      const parsed = parseCommand(trimmed)
      const command = findCommand(parsed.name)

      if (!command) {
        appendRecord(
          makeRecord(
            trimmed,
            'error',
            `未找到命令：${parsed.name}，输入 help 查看可用命令。`,
            'error',
          ),
        )
        return
      }

      const context = {
        clearHistory: () => setHistory([]),
        setTheme: (mode: 'light' | 'dark' | 'system') => {
          setThemeMode(mode)
        },
      }

      const result = command.execute(parsed.args, context, parsed.name)
      if (result.type === 'clear') return

      appendRecord(
        makeRecord(trimmed, result.type, result.content, result.status ?? 'success'),
      )
    },
    [appendRecord],
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      const val = input
      setInput('')
      executeInput(val)
      return
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setHistory([])
      return
    }
    if (e.key === 'Escape') {
      setInput('')
      setCmdHistIdx(-1)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (cmdHistory.length === 0) return
      const next = Math.min(cmdHistIdx + 1, cmdHistory.length - 1)
      setCmdHistIdx(next)
      setInput(cmdHistory[next] ?? '')
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = Math.max(cmdHistIdx - 1, -1)
      setCmdHistIdx(next)
      setInput(next === -1 ? '' : (cmdHistory[next] ?? ''))
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      if (suggestion) setInput(suggestion)
    }
  }

  function handleOutputClick() {
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) return
    inputRef.current?.focus()
  }

  return (
    <div className="fullscreen-shell">
      <header className="terminal-topbar">
        <div className="terminal-topbar-left">
          <a href="./" className="brand-link">
            <span className="brand-glyph" aria-hidden="true">&gt;_</span>
            <span>{SITE.name}</span>
          </a>
          <span className="topbar-divider" aria-hidden="true">/</span>
          <StatusPill label="shell" />
          <span className="terminal-path-pill">~</span>
        </div>

        <div className="terminal-topbar-actions">
          <ChipButton variant="subtle" onClick={() => setHistory([])}>
            清屏
          </ChipButton>
          <IconButton onClick={() => toggleTheme()} title="切换明暗主题">
            <span className="theme-toggle-moon">
              <MoonIcon />
              <span className="sr-only">切换到深色模式</span>
            </span>
            <span className="theme-toggle-sun">
              <SunIcon />
              <span className="sr-only">切换到浅色模式</span>
            </span>
          </IconButton>
        </div>
      </header>

      <main
        id="main-content"
        className="terminal-viewport"
        ref={outputRef}
        onClick={handleOutputClick}
        aria-label="交互式终端"
      >
        <div className="terminal-stream">
          {history.map((record) => (
            <div key={record.id} className="terminal-entry">
              {record.input && (
                <div className="terminal-prompt-line">
                  <Prompt />
                  <span className="prompt-input-text">{record.input}</span>
                </div>
              )}
              <OutputRenderer record={record} />
            </div>
          ))}

          <div className="terminal-active-line">
            <Prompt />
            <label htmlFor="terminal-command-input" className="sr-only">
              终端命令输入
            </label>
            <input
              id="terminal-command-input"
              ref={inputRef}
              className="terminal-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入命令，如 help..."
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              enterKeyHint="send"
            />
            {suggestion && suggestion.trim() !== input.trim() && (
              <button
                type="button"
                className="terminal-hint-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  setInput(suggestion)
                  inputRef.current?.focus()
                }}
                title="点击或按 Tab 补全"
              >
                <span>{suggestion.trim()}</span>
                <Kbd>Tab</Kbd>
              </button>
            )}
          </div>
        </div>
      </main>

      <footer className="terminal-dock">
        <div className="terminal-quickbar" aria-label="快捷命令">
          {QUICK_CMDS.map((cmd) => (
            <ChipButton
              key={cmd}
              onClick={() => {
                executeInput(cmd)
                inputRef.current?.focus()
              }}
            >
              {cmd}
            </ChipButton>
          ))}
        </div>

        <div className="terminal-dock-meta">
          <div className="terminal-shortcuts" aria-hidden="true">
            <span className="shortcut-item">
              <Kbd>Tab</Kbd> 补全
            </span>
            <span className="shortcut-item">
              <Kbd>↑↓</Kbd> 历史
            </span>
            <span className="shortcut-item">
              <Kbd>Ctrl+L</Kbd> 清屏
            </span>
          </div>
          <span className="dock-copyright">© {year} {SITE.author}</span>
        </div>
      </footer>
    </div>
  )
}
