import type { CategorySlug, Colour } from '../data/catalog'

export type AdminProduct = {
  _id: string
  id: string
  name: string
  category: CategorySlug
  price: number
  priceNote: '' | 'per guest' | 'per pair'
  colours: Colour[]
  size: string
  description: string
  image: string | null
  newIn: boolean
  published: boolean
  position: number
  /** How many are ready to send; null: not set yet (products added before quantities existed) */
  stock: number | null
  updatedAt: string
}

export type AdminCategory = {
  _id: string
  slug: string
  name: string
  intro: string
  image: string | null
  published: boolean
  /** The main category's slug; '' for a main category */
  parent: string
  position: number
  productCount: number
}

export const orderStatuses = ['new', 'confirmed', 'paid', 'dispatched', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof orderStatuses)[number]

export const orderStatusInfo: Record<OrderStatus, { label: string; tone: 'amber' | 'blue' | 'green' | 'grey' | 'red' | 'violet'; hint: string }> = {
  new: { label: 'New', tone: 'amber', hint: 'Just placed. Contact the customer to confirm it.' },
  confirmed: { label: 'Confirmed', tone: 'blue', hint: 'Agreed with the customer, waiting for payment.' },
  paid: { label: 'Paid', tone: 'violet', hint: 'Paid. Weaving and preparing.' },
  dispatched: { label: 'Dispatched', tone: 'blue', hint: 'On its way to the customer.' },
  delivered: { label: 'Delivered', tone: 'green', hint: 'Received by the customer.' },
  cancelled: { label: 'Cancelled', tone: 'grey', hint: 'Won’t go ahead.' },
}

export type Order = {
  id: string
  reference: string
  status: OrderStatus
  customer: { name: string; phone: string; email: string }
  /** option: the delivery price the customer chose at checkout ('' when you quote it) */
  delivery: { address: string; city: string; country: string; option?: string }
  eventDate: string
  notes: string
  items: { slug: string; name: string; colour: string; quantity: number; unitPrice: number; priceNote: string; image: string | null; fromStock?: number; madeToOrder?: number }[]
  subtotal: number
  /** Null until the team adds it */
  deliveryFee: number | null
  /** The team's discount */
  discount: number
  /** Taken off the total by refunds that lowered it */
  refundDiscount: number
  total: number
  amountPaid: number
  amountRefunded: number
  /** Refunds sent to Paystack and not confirmed yet */
  amountRefundPending: number
  /** The most that may be refunded now */
  refundable: number
  balance: number
  /** Money the team should give back: kept over the total, or everything kept on a cancelled order */
  toRefund: number
  paymentStatus: PaymentStatus
  /** The customer's payment page */
  payLink: string
  paymentRequestedAt: string | null
  adminNote: string
  history: { status: OrderStatus; at: string; by: string; note?: string }[]
  createdAt: string
}

export type PaymentStatus = 'unpaid' | 'part-paid' | 'paid' | 'refunded'
export const paymentStatusInfo: Record<PaymentStatus, { label: string; tone: 'amber' | 'blue' | 'green' | 'grey' | 'red' | 'violet' }> = {
  unpaid: { label: 'Not paid', tone: 'grey' },
  'part-paid': { label: 'Part paid', tone: 'amber' },
  paid: { label: 'Paid in full', tone: 'green' },
  refunded: { label: 'Refunded', tone: 'violet' },
}

/** The payment badge beside an order's status, unless it would just repeat it (a "Paid" order that's paid in full) or the order is cancelled with nothing paid. */
export const showPaymentBadge = (o: { status: OrderStatus; paymentStatus: PaymentStatus; toRefund?: number }) =>
  !(o.paymentStatus === 'paid' && o.status === 'paid') && !(o.status === 'cancelled' && o.paymentStatus === 'unpaid') && !(o.toRefund && o.toRefund > 0)

/** "To refund ₦X" on orders where money should go back (cancelled with money kept, or overpaid). */
export const refundBadge = (o: { toRefund?: number }) => (o.toRefund && o.toRefund > 0 ? `To refund ₦${Math.round(o.toRefund).toLocaleString('en-NG')}` : null)

export type PaymentMethod = 'paystack' | 'transfer' | 'cash' | 'other'
export type PaymentRecord = {
  id: string
  orderId: string
  orderReference: string
  customerName: string
  kind: 'payment' | 'refund'
  method: PaymentMethod
  status: 'pending' | 'success' | 'failed'
  amount: number
  fees: number
  reference: string
  channel: string
  refundOf: string | null
  note: string
  recordedBy: string
  paidAt: string | null
  practice: boolean
  testMode: boolean
  /** A Paystack refund nobody heard back about: the team checks the dashboard and says what happened */
  needsReview: boolean
  discountApplied: number
  createdAt: string
}

const channelNames: Record<string, string> = { card: 'card', bank: 'bank account', ussd: 'USSD', bank_transfer: 'bank transfer', mobile_money: 'mobile money', qr: 'QR', practice: 'practice' }
/** "Online · card", "Bank transfer", "Cash" */
export const methodLabel = (p: Pick<PaymentRecord, 'method' | 'channel'>) =>
  p.method === 'paystack' ? `Online${p.channel ? ` · ${channelNames[p.channel] ?? p.channel}` : ''}` : { transfer: 'Bank transfer', cash: 'Cash', other: 'Other' }[p.method]

export type Message = { id: string; name: string; contact: string; message: string; status: 'new' | 'done'; handledBy: string | null; createdAt: string }

export type DeliveryOption = { name: string; fee: number }
export type Service = { name: string; description: string; price: string }

export type BookingStatus = 'new' | 'confirmed' | 'done' | 'cancelled'
export type Booking = {
  id: string
  service: string
  name: string
  phone: string
  email: string
  /** YYYY-MM-DD */
  date: string
  time: 'morning' | 'afternoon' | 'evening'
  place: 'showroom' | 'call' | 'video'
  eventDate: string
  notes: string
  status: BookingStatus
  handledBy: string | null
  createdAt: string
}

export type Settings = {
  whatsappNumber: string
  asoEbiWhatsappNumber: string
  email: string
  showroomAddress: string
  mapQuery: string
  hours: string
  instagram: string
  tiktok: string
  facebook: string
  bankName: string
  accountName: string
  accountNumber: string
  /** Fixed delivery prices customers choose at checkout (then they can pay straight away) */
  deliveryOptions: DeliveryOption[]
  /** What customers can book on the Sewing and consultations page */
  services: Service[]
  /** Team numbers that get a WhatsApp alert for each new order, payment and booking */
  whatsappAlertNumbers: string[]
  /** Also send customers WhatsApp updates (order received, payment link, receipt) */
  whatsappCustomerUpdates: boolean
  /** Whether the WhatsApp keys are set on the server */
  whatsappConnected: boolean
  updatedAt?: string
  updatedBy?: string | null
}

export type TeamMember = { id: string; email: string; name: string; role: 'admin' | 'viewer'; active: boolean; lastLoginAt: string | null; protected: boolean }
