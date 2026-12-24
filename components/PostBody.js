// Renders a post written in plain text: "## heading", "- list item", [link](https://…),
// blank line = new paragraph. Builds React elements, so nothing typed can become HTML.
function inline(s) {
  const out = []
  let last = 0
  for (const m of s.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g)) {
    out.push(s.slice(last, m.index), <a key={m.index} href={m[2]} {...(m[2].startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>{m[1]}</a>)
    last = m.index + m[0].length
  }
  return [...out, s.slice(last)]
}

export default function PostBody({ text }) {
  const blocks = []
  for (const line of String(text || '').split(/\r?\n/)) {
    const t = line.trim()
    const prev = blocks[blocks.length - 1]
    if (!t) blocks.push({ type: 'gap' })
    else if (t.startsWith('## ')) blocks.push({ type: 'h2', lines: [t.slice(3)] })
    else {
      const type = t.startsWith('- ') ? 'ul' : 'p'
      const v = type === 'ul' ? t.slice(2) : t
      if (prev?.type === type) prev.lines.push(v)
      else blocks.push({ type, lines: [v] })
    }
  }
  return blocks.filter((b) => b.type !== 'gap').map((b, i) =>
    b.type === 'h2' ? <h2 key={i}>{inline(b.lines[0])}</h2>
      : b.type === 'ul' ? <ul key={i}>{b.lines.map((l, j) => <li key={j}>{inline(l)}</li>)}</ul>
        : <p key={i}>{b.lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}</p>)
}
