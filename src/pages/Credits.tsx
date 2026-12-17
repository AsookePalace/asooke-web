import { container, pageBottom, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { photoCredits } from '../data/photos'

/** /credits: attribution for the openly licensed preview photos (required by CC BY and BY-SA). */
export function CreditsPage() {
  const entries = Object.entries(photoCredits).sort(([a], [b]) => a.localeCompare(b))
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Photo credits' }]}
        title="Photo credits"
        intro="Photos on this preview are openly licensed and used with thanks. They stand in until our own photography is ready."
      />
      <div className={`${container} ${pageBottom}`}>
        <ul className="max-w-3xl divide-y divide-seam border-y border-seam text-ui">
          {entries.map(([key, c]) => (
            <li key={key} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
              <span>
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noreferrer" className={textLink}>
                    Photo by {c.creator}
                  </a>
                ) : (
                  c.creator
                )}
                <span className="text-muted">, {c.source}</span>
              </span>
              <span className="text-muted">{c.license}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
