// The help pages' words: the FAQ and the Shipping and Returns pages. The client edits these in the admin
// (Help pages); this copy is the starting text, and what the site shows when it isn't connected to the API.
// The API starts from the same text (asooke-api/src/config/helpDefaults.ts): change both together.
//
// Text format (see lib/richText.tsx): a blank line starts a new paragraph; lines starting "- " are bullets,
// "1. " numbered steps; lines with " | " between columns make a table (the first line is the headings);
// [words](/path) is a link, and [words](whatsapp) opens WhatsApp to the shop.

export type FaqItem = { question: string; answer: string }
export type FaqGroup = { title: string; items: FaqItem[] }
export type PolicySection = { title: string; body: string }
export type PolicyPage = { summary: string; sections: PolicySection[] }
export type HelpContent = { faqs: FaqGroup[]; shipping: PolicyPage; returns: PolicyPage; privacy: PolicyPage; terms: PolicyPage }

export const defaultHelp: HelpContent = {
  faqs: [
    {
      title: 'Orders',
      items: [
        { question: 'How long does an order take?', answer: 'Every piece is woven to order. Allow 3 to 4 weeks before dispatch for single pieces, and about 6 weeks for aso ebi.' },
        { question: 'Can I order a colour that isn’t shown?', answer: 'Yes. The colours on each product are the ones we weave most, but we can match a colour you send us. Send a photo or a fabric sample on WhatsApp.' },
        { question: 'Can I see the cloth before I order?', answer: 'Yes. We can send swatches, or you can book a showroom visit by appointment.' },
        { question: 'Can I change or cancel my order?', answer: 'Tell us as soon as you can. Once weaving has started we can’t cancel, but we can often still adjust the colour or length.' },
      ],
    },
    {
      title: 'Aso ebi',
      items: [
        { question: 'What’s the minimum for aso ebi?', answer: '10 guests. Above that, the more guests you order for, the better the price per guest.' },
        { question: 'Will every guest’s cloth match?', answer: 'Yes. Your whole order is woven in one batch, so the colour is the same for every guest.' },
        { question: 'Can you send cloth straight to my guests?', answer: 'Yes. We can pack each guest’s cloth separately and deliver to them, or send everything to you.' },
        { question: 'How far ahead should I order?', answer: 'At least 6 weeks before your event. For large parties or busy wedding months, earlier is better.' },
      ],
    },
    {
      title: 'Delivery',
      items: [
        { question: 'Do you deliver outside Nigeria?', answer: 'Yes, we deliver worldwide. We confirm the delivery cost with you before you pay.' },
        { question: 'How long does delivery take?', answer: 'After dispatch, 1 to 2 working days in Lagos and up to 12 working days abroad. [See all delivery times](/help/shipping)' },
        { question: 'Will I have to pay import duties?', answer: 'Orders sent outside Nigeria may be charged customs duties or import taxes on arrival. These are set by your country.' },
      ],
    },
    {
      title: 'Payments and returns',
      items: [
        { question: 'How do I pay?', answer: 'Once you’ve placed your order, we contact you to confirm it and agree the delivery cost. Then we send you a secure link to pay online by card, bank transfer or USSD (through Paystack). You can also pay by bank transfer to our account. We start weaving once you’ve paid.' },
        {
          question: 'Can I return a piece?',
          answer: 'Because everything is made to order, we can’t take back pieces that match what you ordered. If something arrives faulty, we’ll repair, re-weave or refund it. [Read the returns policy](/help/returns)',
        },
      ],
    },
  ],
  shipping: {
    summary: 'Every piece is woven to order, then sent to you anywhere in Nigeria or abroad.',
    sections: [
      {
        title: 'How it works',
        body: 'Because each piece is woven when you order it, delivery happens in two steps: we weave your cloth, then we send it. You’ll get a message from us when weaving starts and again when your order is on its way.\n\n- Single pieces are usually ready to send in 3 to 4 weeks.\n- Aso ebi orders are usually ready in about 6 weeks from your deposit.\n- Need it sooner? Ask before you order and we’ll tell you honestly if we can.',
      },
      {
        title: 'Delivery times',
        body: 'Once your order has left us, it usually arrives within:\n\nWhere | After dispatch\nLagos | 1 to 2 working days\nRest of Nigeria | 2 to 5 working days\nWest Africa | 4 to 7 working days\nUK, Europe and North America | 5 to 8 working days\nRest of the world | 7 to 12 working days',
      },
      {
        title: 'Delivery costs',
        body: 'We’ll confirm the exact cost with you before you pay. As a guide:\n\nWhere | Cost\nLagos | From ₦3,500\nRest of Nigeria | From ₦6,000\nInternational | Calculated by weight and destination\n\nAso ebi orders for 10 guests or more are delivered free within Lagos.',
      },
      {
        title: 'Tracking your order',
        body: 'When your order is dispatched, we’ll send a tracking link by email and WhatsApp. If it hasn’t moved for a few days, [message us on WhatsApp](whatsapp) with your order number and we’ll chase it for you.',
      },
      {
        title: 'International orders and customs',
        body: 'We send worldwide with tracked courier services. Orders sent outside Nigeria may be charged customs duties or import taxes when they arrive. These are set by your country, aren’t included in our prices, and are paid by the person receiving the order.',
      },
      {
        title: 'Aso ebi deliveries',
        body: 'We can send your whole order to one address, or pack each guest’s cloth separately, labelled with their name, and deliver to several addresses. Tell us which you’d like when you order.',
      },
      {
        title: 'Collecting from the showroom',
        body: 'Prefer to collect? Say so in the notes when you order and we’ll let you know when your order is ready. Collection is by appointment, Monday to Saturday.',
      },
    ],
  },
  returns: {
    summary: 'Every piece is made for you, so here’s how we put things right if something isn’t.',
    sections: [
      {
        title: 'Our policy',
        body: 'Every piece is woven to order, in the colour and length you choose, so we can’t accept returns for a change of mind. We check every length before it leaves us, but if anything isn’t right, we’ll fix it.',
      },
      {
        title: 'Faulty, damaged or not what you ordered',
        body: 'If your order arrives with a fault, is damaged in transit, or isn’t what you ordered, we’ll do one of the following:\n\n- repair the piece,\n- re-weave it at no cost to you, or\n- refund you in full, including delivery.',
      },
      {
        title: 'How to report a problem',
        body: '1. Tell us within 7 days of delivery.\n2. Send your order number and a few clear photos of the problem, on WhatsApp or through the contact form.\n3. We’ll reply within one working day and agree the fix with you.\n4. If we need the piece back, we’ll arrange and pay for the collection.\n\n[Contact us](/contact)',
      },
      {
        title: 'Exchanges and adjustments',
        body: 'Can’t return it, but need a change? We can often help: a fila resized to fit, an iro lengthened, or a gele re-woven in a different shade, for a small fee. Ask us and we’ll quote.',
      },
      {
        title: 'Refunds',
        body: 'Approved refunds go back to your original payment method within 5 to 10 working days. Bank transfer refunds are sent to the account you paid from.',
      },
      {
        title: 'Cancelling an order',
        body: 'You can cancel for a full refund until weaving starts, usually within 2 working days of ordering. After that, the cloth is already being made for you, so we can’t cancel, but we can often still adjust the colour or length.',
      },
      {
        title: 'Aso ebi orders',
        body: 'Aso ebi is woven in one batch for your whole party, so it can’t be refunded once weaving has started. If any guest’s cloth arrives faulty, we’ll replace that piece to match the rest of the batch.',
      },
    ],
  },
  privacy: {
    "summary": "What we collect when you order or message us, why, and your rights over it.",
    "sections": [
      {
        "title": "Who we are",
        "body": "Asòòkè Palace sells hand-woven aṣọ-òkè through this website. When this page says “we”, it means us. For anything about your personal information, [contact us](/contact)."
      },
      {
        "title": "What we collect",
        "body": "Only what we need to make and deliver your order, or answer your message:\n\n- your name, phone or WhatsApp number and email address\n- your delivery address and, for aso ebi, your event date\n- what you ordered, and any notes you add\n- messages you send us from the contact page\n\nWe don’t ask you to create an account, and we don’t use tracking or advertising cookies. Your bag is kept on your own device until you check out."
      },
      {
        "title": "Payments",
        "body": "Online payments are handled by Paystack. Your card or bank details go straight to Paystack and never reach us; we only see that a payment was made, its amount and its reference. Paystack’s own privacy policy covers what they do with your details."
      },
      {
        "title": "Why we use it",
        "body": "- to confirm your order, agree delivery and send you a payment link\n- to weave, pack and deliver your order\n- to send you order emails, such as your receipt\n- to answer your questions\n- to keep the records the law requires for sales\n\nWe don’t sell your information, and we don’t send marketing unless you ask us to."
      },
      {
        "title": "Who we share it with",
        "body": "Only the services that help us run the shop: Paystack for payments, our email provider for order emails, the delivery company that brings your order (name, phone and address only), and the companies that host this website and its data. Each may only use it to do that job."
      },
      {
        "title": "How long we keep it",
        "body": "We keep order and payment records for six years, because tax and accounting rules require it. Messages are kept for up to two years. After that we delete them."
      },
      {
        "title": "Your rights",
        "body": "Under the Nigeria Data Protection Act you can ask us for a copy of your information, to correct it, or to delete it where we don’t have to keep it. You can also complain to the Nigeria Data Protection Commission. To ask, [contact us](/contact) and we’ll reply within 30 days."
      },
      {
        "title": "Changes",
        "body": "If we change how we use your information, we’ll update this page. The current version is always here."
      }
    ]
  },
  terms: {
    "summary": "The agreement between you and us when you order from Asòòkè Palace.",
    "sections": [
      {
        "title": "Ordering",
        "body": "When you place an order on this website, you’re asking us to make it. Your order is accepted once we’ve confirmed it with you, agreed the delivery cost and you’ve paid. Until then, either of us can change or cancel it."
      },
      {
        "title": "Made to order",
        "body": "Every piece is hand-woven when you order it, so small differences in colour and pattern from the photos are part of hand-made cloth, not faults. Screens also show colours differently. If colour matters, ask us for a swatch before you order."
      },
      {
        "title": "Prices and payment",
        "body": "Prices are in Nigerian naira and include the cloth only. Delivery is added once we’ve agreed it with you, and you pay the total through the secure link we send you (card, bank transfer or USSD through Paystack), or by bank transfer to our account. We start weaving once you’ve paid.\n\nAso ebi is priced per guest, with a minimum of 10 guests."
      },
      {
        "title": "Delivery",
        "body": "Delivery times are estimates and start once weaving is finished. See [Shipping and delivery](/help/shipping) for details. For international orders, customs duties and taxes in your country are yours to pay."
      },
      {
        "title": "Cancelling and returns",
        "body": "Because each piece is made for you, you can cancel for a full refund only before weaving starts. Faulty pieces are always put right. See [Returns and exchanges](/help/returns) for how it works."
      },
      {
        "title": "Refunds",
        "body": "Refunds go back the way you paid. Online payments are refunded through Paystack and usually reach you within 5 to 10 working days."
      },
      {
        "title": "Our responsibility",
        "body": "We’re responsible for making and delivering your order as agreed. We’re not responsible for delays caused by things outside our control, such as courier or customs delays, but we’ll keep you informed and help however we can. Nothing in these terms takes away your rights as a consumer under Nigerian law."
      },
      {
        "title": "Contact",
        "body": "Questions about these terms? [Contact us](/contact) or [chat on WhatsApp](whatsapp)."
      }
    ]
  },
}
