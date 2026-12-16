/**
 * Mock data for the Catalogue tab: Nuxt UI beyond what the app uses, in the project's look.
 * Static values only; the examples are meant to be copied, so the item shapes follow Nuxt UI's
 * own types (`SelectMenuItem`, `TabsItem`, ...).
 */
import type {
  AccordionItem,
  BadgeProps,
  BreadcrumbItem,
  CommandPaletteGroup,
  ContextMenuItem,
  NavigationMenuItem,
  RadioGroupItem,
  SelectMenuItem,
  StepperItem,
  TableColumn,
  TabsItem,
  TimelineItem,
  TreeItem,
} from '@nuxt/ui'

// ── Input ─────────────────────────────────────────────────────────────────────

export const statusOptions = ['Draft', 'In review', 'Published', 'Archived']

export const authorOptions = [
  { label: 'Ada Lovelace', value: 'ada', avatar: { alt: 'Ada Lovelace' } },
  { label: 'Grace Hopper', value: 'grace', avatar: { alt: 'Grace Hopper' } },
  { label: 'Alan Turing', value: 'alan', avatar: { alt: 'Alan Turing' } },
  { label: 'Katherine Johnson', value: 'katherine', avatar: { alt: 'Katherine Johnson' } },
] satisfies SelectMenuItem[]

export const visibilityOptions = [
  { label: 'Public', value: 'public', description: 'Anyone with the link.' },
  { label: 'Members', value: 'members', description: 'Signed-in readers only.' },
  { label: 'Private', value: 'private', description: 'Editors only.' },
] satisfies RadioGroupItem[]

// ── Data display ──────────────────────────────────────────────────────────────

export const people = [
  'Ada Lovelace',
  'Grace Hopper',
  'Alan Turing',
  'Katherine Johnson',
  'Edsger Dijkstra',
]

export type PageStatus = 'published' | 'draft' | 'review' | 'archived'

export const statusColor: Record<PageStatus, BadgeProps['color']> = {
  published: 'success',
  draft: 'neutral',
  review: 'warning',
  archived: 'secondary',
}

export interface PageRow {
  id: string
  title: string
  author: string
  status: PageStatus
  views: number
}

export const pageRows: PageRow[] = [
  {
    id: 'p1',
    title: 'Welcome to the site',
    author: 'Ada Lovelace',
    status: 'published',
    views: 4210,
  },
  { id: 'p2', title: 'Pricing', author: 'Grace Hopper', status: 'review', views: 1830 },
  { id: 'p3', title: 'Release notes 2.4', author: 'Alan Turing', status: 'draft', views: 0 },
  {
    id: 'p4',
    title: 'About the team',
    author: 'Katherine Johnson',
    status: 'published',
    views: 960,
  },
  { id: 'p5', title: 'Spring campaign', author: 'Ada Lovelace', status: 'archived', views: 12040 },
]

export const pageColumns: TableColumn<PageRow>[] = [
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'author', header: 'Author' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'views', header: 'Views' },
]

export const historyItems: TimelineItem[] = [
  {
    date: 'Mar 3',
    title: 'Draft created',
    description: 'Ada started the page.',
    icon: 'i-lucide-file-plus',
  },
  {
    date: 'Mar 5',
    title: 'Sent for review',
    description: 'Grace was asked to review.',
    icon: 'i-lucide-send',
  },
  {
    date: 'Mar 6',
    title: 'Changes requested',
    description: 'Two comments on the intro.',
    icon: 'i-lucide-message-square',
  },
  { date: 'Mar 8', title: 'Published', icon: 'i-lucide-circle-check' },
]

export const faqItems: AccordionItem[] = [
  {
    label: 'Who can publish a page?',
    icon: 'i-lucide-user-check',
    content: 'Editors and admins. Authors send their pages for review instead.',
  },
  {
    label: 'Can I schedule a page?',
    icon: 'i-lucide-calendar-clock',
    content: 'Yes: pick a date in the publish dialog. It goes live at 9:00 local time.',
  },
  {
    label: 'Archived pages',
    icon: 'i-lucide-archive',
    content: 'Hidden, kept, restorable.',
    disabled: true,
  },
]

export const pageTabs: TabsItem[] = [
  { label: 'Content', icon: 'i-lucide-file-text', content: 'The page body: blocks, media, links.' },
  { label: 'SEO', icon: 'i-lucide-search', content: 'Title, description and the social card.' },
  { label: 'History', icon: 'i-lucide-history', content: 'Every saved version, newest first.' },
]

