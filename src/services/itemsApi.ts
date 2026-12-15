/**
 * SERVICE — stub API client. No real network: returns in-memory data with a small delay.
 * Only `views/` may import services (enforced by dependency-cruiser).
 */
export type ItemStatus = 'draft' | 'published' | 'archived'

export interface Item {
  id: string
  title: string
  status: ItemStatus
  /** Last edit, as days before today (a stub: real data would carry a date). */
  editedDaysAgo: number
}

const ITEMS: Item[] = [
  { id: '1', title: 'Homepage hero', status: 'published', editedDaysAgo: 0 },
  { id: '2', title: 'Pricing table', status: 'draft', editedDaysAgo: 1 },
  { id: '3', title: 'About us', status: 'published', editedDaysAgo: 12 },
  { id: '4', title: 'Legacy landing page', status: 'archived', editedDaysAgo: 210 },
  { id: '5', title: 'Contact', status: 'published', editedDaysAgo: 30 },
  { id: '6', title: 'Careers', status: 'draft', editedDaysAgo: 3 },
  { id: '7', title: 'Blog: Design tokens, explained', status: 'published', editedDaysAgo: 5 },
  { id: '8', title: 'Blog: Five layers, one rule', status: 'draft', editedDaysAgo: 2 },
  { id: '9', title: 'Changelog', status: 'published', editedDaysAgo: 8 },
  { id: '10', title: 'Privacy policy', status: 'published', editedDaysAgo: 64 },
  { id: '11', title: 'Spring campaign', status: 'archived', editedDaysAgo: 120 },
  { id: '12', title: 'Docs: Getting started', status: 'published', editedDaysAgo: 4 },
]

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function fetchItems(query = ''): Promise<Item[]> {
  await delay(150)
  const q = query.trim().toLowerCase()
  return ITEMS.filter((item) => item.title.toLowerCase().includes(q)).map((item) => ({ ...item }))
}
