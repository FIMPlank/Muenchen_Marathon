import type { ReactNode } from 'react'

/** Tiny, safe markdown subset for the Info page: # headings, - lists, [text](https://…), **bold**, bare links. No raw HTML. */
export interface MdSection {
  title: string | null
  blocks: MdBlock[]
}
export type MdBlock = { t: 'h'; level: number; text: string } | { t: 'p'; text: string } | { t: 'ul'; items: string[] }

export function parseMarkdown(src: string): MdSection[] {
  const sections: MdSection[] = []
  let cur: MdSection = { title: null, blocks: [] }
  let para: string[] = []
  let list: string[] | null = null
  const flushPara = () => {
    if (para.length) cur.blocks.push({ t: 'p', text: para.join(' ') })
    para = []
  }
  const flushList = () => {
    if (list?.length) cur.blocks.push({ t: 'ul', items: list })
    list = null
  }
  const push = () => {
    flushPara()
    flushList()
    if (cur.title || cur.blocks.length) sections.push(cur)
  }
  for (const raw of src.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd()
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    const li = /^\s*[-*•]\s+(.*)$/.exec(line)
    if (h) {
      flushPara()
      flushList()
      if (h[1].length === 1) {
        push()
        cur = { title: h[2], blocks: [] }
      } else cur.blocks.push({ t: 'h', level: h[1].length, text: h[2] })
    } else if (li) {
      flushPara()
      ;(list ??= []).push(li[1])
    } else if (!line.trim()) {
      flushPara()
      flushList()
    } else {
      flushList()
      para.push(line.trim())
    }
  }
  push()
  return sections
}

const INLINE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)])|\*\*([^*]+)\*\*/g

export function Inline({ text }: { text: string }): ReactNode {
  const out: ReactNode[] = []
  let last = 0
  let k = 0
  for (const m of text.matchAll(INLINE)) {
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    if (m[4]) out.push(<strong key={k++}>{m[4]}</strong>)
    else {
      const href = m[2] ?? m[3]
      out.push(
        <a key={k++} href={href} target="_blank" rel="noopener noreferrer" className="cbc-link break-words font-semibold underline decoration-2 underline-offset-[3px]">
          {m[1] ?? href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
        </a>,
      )
    }
    last = i + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return <>{out}</>
}

export function MarkdownBlocks({ blocks }: { blocks: MdBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) =>
        b.t === 'h' ? (
          <h3 key={i} className="font-condensed pt-2 text-[1rem] tracking-[0.14em]">
            <Inline text={b.text} />
          </h3>
        ) : b.t === 'p' ? (
          <p key={i} className="font-serif text-[1.2rem] leading-snug text-paper-dim">
            <Inline text={b.text} />
          </p>
        ) : (
          <ul key={i} className="space-y-2">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-3 text-[1.05rem] leading-snug text-paper-dim">
                <span className="mt-[0.5em] h-2 w-2 shrink-0 rounded-full bg-race-500" aria-hidden />
                <span className="min-w-0"><Inline text={it} /></span>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  )
}
