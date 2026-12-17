// Turns the help pages' simple text (written in the admin) into paragraphs, lists, tables and links.
// Never uses raw HTML, so nothing typed in the admin can inject code into the page.
//
//   A blank line            → new paragraph
//   - bullet                → bulleted list
//   1. step                 → numbered list
//   Where | Cost            → table (first line is the headings)
//   [words](/help/returns)  → link (site paths, https:// addresses, mailto:, or "whatsapp" for the shop's WhatsApp)
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { textLink } from '../components/layout'
import { WhatsAppLink } from '../components/WhatsAppLink'

const tableClass =
  'mt-5 w-full border-collapse text-left text-ui [&_td]:border-b [&_td]:border-seam [&_td]:py-3.5 [&_td]:pr-4 [&_th]:border-b [&_th]:border-ink [&_th]:pb-3 [&_th]:pr-4 [&_th]:font-medium'

/** Text with [words](link) links. */
function inline(text: string, key: string): ReactNode[] {
  const parts: ReactNode[] = []
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g
  let last = 0
  let match: RegExpExecArray | null
  let n = 0
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    const [, label, href] = match
    const k = `${key}-${n++}`
    if (href === 'whatsapp') {
      parts.push(
        <WhatsAppLink key={k} message="Hello, Asòòkè Palace." className={textLink}>
          {label}
        </WhatsAppLink>,
      )
    } else if (href.startsWith('/')) {
      parts.push(
        <Link key={k} to={href} className={textLink}>
          {label}
        </Link>,
      )
    } else if (/^(https:\/\/|mailto:|tel:)/.test(href)) {
      parts.push(
        <a key={k} href={href} target={href.startsWith('https') ? '_blank' : undefined} rel="noreferrer" className={textLink}>
          {label}
        </a>,
      )
    } else {
      parts.push(label) // anything else shows as plain words
    }
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

const isBullet = (l: string) => /^\s*[-•]\s+/.test(l)
const isStep = (l: string) => /^\s*\d+[.)]\s+/.test(l)
const isRow = (l: string) => l.includes(' | ')

/** Renders the text as a list of blocks. Style the wrapper (spacing, list markers) where it's used. */
export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.split('\n').filter((l) => l.trim() !== ''))
  return (
    <>
      {blocks.map((lines, i) => {
        if (lines.length === 0) return null
        const key = `b${i}`
        if (lines.every(isBullet)) {
          return (
            <ul key={key}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-•]\s+/, ''), `${key}-${j}`)}</li>
              ))}
            </ul>
          )
        }
        if (lines.every(isStep)) {
          return (
            <ol key={key}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''), `${key}-${j}`)}</li>
              ))}
            </ol>
          )
        }
        if (lines.length > 1 && lines.every(isRow)) {
          const [head, ...rows] = lines.map((l) => l.split('|').map((c) => c.trim()))
          return (
            <table key={key} className={tableClass}>
              <thead>
                <tr>
                  {head!.map((c, j) => (
                    <th key={j} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, j) => (
                  <tr key={j}>
                    {r.map((c, k) => (
                      <td key={k}>{inline(c, `${key}-${j}-${k}`)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
        // A paragraph: single line breaks inside it stay as line breaks
        return (
          <p key={key}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l, `${key}-${j}`)}
              </span>
            ))}
          </p>
        )
      })}
    </>
  )
}
