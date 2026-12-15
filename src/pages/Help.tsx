import type { ReactNode } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { container, focus, focusOnDark, textLink } from '../components/layout'
import { asoEbiMinimum } from '../data/catalog'
import { whatsappLink } from '../data/site'
import { FaqPage } from './Faq'
import { NotFoundPage } from './NotFound'

// PLACEHOLDER policies, times and costs: confirm every figure and rule with the client before launch.

const prose =
  'text-[15px]/relaxed text-ink lg:text-base/relaxed [&_p+p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5'
const table =
  'mt-5 w-full border-collapse text-left text-[15px] [&_td]:border-b [&_td]:border-seam [&_td]:py-3.5 [&_td]:pr-4 [&_th]:border-b [&_th]:border-ink [&_th]:pb-3 [&_th]:pr-4 [&_th]:font-medium'

/** One titled block of a policy page, separated by a fine rule. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-seam pt-8 first:border-t-0 first:pt-0">
      <h2 className="font-display text-2xl tracking-[-0.02em] lg:text-3xl">{title}</h2>
      <div className={`mt-4 ${prose}`}>{children}</div>
    </section>
  )
}

type Topic = { slug: string; label: string; title: string; summary: string; content: ReactNode }

const topics: Topic[] = [
  // The FAQ page has its own layout (pages/Faq.tsx); this entry only puts it in the help menu
  { slug: 'faqs', label: 'FAQs', title: 'Questions, answered', summary: '', content: null },
  {
    slug: 'shipping',
    label: 'Shipping and delivery',
    title: 'Shipping and delivery',
    summary: 'Every piece is woven to order, then sent to you anywhere in Nigeria or abroad.',
    content: (
      <div className="space-y-12">
        <Block title="How it works">
          <p>
            Because each piece is woven when you order it, delivery happens in two steps: we weave your cloth, then we send it. You’ll
            get a message from us when weaving starts and again when your order is on its way.
          </p>
          <ul>
            <li>Single pieces are usually ready to send in 3 to 4 weeks.</li>
            <li>Aso ebi orders are usually ready in about 6 weeks from your deposit.</li>
            <li>Need it sooner? Ask before you order and we’ll tell you honestly if we can.</li>
          </ul>
        </Block>

        <Block title="Delivery times">
          <p>Once your order has left us, it usually arrives within:</p>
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
              <tr><td>West Africa</td><td>4 to 7 working days</td></tr>
              <tr><td>UK, Europe and North America</td><td>5 to 8 working days</td></tr>
              <tr><td>Rest of the world</td><td>7 to 12 working days</td></tr>
            </tbody>
          </table>
        </Block>

        <Block title="Delivery costs">
          <p>You’ll see the exact cost at checkout before you pay. As a guide:</p>
          <table className={table}>
            <thead>
              <tr>
                <th scope="col">Where</th>
                <th scope="col">Cost</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Lagos</td><td>From ₦3,500</td></tr>
              <tr><td>Rest of Nigeria</td><td>From ₦6,000</td></tr>
              <tr><td>International</td><td>Calculated by weight and destination</td></tr>
            </tbody>
          </table>
          <p className="mt-4">Aso ebi orders for {asoEbiMinimum} guests or more are delivered free within Lagos.</p>
        </Block>

        <Block title="Tracking your order">
          <p>
            When your order is dispatched, we’ll send a tracking link by email and WhatsApp. If it hasn’t moved for a few days,{' '}
            <a href={whatsappLink('Hello, I’d like an update on my delivery.')} target="_blank" rel="noreferrer" className={textLink}>
              message us on WhatsApp
            </a>{' '}
            with your order number and we’ll chase it for you.
          </p>
        </Block>

        <Block title="International orders and customs">
          <p>
            We send worldwide with tracked courier services. Orders sent outside Nigeria may be charged customs duties or import taxes
            when they arrive. These are set by your country, aren’t included in our prices, and are paid by the person receiving the
            order.
          </p>
        </Block>

        <Block title="Aso ebi deliveries">
          <p>
            We can send your whole order to one address, or pack each guest’s cloth separately, labelled with their name, and deliver to
            several addresses. Tell us which you’d like when you order.
          </p>
        </Block>

        <Block title="Collecting from the showroom">
          <p>
            Prefer to collect? Choose collection at checkout and we’ll let you know when your order is ready. Collection is by
            appointment, Monday to Saturday.
          </p>
        </Block>
      </div>
    ),
  },
  {
    slug: 'returns',
    label: 'Returns and exchanges',
    title: 'Returns and exchanges',
    summary: 'Every piece is made for you, so here’s how we put things right if something isn’t.',
    content: (
      <div className="space-y-12">
        <Block title="Our policy">
          <p>
            Every piece is woven to order, in the colour and length you choose, so we can’t accept returns for a change of mind. We
            check every length before it leaves us, but if anything isn’t right, we’ll fix it.
          </p>
        </Block>

        <Block title="Faulty, damaged or not what you ordered">
          <p>If your order arrives with a fault, is damaged in transit, or isn’t what you ordered, we’ll do one of the following:</p>
          <ul>
            <li>repair the piece,</li>
            <li>re-weave it at no cost to you, or</li>
            <li>refund you in full, including delivery.</li>
          </ul>
        </Block>

        <Block title="How to report a problem">
          <ol>
            <li>Tell us within 7 days of delivery.</li>
            <li>Send your order number and a few clear photos of the problem, on WhatsApp or through the contact form.</li>
            <li>We’ll reply within one working day and agree the fix with you.</li>
            <li>If we need the piece back, we’ll arrange and pay for the collection.</li>
          </ol>
          <p className="mt-4">
            <Link to="/contact" className={textLink}>
              Contact us
            </Link>
          </p>
        </Block>

        <Block title="Exchanges and adjustments">
          <p>
            Can’t return it, but need a change? We can often help: a fila resized to fit, an iro lengthened, or a gele re-woven in a
            different shade, for a small fee. Ask us and we’ll quote.
          </p>
        </Block>

        <Block title="Refunds">
          <p>
            Approved refunds go back to your original payment method within 5 to 10 working days. Bank transfer refunds are sent to the
            account you paid from.
          </p>
        </Block>

        <Block title="Cancelling an order">
          <p>
            You can cancel for a full refund until weaving starts, usually within 2 working days of ordering. After that, the cloth is
            already being made for you, so we can’t cancel, but we can often still adjust the colour or length.
          </p>
        </Block>

        <Block title="Aso ebi orders">
          <p>
            Aso ebi is woven in one batch from your deposit, so deposits can’t be refunded once weaving has started. If any guest’s cloth
            arrives faulty, we’ll replace that piece to match the rest of the batch.
          </p>
        </Block>
      </div>
    ),
  },
]

/** /help/:topic: a solid black header with the title, then the help menu beside the policy text. */
export function HelpPage() {
  const { topic: slug = 'faqs' } = useParams()
  const topic = topics.find((t) => t.slug === slug)
  if (!topic) return <NotFoundPage />
  if (topic.slug === 'faqs') return <FaqPage />

  return (
    <>
      <header className="bg-night text-paper">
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
          <p className="mt-10 text-[11px] font-semibold tracking-[0.12em] uppercase lg:mt-14">Help</p>
          <h1 className="mt-3 font-display text-4xl/[1.05] tracking-[-0.02em] sm:text-5xl/[1.05] lg:text-6xl/[1]">{topic.title}</h1>
          <p className="mt-4 max-w-xl text-[15px]/relaxed text-paper/75 lg:text-base/relaxed">{topic.summary}</p>
        </div>
      </header>

      <div className={`${container} grid gap-10 py-14 lg:grid-cols-12 lg:gap-10 lg:py-20`}>
        <nav aria-label="Help topics" className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:sticky lg:top-36 lg:col-span-3 lg:self-start">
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
        <div className="max-w-3xl lg:col-span-8 lg:col-start-5">{topic.content}</div>
      </div>
    </>
  )
}
