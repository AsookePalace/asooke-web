import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { container, focus, textLink } from '../components/layout'
import { PageBanner, PhotoStrip } from '../components/ui'
import { asoEbiMinimum } from '../data/catalog'

// Placeholder answers: confirm every policy, time and figure with the client before launch.

type Faq = { q: string; a: ReactNode }

const groups: { id: string; title: string; faqs: Faq[] }[] = [
  {
    id: 'orders',
    title: 'Orders',
    faqs: [
      { q: 'How long does an order take?', a: 'Every piece is woven to order. Allow 3 to 4 weeks before dispatch for single pieces, and about 6 weeks for aso ebi.' },
      { q: 'Can I order a colour that isn’t shown?', a: 'Yes. The colours on each product are the ones we weave most, but we can match a colour you send us. Send a photo or a fabric sample on WhatsApp.' },
      { q: 'Can I see the cloth before I order?', a: 'Yes. We can send swatches, or you can book a showroom visit by appointment.' },
      { q: 'Can I change or cancel my order?', a: 'Tell us as soon as you can. Once weaving has started we can’t cancel, but we can often still adjust the colour or length.' },
    ],
  },
  {
    id: 'aso-ebi',
    title: 'Aso ebi',
    faqs: [
      { q: 'What’s the minimum for aso ebi?', a: `${asoEbiMinimum} guests. Above that, the more guests you order for, the better the price per guest.` },
      { q: 'Will every guest’s cloth match?', a: 'Yes. Your whole order is woven in one batch, so the colour is the same for every guest.' },
      { q: 'Can you send cloth straight to my guests?', a: 'Yes. We can pack each guest’s cloth separately and deliver to them, or send everything to you.' },
      { q: 'How far ahead should I order?', a: 'At least 6 weeks before your event. For large parties or busy wedding months, earlier is better.' },
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    faqs: [
      { q: 'Do you deliver outside Nigeria?', a: 'Yes, we deliver worldwide. Delivery costs are shown at checkout.' },
      {
        q: 'How long does delivery take?',
        a: (
          <>
            After dispatch, 1 to 2 working days in Lagos and up to 12 working days abroad.{' '}
            <Link to="/help/shipping" className={textLink}>
              See all delivery times
            </Link>
          </>
        ),
      },
      { q: 'Will I have to pay import duties?', a: 'Orders sent outside Nigeria may be charged customs duties or import taxes on arrival. These are set by your country.' },
    ],
  },
  {
    id: 'payments',
    title: 'Payments and returns',
    faqs: [
      { q: 'How do I pay?', a: 'By card or bank transfer at checkout. Aso ebi orders need a deposit before weaving starts.' },
      { q: 'Can I see prices in pounds or dollars?', a: 'Yes. Use the currency switch at the top of the page to see prices in naira, pounds or dollars.' },
      {
        q: 'Can I return a piece?',
        a: (
          <>
            Because everything is made to order, we can’t take back pieces that match what you ordered. If something arrives
            faulty, we’ll repair, re-weave or refund it.{' '}
            <Link to="/help/returns" className={textLink}>
              Read the returns policy
            </Link>
          </>
        ),
      },
    ],
  },
]

// Real shop photos of aṣọ-òkè sets (cropped and colour-corrected), shown in one row (PhotoStrip) under the questions
const gallery = [
  { key: 'gallery-2', brief: 'Blue and gold patterned aṣọ-òkè set with a fringed ipele' },
  { key: 'gallery-3', brief: 'Green, red and yellow patterned aṣọ-òkè with a fringed ipele' },
  { key: 'gallery-4', brief: 'Navy aṣọ-òkè with green and orange motifs and a fringed ipele' },
  { key: 'gallery-6', brief: 'Black, purple and orange patterned aṣọ-òkè with a fringed ipele' },
]

/** One question. The answer slides open and closed (grid-rows 0fr to 1fr) with a fade; the plus turns into a minus. */
function FaqItem({ faq }: { faq: Faq }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="border-b border-seam">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className={`flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-[15px] transition-colors hover:text-ink ${focus}`}
        >
          {faq.q}
          <span
            aria-hidden="true"
            className={`relative size-3 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-ink after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-ink after:transition-transform after:duration-500 ${open ? 'rotate-180 after:scale-y-0' : ''}`}
          />
        </button>
      </h3>
      <div
        id={id}
        role="region"
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div
            className={`max-w-2xl pb-5 text-[15px]/relaxed text-ink transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? 'translate-y-0 opacity-100 delay-75' : '-translate-y-1 opacity-0'}`}
          >
            {faq.a}
          </div>
        </div>
      </div>
    </div>
  )
}

/** /help/faqs: same idea as the contact page. Quiet top block (title, grouped questions, help column) above a photo strip. */
export function FaqPage() {
  return (
    <>
      <PageBanner
        eyebrow="FAQs"
        title="Questions, answered"
        subline="From ordering and aso ebi to delivery and payment."
        photo="faq-banner"
        brief="A hand gently gathering emerald and gold hand-woven aṣọ-òkè in soft window light"
      />

      <section className={`${container} py-14 lg:py-20`}>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <nav aria-label="Question topics" className="hidden lg:sticky lg:top-36 lg:col-span-3 lg:block lg:self-start">
            <ul className="space-y-2.5 text-[15px]">
              {groups.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`} className={`text-muted transition-colors hover:text-ink ${focus}`}>
                    {g.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-12 lg:col-span-8 lg:col-start-5">
            {groups.map((g) => (
              <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-36">
                <h2 id={`${g.id}-title`} className="font-display text-2xl tracking-[-0.02em] lg:text-3xl">
                  {g.title}
                </h2>
                <div className="mt-4 border-t border-ink">
                  {g.faqs.map((f) => (
                    <FaqItem key={f.q} faq={f} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>

      <PhotoStrip photos={gallery} />
    </>
  )
}
