import type { AdminCategory } from './types'

/** Main categories in order, each followed by its sub-categories. */
export function categoryTree(categories: AdminCategory[]) {
  const mains = categories.filter((c) => !c.parent || !categories.some((m) => m.slug === c.parent))
  return mains.flatMap((m) => [m, ...categories.filter((c) => c.parent === m.slug)])
}

/** "Cotton Asooke › Loom Asooke" for a sub-category, the name alone for a main category. */
export function categoryLabel(c: AdminCategory, categories: AdminCategory[]) {
  const parent = c.parent ? categories.find((m) => m.slug === c.parent) : undefined
  return parent ? `${parent.name} › ${c.name}` : c.name
}

/** Whether a product filed under `slug` belongs to `category` (itself, or one of its sub-categories). */
export const fallsUnder = (slug: string, category: AdminCategory, categories: AdminCategory[]) =>
  slug === category.slug || categories.some((c) => c.slug === slug && c.parent === category.slug)
