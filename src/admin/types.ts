import type { CategorySlug, Colour, Kind, ProductAudience } from '../data/catalog'

export type AdminProduct = {
  _id: string
  id: string
  name: string
  category: CategorySlug
  kind: Kind
  audience: ProductAudience
  price: number
  priceNote: '' | 'per guest' | 'per pair'
  colours: Colour[]
  size: string
  description: string
  image: string | null
  newIn: boolean
  published: boolean
  position: number
  updatedAt: string
}

export type AdminCategory = {
  _id: string
  slug: string
  name: string
  intro: string
  image: string | null
  published: boolean
  position: number
  /** Aso ebi: can be renamed, not removed or hidden */
  builtIn: boolean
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
  delivery: { address: string; city: string; country: string }
  eventDate: string
  notes: string
  items: { slug: string; name: string; colour: string; quantity: number; unitPrice: number; priceNote: string; image: string | null }[]
  subtotal: number
  adminNote: string
  history: { status: OrderStatus; at: string; by: string }[]
  createdAt: string
}

export type Message = { id: string; name: string; contact: string; message: string; status: 'new' | 'done'; handledBy: string | null; createdAt: string }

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
  updatedAt?: string
  updatedBy?: string | null
}

export type TeamMember = { id: string; email: string; name: string; role: 'admin' | 'viewer'; active: boolean; lastLoginAt: string | null; protected: boolean }
