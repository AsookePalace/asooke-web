import { createContext, useContext } from 'react'

export type ConfirmOptions = { title: string; description?: string; confirmLabel: string; danger?: boolean }
export const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null)

/** `await confirm({...})` resolves true if the person confirms. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext)
  if (!confirm) throw new Error('useConfirm needs <ConfirmProvider>')
  return confirm
}
