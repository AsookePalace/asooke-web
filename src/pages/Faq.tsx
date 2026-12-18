import { useId, useState } from 'react'
import { container, focus, sectionY } from '../components/layout'
import { PageBanner, PhotoStrip } from '../components/ui'
import type { FaqItem as Faq } from '../data/help'
import { RichText } from '../lib/richText'
import { useStorefront } from '../state/storefront'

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
          className={`flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-ui transition-colors hover:text-ink ${focus}`}
        >
          {faq.question}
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
        // The answer opens with its own animation, so the scroll-in effect leaves it alone
        data-no-reveal
        className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div
            className={`max-w-2xl pb-5 text-ui/relaxed text-ink [&>*+*]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? 'translate-y-0 opacity-100 delay-75' : '-translate-y-1 opacity-0'}`}
          >
            <RichText text={faq.answer} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** /help/faqs: same idea as the contact page. Quiet top block (title, grouped questions, help column) above a photo strip. */
export function FaqPage() {
  // The questions are edited in the admin (Help pages); each group's id comes from its title
  const groups = useStorefront().help.faqs.map((g) => ({ ...g, id: g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }))
  return (
    <>
      <PageBanner
        eyebrow="FAQs"
        title="Questions, answered"
        subline="From ordering and aso ebi to delivery and payment."
        photo="faq-banner"
        brief="A hand gently gathering emerald and gold hand-woven aṣọ-òkè in soft window light"
      />

      <section className={`${container} ${sectionY}`}>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <nav aria-label="Question topics" className="hidden lg:sticky lg:top-36 lg:col-span-3 lg:block lg:self-start">
            <ul className="space-y-2.5 text-ui">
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
                  {g.items.map((f, i) => (
                    <FaqItem key={i} faq={f} />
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
