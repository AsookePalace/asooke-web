import { Link } from 'react-router'
import { container, primaryButton, secondaryButton } from '../components/layout'

export function NotFoundPage() {
  return (
    <div className={`${container} py-24 lg:py-32`}>
      <h1 className="font-display font-normal tracking-[-0.02em] text-4xl/tight lg:text-5xl/tight">We can’t find that page</h1>
      <p className="mt-4 max-w-md text-[15px]/relaxed text-muted">The link may be old, or the piece may no longer be in the collection.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/shop" className={primaryButton}>
          Shop the collection
        </Link>
        <Link to="/" className={secondaryButton}>
          Go to the homepage
        </Link>
      </div>
    </div>
  )
}
