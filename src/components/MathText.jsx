import 'katex/dist/katex.min.css'
import katex from 'katex'

/**
 * Production-grade renderer for Sinhala, English, Unicode arithmetic, and LaTeX math.
 *
 * Supported math delimiters:
 *   - Display / block math: $$ ... $$ or \[ ... \]
 *   - Inline math:          $ ... $  or \( ... \)
 *
 * Safely preserves newlines, Sinhala Unicode glyphs, and plain arithmetic symbols
 * (e.g. +, -, ×, ÷, *, /, =, ≤, ≥, ≠, ±, √, π, ², ³).
 * Malformed LaTeX never crashes the component (throwOnError: false).
 */

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+(?<!\s)\$)/g

function renderKatexSafe(expression, displayMode) {
  try {
    return katex.renderToString(expression.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      errorColor: '#dc2626',
    })
  } catch {
    return null
  }
}

export default function MathText({ text = '', className = '' }) {
  if (text === null || text === undefined || text === '') return null
  const raw = String(text)

  const parts = raw.split(MATH_TOKEN_RE)

  return (
    <span
      className={`math-text ${className}`}
      style={{
        fontFamily: "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {parts.map((part, index) => {
        if (!part) return null

        // Block math: $$ ... $$ or \[ ... \]
        if (
          (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) ||
          (part.startsWith('\\[') && part.endsWith('\\]') && part.length > 4)
        ) {
          const expr = part.slice(2, -2)
          const html = renderKatexSafe(expr, true)
          if (html === null) {
            return <span key={index}>{part}</span>
          }
          return (
            <span
              key={index}
              className="math-block"
              style={{
                display: 'block',
                overflowX: 'auto',
                overflowY: 'hidden',
                padding: '6px 2px',
                margin: '6px 0',
                textAlign: 'center',
              }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        }

        // Inline math: $ ... $ or \( ... \)
        if (
          (part.startsWith('$') && part.endsWith('$') && part.length > 2) ||
          (part.startsWith('\\(') && part.endsWith('\\)') && part.length > 4)
        ) {
          const expr = part.startsWith('\\(') ? part.slice(2, -2) : part.slice(1, -1)
          const html = renderKatexSafe(expr, false)
          if (html === null) {
            return <span key={index}>{part}</span>
          }
          return (
            <span
              key={index}
              className="math-inline"
              style={{ display: 'inline-block', verticalAlign: 'middle', maxWidth: '100%', overflowX: 'auto' }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        }

        // Plain text (Sinhala / English / Unicode arithmetic)
        return <span key={index}>{part}</span>
      })}
    </span>
  )
}
