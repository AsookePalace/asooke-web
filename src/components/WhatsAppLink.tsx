import type { ReactNode } from 'react'
import { useStorefront } from '../state/storefront'

/** A link that opens WhatsApp to the shop's number (set in the admin) with a message filled in. */
export function WhatsAppLink({ message, className, children }: { message: string; className?: string; children: ReactNode }) {
  const { whatsappLink } = useStorefront()
  return (
    <a href={whatsappLink(message)} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  )
}
