/**
 * One-click symbol & LaTeX snippet toolbar for Sinhala + arithmetic/math authoring.
 * Inserts the chosen token directly at the cursor position of the bound textarea/input.
 */

const SNIPPETS = [
  { label: '×', title: 'Multiply', insert: '×' },
  { label: '÷', title: 'Divide', insert: '÷' },
  { label: '±', title: 'Plus-Minus', insert: '±' },
  { label: '√', title: 'Square root symbol', insert: '√' },
  { label: '²', title: 'Squared', insert: '²' },
  { label: '³', title: 'Cubed', insert: '³' },
  { label: '≤', title: 'Less or equal', insert: '≤' },
  { label: '≥', title: 'Greater or equal', insert: '≥' },
  { label: '≠', title: 'Not equal', insert: '≠' },
  { label: '≈', title: 'Approximately equal', insert: '≈' },
  { label: 'π', title: 'Pi', insert: 'π' },
  { label: '°', title: 'Degree', insert: '°' },
  { label: '→', title: 'Arrow', insert: '→' },
  { label: '⇒', title: 'Implies', insert: '⇒' },
  { label: '∴', title: 'Therefore', insert: '∴' },
  { label: 'Δ', title: 'Delta', insert: 'Δ' },
  { label: 'θ', title: 'Theta', insert: 'θ' },
  { label: 'α', title: 'Alpha', insert: 'α' },
  { label: 'β', title: 'Beta', insert: 'β' },
  { label: '∑', title: 'Summation', insert: '∑' },
  { label: 'a/b', title: 'Inline LaTeX fraction', insert: '$\\frac{a}{b}$' },
  { label: '√x', title: 'Inline LaTeX square root', insert: '$\\sqrt{x}$' },
  { label: 'xⁿ', title: 'Inline LaTeX power', insert: '$x^{n}$' },
  { label: '$…$', title: 'Inline math block', insert: '$ $' },
  { label: '$$…$$', title: 'Centered equation block', insert: '\n$$\n\n$$\n' },
]

export default function MathToolbar({ value = '', onChange, inputRef }) {
  function insertSnippet(snippet) {
    const el = inputRef?.current
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = value.slice(0, start) + snippet + value.slice(end)
      onChange(next)
      requestAnimationFrame(() => {
        el.focus()
        const cursor = start + snippet.length
        el.setSelectionRange(cursor, cursor)
      })
    } else {
      onChange((value || '') + snippet)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 4,
        padding: '6px 8px',
        background: '#F1F5F2',
        border: '1.5px solid #D5E3D8',
        borderBottom: 'none',
        borderRadius: '12px 12px 0 0',
      }}
    >
      <span
        style={{
          fontSize: '0.66rem',
          fontWeight: 800,
          color: '#4E7A56',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          display: 'inline-flex',
          alignItems: 'center',
          marginRight: 4,
        }}
      >
        Math:
      </span>
      {SNIPPETS.map(s => (
        <button
          key={s.label}
          type="button"
          title={s.title}
          onClick={() => insertSnippet(s.insert)}
          style={{
            padding: '2px 7px',
            borderRadius: 6,
            border: '1px solid #C6D8C9',
            background: '#FFFFFF',
            color: '#1E3A23',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            lineHeight: 1.4,
            fontFamily: "'Noto Sans Sinhala', 'Plus Jakarta Sans', sans-serif",
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}
