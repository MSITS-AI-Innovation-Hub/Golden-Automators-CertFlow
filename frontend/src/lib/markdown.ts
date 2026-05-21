import type { ReactNode } from 'react'
import { createElement, Fragment } from 'react'

export function renderMarkdown(text: string): ReactNode {
  const lines = text.split('\n')
  const out: ReactNode[] = []
  let listBuffer: ReactNode[] = []
  let codeBuffer: string[] | null = null
  let key = 0

  const flushList = () => {
    if (listBuffer.length) {
      out.push(
        createElement(
          'ul',
          {
            key: `list-${key++}`,
            className: 'list-disc pl-5 space-y-1 my-2 marker:text-text-dim',
          },
          ...listBuffer,
        ),
      )
      listBuffer = []
    }
  }

  const flushCode = () => {
    if (codeBuffer !== null) {
      out.push(
        createElement(
          'pre',
          {
            key: `code-${key++}`,
            className:
              'my-2 p-3 bg-bg border border-border rounded text-xs font-mono text-text overflow-x-auto',
          },
          codeBuffer.join('\n'),
        ),
      )
      codeBuffer = null
    }
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (codeBuffer === null) {
        flushList()
        codeBuffer = []
      } else {
        flushCode()
      }
      continue
    }
    if (codeBuffer !== null) {
      codeBuffer.push(line)
      continue
    }
    if (line.startsWith('- ')) {
      listBuffer.push(
        createElement(
          'li',
          { key: `li-${key++}`, className: 'text-sm leading-relaxed' },
          formatInline(line.slice(2)),
        ),
      )
      continue
    }
    flushList()
    if (line.trim() === '') {
      out.push(createElement('div', { key: `sp-${key++}`, className: 'h-2' }))
    } else if (/^\d+\.\s/.test(line)) {
      out.push(
        createElement(
          'p',
          {
            key: `num-${key++}`,
            className: 'text-sm leading-relaxed my-1',
          },
          formatInline(line),
        ),
      )
    } else {
      out.push(
        createElement(
          'p',
          {
            key: `p-${key++}`,
            className: 'text-sm leading-relaxed my-1',
          },
          formatInline(line),
        ),
      )
    }
  }
  flushList()
  flushCode()
  return createElement(Fragment, null, ...out)
}

function formatInline(text: string): ReactNode {
  const parts: ReactNode[] = []
  let remaining = text
  let key = 0
  while (remaining.length) {
    const bold = /\*\*([^*]+)\*\*/.exec(remaining)
    const code = /`([^`]+)`/.exec(remaining)
    const next =
      bold && code
        ? bold.index < code.index
          ? { match: bold, tag: 'strong' }
          : { match: code, tag: 'code' }
        : bold
          ? { match: bold, tag: 'strong' }
          : code
            ? { match: code, tag: 'code' }
            : null
    if (!next) {
      parts.push(remaining)
      break
    }
    if (next.match.index > 0) parts.push(remaining.slice(0, next.match.index))
    parts.push(
      createElement(
        next.tag,
        {
          key: `inl-${key++}`,
          className:
            next.tag === 'code'
              ? 'font-mono text-accent text-[12px] px-1 py-0.5 rounded bg-bg border border-border'
              : 'font-semibold text-text',
        },
        next.match[1],
      ),
    )
    remaining = remaining.slice(next.match.index + next.match[0].length)
  }
  return createElement(Fragment, null, ...parts)
}
