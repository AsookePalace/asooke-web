/**
 * A fresh random key for one action (placing an order, recording a payment, a refund). The same key is sent again if
 * the action is retried, so the server does it once however many times it arrives.
 */
export const newRequestKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
