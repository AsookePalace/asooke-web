import { container, pageBottom, primaryButton } from './layout'

/** A page whose content couldn't load (no connection): says so, with a retry. */
export function Unreachable({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className={`${container} ${pageBottom} flex min-h-[50svh] flex-col items-start justify-center`}>
      <p className="text-lg">{message}</p>
      <button type="button" onClick={retry} className={`${primaryButton} mt-8`}>
        Try Again
      </button>
    </div>
  )
}
