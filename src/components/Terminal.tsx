import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SITE } from '../config/site'
import { parseCommand } from '../features/terminal/command-parser'
import {
  findCommand,
  getAutocompleteSuggestion,
} from '../features/terminal/command-registry'
import type {
  CommandRecord,
  LinkOutputItem,
  ListItem,
  TerminalOutputType,
} from '../features/terminal/command-types'
import { setThemeMode } from '../features/theme/theme'
import { Badge, ChipButton, Kbd, StatusPill } from './ui/Primitives'

let idCounter = 0
function nextId(): string {
  return String(++idCounter)
}

function makeRecord(
  input: string,
  path: string,
  outputType: TerminalOutputType,
  output: unknown,
  status: 'success' | 'error' = 'success',
): CommandRecord {
  return { id: nextId(), input, path, outputType, output, status }
}

function Prompt({ path }: { path: string }) {
  return (
    <span className="input-prompt">
      <span className="prompt-host">{SITE.name}</span>
      <span className="prompt-sep">:</span>
      <span className="prompt-path">{path}</span>
      <span className="prompt-dollar">$</span>
    </span>
  )
}

interface OutputRendererProps {
  record: CommandRecord
  onRunCommand: (cmd: string) => void
}

function OutputRenderer({ record, onRunCommand }: OutputRendererProps) {
  const { outputType, output } = record

  if (outputType === 'error') {
    return <div className="output-error">{String(output)}</div>
  }

  if (outputType === 'system') {
    if (!output) return null
    return <div className="output-system">{String(output)}</div>
  }

  if (outputType === 'list') {
    const items = output as ListItem[]
    return (
      <div className="ls-grid">
        {items.map((item) => {
          const isDir = item.type === 'directory'
          const actionCmd = isDir ? `cd ${item.name}` : `cat ${item.name}`
          return (
            <div key={item.path} className="ls-item">
              <Badge tone={isDir ? 'dir' : 'file'}>{isDir ? 'dir' : 'file'}</Badge>
              <button
                type="button"
                className={`ls-btn ${isDir ? 'ls-name-dir' : 'ls-name-file'}`}
                onClick={() => onRunCommand(actionCmd)}
                title={actionCmd}
              >
                {item.name}
                {isDir ? '/' : ''}
              </button>
              {item.description && <span className="ls-desc">{item.description}</span>}
            </div>
          )
        })}
      </div>
    )
  }

  if (outputType === 'links') {
    const items = output as LinkOutputItem[]
    return (
      <div className="help-table">
        {items.map((item) => (
          <div key={item.label} className="help-row">
            <a
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              className="inline-accent-link help-cmd"
            >
              {item.label}
              {item.external && <span aria-hidden="true">↗</span>}
            </a>
            <span className="help-desc">{item.description ?? item.href}</span>
          </div>
        ))}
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

const QUICK_CMDS = [
  'help',
  'ls',
  'tree',
  'cat README.md',
  'links',
  'open blog',
  'open book',
]

export default function Terminal() {
  const [history, setHistory] = useState<CommandRecord[]>([])
  const [currentPath, setCurrentPath] = useState('~')
  const [input, setInput] = useState('')
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [cmdHistIdx, setCmdHistIdx] = useState(-1)

  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const suggestion = useMemo(
    () => getAutocompleteSuggestion(input, currentPath),
    [input, currentPath],
  )

  useEffect(() => {
    const el = outputRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [history])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Global shortcut: press '/' outside input to focus terminal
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
    async (raw: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return

      const pathAtExecution = currentPath
      setCmdHistory((prev) => [trimmed, ...prev.slice(0, 99)])
      setCmdHistIdx(-1)

      const parsed = parseCommand(trimmed)
      const command = findCommand(parsed.name)

      if (!command) {
        appendRecord(
          makeRecord(
            trimmed,
            pathAtExecution,
            'error',
            `command not found: ${parsed.name}. Type 'help' for available commands.`,
            'error',
          ),
        )
        return
      }

      const context = {
        currentPath: pathAtExecution,
        setPath: setCurrentPath,
        clearHistory: () => setHistory([]),
        setTheme: (mode: 'light' | 'dark' | 'system') => {
          setThemeMode(mode)
        },
      }

      const result = await command.execute(parsed.args, context)
      if (result.type === 'clear') return

      appendRecord(
        makeRecord(
          trimmed,
          pathAtExecution,
          result.type,
          result.content,
          result.status ?? 'success',
        ),
      )
    },
    [currentPath, appendRecord],
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      const val = input
      setInput('')
      void executeInput(val)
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
    <section className="terminal-card" aria-label="Interactive terminal">
      <div className="terminal-bar">
        <div className="terminal-bar-left">
          <StatusPill label="shell" />
          <span className="terminal-path-pill" aria-live="polite">
            {currentPath}
          </span>
        </div>
        <div className="terminal-bar-actions">
          {currentPath !== '~' && (
            <ChipButton variant="subtle" onClick={() => void executeInput('cd ~')}>
              cd ~
            </ChipButton>
          )}
          <ChipButton variant="subtle" onClick={() => setHistory([])}>
            clear
          </ChipButton>
        </div>
      </div>

      <div
        className="terminal-output"
        ref={outputRef}
        onClick={handleOutputClick}
      >
        {history.map((record) => (
          <div key={record.id} className="terminal-entry">
            {record.input && (
              <div className="terminal-prompt-line">
                <Prompt path={record.path} />
                <span className="prompt-input-text">{record.input}</span>
              </div>
            )}
            <OutputRenderer
              record={record}
              onRunCommand={(cmd) => {
                void executeInput(cmd)
                inputRef.current?.focus()
              }}
            />
          </div>
        ))}

        <div className="terminal-active-line">
          <Prompt path={currentPath} />
          <label htmlFor="terminal-command-input" className="sr-only">
            Terminal command input
          </label>
          <input
            id="terminal-command-input"
            ref={inputRef}
            className="terminal-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="type a command..."
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
          />
          {suggestion && suggestion.trim() !== input.trim() && (
            <span className="terminal-hint-pill" aria-hidden="true">
              <span>{suggestion.trim()}</span>
              <Kbd>Tab</Kbd>
            </span>
          )}
        </div>
      </div>

      <div className="terminal-dock">
        <div className="terminal-quickbar" aria-label="Quick commands">
          {QUICK_CMDS.map((cmd) => (
            <ChipButton
              key={cmd}
              onClick={() => {
                void executeInput(cmd)
                inputRef.current?.focus()
              }}
            >
              {cmd}
            </ChipButton>
          ))}
        </div>

        <div className="terminal-shortcuts" aria-hidden="true">
          <span className="shortcut-item">
            <Kbd>Tab</Kbd> complete
          </span>
          <span className="shortcut-item">
            <Kbd>↑↓</Kbd> history
          </span>
          <span className="shortcut-item">
            <Kbd>Ctrl+L</Kbd> clear
          </span>
        </div>
      </div>
    </section>
  )
}