export const siteTree: TreeItem[] = [
  {
    label: 'Home',
    icon: 'i-lucide-house',
    defaultExpanded: true,
    children: [
      {
        label: 'Blog',
        defaultExpanded: true,
        children: [
          { label: 'Release notes 2.4', icon: 'i-lucide-file-text' },
          { label: 'Spring campaign', icon: 'i-lucide-file-text' },
        ],
      },
      { label: 'Pricing', icon: 'i-lucide-file-text' },
      { label: 'About', icon: 'i-lucide-file-text' },
    ],
  },
]

// ── Overlays ──────────────────────────────────────────────────────────────────

export const commandGroups: CommandPaletteGroup[] = [
  {
    id: 'actions',
    label: 'Actions',
    items: [
      { label: 'New page', icon: 'i-lucide-file-plus', kbds: ['meta', 'N'] },
      { label: 'Upload media', icon: 'i-lucide-upload' },
      { label: 'Invite a member', icon: 'i-lucide-user-plus' },
    ],
  },
  {
    id: 'pages',
    label: 'Pages',
    items: pageRows.map((row) => ({
      label: row.title,
      icon: 'i-lucide-file-text',
      suffix: row.author,
    })),
  },
]

export const contextItems: ContextMenuItem[][] = [
  [
    { label: 'Open', icon: 'i-lucide-external-link' },
    { label: 'Rename', icon: 'i-lucide-pencil', kbds: ['F2'] },
    { label: 'Duplicate', icon: 'i-lucide-copy' },
  ],
  [{ label: 'Delete', icon: 'i-lucide-trash', color: 'error' }],
]

// ── Navigation ────────────────────────────────────────────────────────────────

export const topNav: NavigationMenuItem[] = [
  { label: 'Pages', icon: 'i-lucide-file-text', href: '#pages', active: true },
  { label: 'Media', icon: 'i-lucide-image', href: '#media', badge: 12 },
  { label: 'Members', icon: 'i-lucide-users', href: '#members' },
  { label: 'Archive', icon: 'i-lucide-archive', href: '#archive', disabled: true },
]

export const crumbs: BreadcrumbItem[] = [
  { label: 'Home', icon: 'i-lucide-house', href: '#home' },
  { label: 'Blog', href: '#blog' },
  { label: 'Release notes 2.4' },
]

export const publishSteps: StepperItem[] = [
  { title: 'Write', description: 'Draft the page', icon: 'i-lucide-pencil' },
  { title: 'Review', description: 'An editor checks it', icon: 'i-lucide-eye' },
  { title: 'Publish', description: 'It goes live', icon: 'i-lucide-rocket' },
]

// ── Samples ───────────────────────────────────────────────────────────────────

export const languageOptions = [
  { label: 'English', value: 'en' },
  { label: 'Italiano', value: 'it' },
  { label: 'Français', value: 'fr' },
]

/** The site map canvas: pages placed on a 40-unit grid, linked parent → child. */
export interface MapNode {
  id: string
  title: string
  x: number
  y: number
  status: PageStatus
  parent?: string
}

export const siteMap: MapNode[] = [
  { id: 'home', title: 'Home', x: 320, y: 80, status: 'published' },
  { id: 'blog', title: 'Blog', x: 160, y: 200, status: 'published', parent: 'home' },
  { id: 'pricing', title: 'Pricing', x: 320, y: 200, status: 'review', parent: 'home' },
  { id: 'about', title: 'About', x: 480, y: 200, status: 'published', parent: 'home' },
  { id: 'notes', title: 'Release notes', x: 80, y: 320, status: 'draft', parent: 'blog' },
  { id: 'spring', title: 'Spring', x: 240, y: 320, status: 'archived', parent: 'blog' },
  { id: 'team', title: 'Team', x: 480, y: 320, status: 'published', parent: 'about' },
]

export const articleCrumbs: BreadcrumbItem[] = [
  { label: 'Home', icon: 'i-lucide-house', href: '#home' },
  { label: 'Guides', href: '#guides' },
  { label: 'Writing pages people finish' },
]

export const article = {
  section: 'Guides',
  title: 'Writing pages people finish',
  lead: 'Most readers decide in the first two lines whether a page is worth their time. Here is how to earn the rest of it.',
  author: 'Grace Hopper',
  date: 'March 8',
  minutes: 4,
  paragraphs: [
    'Start with the answer. A page that opens with background makes the reader dig; one that opens with the point lets them choose how deep to go.',
    'Keep one idea per paragraph, and let headings carry the outline: a reader skimming only the headings should still get the argument.',
  ],
  heading: 'Cut what the reader already knows',
  more: 'Every sentence costs attention. If a sentence repeats the heading above it, or explains something your readers do every day, it can go.',
  callout:
    'Read the page aloud before you publish it. Where you run out of breath, the sentence is too long.',
  quote: 'The most dangerous phrase in the language is “we’ve always done it this way.”',
}
