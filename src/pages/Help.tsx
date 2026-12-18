import type { ReactNode } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { container, focus, focusOnDark, sectionY } from '../components/layout'
import { RichText } from '../lib/richText'
import { useStorefront } from '../state/storefront'
import { FaqPage } from './Faq'
import { NotFoundPage } from './NotFound'

const prose =
  'text-ui/relaxed text-ink lg:text-base/relaxed [&>*+*]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5'

/** One titled block of a policy page, separated by a fine rule. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-seam pt-8 first:border-t-0 first:pt-0">
      <h2 className="font-display text-2xl tracking-[-0.02em] lg:text-3xl">{title}</h2>
      <div className={`mt-4 ${prose}`}>{children}</div>
    </section>
  )
}

/** The help menu. The words of each page are edited in the admin (Help pages); the FAQ has its own layout. */
const topics = [
  { slug: 'faqs', label: 'FAQs' },
  { slug: 'shipping', label: 'Shipping and delivery' },
  { slug: 'returns', label: 'Returns and exchanges' },
  { slug: 'privacy', label: 'Privacy policy' },
  { slug: 'terms', label: 'Terms of sale' },
] as const

/** /help/:topic: a solid black header with the title, then the help menu beside the policy text. */
export function HelpPage() {
  const { topic: slug = 'faqs' } = useParams()
  const { help } = useStorefront()
  const topic = topics.find((t) => t.slug === slug)
  if (!topic) return <NotFoundPage />
  if (topic.slug === 'faqs') return <FaqPage />
  const page = help[topic.slug]

  return (
    <>
      <header className="bg-wine-deep text-paper">
        <div className={`${container} pt-12 pb-14 lg:pt-16 lg:pb-20`}>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 text-sm text-paper/60">
              <li>
                <Link to="/" className={`hover:text-paper ${focusOnDark}`}>
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/help/faqs" className={`hover:text-paper ${focusOnDark}`}>
                  Help
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-paper">
                {topic.label}
              </li>
            </ol>
          </nav>
          <p className="mt-10 text-tag font-semibold tracking-[0.12em] uppercase lg:mt-14">Help</p>
          <h1 className="mt-3 font-display text-4xl/[1.05] tracking-[-0.02em] sm:text-5xl/[1.05] lg:text-6xl/[1]">{topic.label}</h1>
          {page.summary && <p className="mt-4 max-w-xl text-ui/relaxed text-paper/75 lg:text-base/relaxed">{page.summary}</p>}
        </div>
      </header>

      <div className={`${container} grid gap-10 ${sectionY} lg:grid-cols-12`}>
        <nav aria-label="Help topics" className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:sticky lg:top-36 lg:col-span-3 lg:self-start">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {topics.map((t) => (
              <li key={t.slug}>
                <NavLink
                  to={`/help/${t.slug}`}
                  className={({ isActive }) =>
                    `block whitespace-nowrap rounded-full border px-4 py-2 text-sm lg:rounded-none lg:border-0 lg:border-l-2 lg:px-4 lg:text-ui ${focus} ${
                      isActive ? 'border-ink bg-ink text-paper lg:bg-transparent lg:font-medium lg:text-ink' : 'border-seam text-muted hover:text-ink lg:border-transparent'
                    }`
                  }
                >
                  {t.label}
                </NavLink>
              </li>
            ))}
            <li>
              <Link to="/contact" className={`block whitespace-nowrap rounded-full border border-seam px-4 py-2 text-sm text-muted hover:text-ink lg:rounded-none lg:border-0 lg:border-l-2 lg:border-transparent lg:text-ui ${focus}`}>
                Contact us
              </Link>
            </li>
          </ul>
        </nav>
        <div className="max-w-3xl space-y-12 lg:col-span-8 lg:col-start-5">
          {page.sections.map((section, i) => (
            <Block key={i} title={section.title}>
              <RichText text={section.body} />
            </Block>
          ))}
        </div>
      </div>
    </>
  )
}
