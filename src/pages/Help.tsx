import type { ReactNode } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { container, focus, textLink } from '../components/layout'
import { PageHeader } from '../components/ui'
import { FaqPage } from './Faq'
import { NotFoundPage } from './NotFound'

// Placeholder policies, sizes and times: confirm every figure with the client before launch.

const prose = 'space-y-4 text-[15px]/relaxed text-ink lg:text-base/relaxed [&_h2]:pt-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-normal [&_h2]:tracking-[-0.02em] [&_h2]:text-ink'
const table = 'mt-4 w-full border-collapse text-left text-[15px] [&_td]:border-b [&_td]:border-seam [&_td]:py-3 [&_td]:pr-4 [&_th]:border-b [&_th]:border-ink [&_th]:pb-3 [&_th]:pr-4 [&_th]:font-medium [&_th]:text-ink'

const topics: { slug: string; label: string; title: string; content: ReactNode }[] = [
  // The FAQ page has its own layout (pages/Faq.tsx); this entry only puts it in the help menu
  { slug: 'faqs', label: 'FAQs', title: 'Questions, answered', content: null },
  {
    slug: 'shipping',
    label: 'Shipping and delivery',
    title: 'Shipping and delivery',
    content: (
      <div className={prose}>
        <p>Pieces are dispatched once they’re woven. You’ll get a tracking link by email and WhatsApp.</p>
        <table className={table}>
          <thead>
            <tr>
              <th scope="col">Where</th>
              <th scope="col">After dispatch</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Lagos</td><td>1 to 2 working days</td></tr>
            <tr><td>Rest of Nigeria</td><td>2 to 5 working days</td></tr>
            <tr><td>UK, Europe and North America</td><td>5 to 8 working days</td></tr>
            <tr><td>Rest of the world</td><td>7 to 12 working days</td></tr>
          </tbody>
        </table>
        <p>Delivery costs are shown at checkout. Orders sent outside Nigeria may have to pay customs duties or import taxes on arrival.</p>
      </div>
    ),
  },
  {
    slug: 'returns',
    label: 'Returns and exchanges',
    title: 'Returns and exchanges',
    content: (
      <div className={prose}>
        <p>Because every piece is woven to order in the colour you choose, we can’t accept returns for a change of mind.</p>
        <p>If something arrives damaged, faulty, or isn’t what you ordered, tell us within 7 days of delivery with a photo. We’ll repair it, re-weave it or refund you.</p>
        <p>
          To report a problem,{' '}
          <Link to="/contact" className={textLink}>
            contact us
          </Link>{' '}
          with your order number.
        </p>
      </div>
    ),
  },

]

/** /help/:topic: side navigation of help topics with the chosen topic on the right. */
export function HelpPage() {
  const { topic: slug = 'faqs' } = useParams()
  const topic = topics.find((t) => t.slug === slug)
  if (!topic) return <NotFoundPage />
  if (topic.slug === 'faqs') return <FaqPage />

  return (
    <>
      <PageHeader crumbs={[{ label: 'Help', to: '/help/faqs' }, { label: topic.label }]} title={topic.title} />
      <div className={`${container} grid gap-10 pb-20 lg:grid-cols-[14rem_1fr] lg:gap-16 lg:pb-28`}>
        <nav aria-label="Help topics" className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:sticky lg:top-28 lg:self-start">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {topics.map((t) => (
              <li key={t.slug}>
                <NavLink
                  to={`/help/${t.slug}`}
                  className={({ isActive }) =>
                    `block whitespace-nowrap rounded-full border px-4 py-2 text-sm lg:rounded-none lg:border-0 lg:border-l-2 lg:px-4 lg:text-[15px] ${focus} ${
                      isActive ? 'border-ink bg-ink text-paper lg:bg-transparent lg:font-medium lg:text-ink' : 'border-seam text-muted hover:text-ink lg:border-transparent'
                    }`
                  }
                >
                  {t.label}
                </NavLink>
              </li>
            ))}
            <li>
              <Link to="/contact" className={`block whitespace-nowrap rounded-full border border-seam px-4 py-2 text-sm text-muted hover:text-ink lg:rounded-none lg:border-0 lg:border-l-2 lg:border-transparent lg:text-[15px] ${focus}`}>
                Contact us
              </Link>
            </li>
          </ul>
        </nav>
        <div className="max-w-3xl">{topic.content}</div>
      </div>
    </>
  )
}
