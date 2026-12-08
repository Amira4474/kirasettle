import {
  Banknote,
  Building2,
  ChartColumn,
  Copy,
  LockKeyhole,
  PackageSearch,
  Printer,
  Receipt,
  ScanBarcode,
  ShoppingCart,
  Smartphone,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'

/*
 * Everything the public website (localhost) says that is likely to change:
 * features, prices, quotes and questions. Edit the copy here rather than in
 * the section components.
 */

export const CURRENCY = 'RM'

/** Shown next to the yearly billing toggle. */
export const YEARLY_SAVING = 'Save 20%'

/** The scrolling strip under the hero. */
export const HIGHLIGHTS = [
  'Barcode scanning',
  'Cash & card',
  'Printed receipts',
  'Stock ledger',
  'Low-stock alerts',
  'Voids & returns to stock',
  'Customers',
  'Daily reports',
  'CSV export',
  'Staff roles',
  'Works on phones',
]

export interface Feature {
  icon: LucideIcon
  title: string
  body: string
}

/** The first is shown wide on large screens. */
export const FEATURES: Feature[] = [
  {
    icon: ShoppingCart,
    title: 'A till that keeps the queue moving',
    body: 'Scan a barcode or tap a product, adjust quantities, add a discount and take cash or card. Quick-cash buttons work out the change for you.',
  },
  {
    icon: PackageSearch,
    title: 'Stock you can trust',
    body: 'Every sale, stock-in and adjustment is written to a ledger with who, when and why. Stock on hand always equals the sum of its history.',
  },
  {
    icon: Receipt,
    title: 'Sales history & voids',
    body: 'Find any sale, reprint its receipt, or void a mistake with a reason. Voided items go straight back into stock.',
  },
  {
    icon: ChartColumn,
    title: 'Dashboard & reports',
    body: "Today's revenue, a 7-day trend, low-stock alerts and sales by day, product or category, in your own currency and timezone. Export to CSV.",
  },
  {
    icon: UserCog,
    title: 'Roles for your team',
    body: 'Administrators manage products, staff and settings. Cashiers sell. Cost prices stay hidden from anyone who does not need them.',
  },
  {
    icon: Users,
    title: 'Know your regulars',
    body: 'Attach a customer to a sale in one tap, or add a new one at the till without leaving the checkout.',
  },
  {
    icon: Printer,
    title: 'Receipts with your name on them',
    body: 'Set your own receipt header and footer once. Every printed receipt carries your shop name, items and change.',
  },
  {
    icon: Building2,
    title: 'Your shop, your own database',
    body: 'Each shop has its own address and its own database. Your products, sales and customers are never stored next to anyone else’s.',
  },
]

export interface Screen {
  id: string
  label: string
  title: string
  body: string
  image: string
  alt: string
}

/** Real screenshots of the app, served from public/screens. */
export const SCREENS: Screen[] = [
  {
    id: 'pos',
    label: 'Point of sale',
    title: 'Ring up a sale in seconds',
    body: 'Products, stock levels and the cart on one screen. Scan, tap, pay.',
    image: '/screens/pos.png',
    alt: 'The point of sale screen: a product grid with prices and stock, and a cart with a Pay button',
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    title: 'Your day at a glance',
    body: "Today's sales, the last 7 days, low-stock alerts and the latest sales.",
    image: '/screens/dashboard.png',
    alt: "The shop dashboard: today's sales, a 7-day revenue chart, low-stock alerts and recent sales",
  },
  {
    id: 'ledger',
    label: 'Stock ledger',
    title: 'Every stock change, explained',
    body: 'Each movement shows the quantity, the balance after it, the reason and who made it.',
    image: '/screens/stock-ledger.png',
    alt: 'The stock ledger: a list of stock changes with balance, reason and user',
  },
  {
    id: 'reports',
    label: 'Reports',
    title: 'Numbers that add up',
    body: 'Sales by day, product and category, with gross sales minus discounts equal to revenue.',
    image: '/screens/reports.png',
    alt: 'The sales report by product, with gross sales, discounts and revenue',
  },
]

/** "How it works": one product's journey through the shop. */
export const FLOW = [
  { title: 'Product', body: 'Added with its SKU, barcode, price and reorder level.' },
  { title: 'Stock in', body: 'Deliveries are received and logged in the ledger.' },
  { title: 'Sale', body: 'Scanned at the till, paid by cash or card.' },
  { title: 'Receipt', body: 'Printed with your header, footer and the change due.' },
  { title: 'Ledger', body: 'Stock goes down, with the sale as its reason.' },
  { title: 'Report', body: 'Revenue and sales by product update straight away.' },
]

export const DETAILS: Feature[] = [
  {
    icon: Banknote,
    title: 'Money counted to the sen',
    body: 'Amounts are stored as exact decimals, never rounded floating-point numbers. Your end-of-day total matches your till.',
  },
  {
    icon: ScanBarcode,
    title: 'The last unit is sold only once',
    body: 'If two cashiers sell the last item at the same moment, exactly one sale goes through. Stock never goes below what you really have.',
  },
  {
    icon: Copy,
    title: 'A double tap never charges twice',
    body: 'Pressed Pay twice or lost the connection mid-sale? The retry returns the original sale instead of creating a second one.',
  },
  {
    icon: LockKeyhole,
    title: 'Signed in to one shop only',
    body: 'A session belongs to its shop. Staff of one shop can never open another, and deactivated users are signed out immediately.',
  },
]

export interface Plan {
  name: string
  tagline: string
  /** Per shop, per month. null = "Custom". */
  monthly: number | null
  /** Per shop, per month, when billed yearly. */
  yearly: number | null
  featured: boolean
  cta: string
  includes: string[]
}

/*
 * Placeholder prices: replace with real ones before launch.
 */
export const PLANS: Plan[] = [
  {
    name: 'Kedai',
    tagline: 'For a single shop or kiosk.',
    monthly: 59,
    yearly: 47,
    featured: false,
    cta: 'Start with Kedai',
    includes: ['1 shop', 'Up to 3 staff accounts', 'POS with cash and card', 'Products, categories and stock ledger', 'Daily sales dashboard', 'Email support'],
  },
  {
    name: 'Niaga',
    tagline: 'For busy shops with a team.',
    monthly: 129,
    yearly: 103,
    featured: true,
    cta: 'Choose Niaga',
    includes: [
      '1 shop',
      'Unlimited staff accounts',
      'Everything in Kedai',
      'Reports by product and category',
      'CSV export',
      'Customers and receipt branding',
      'Priority support',
    ],
  },
  {
    name: 'Rangkaian',
    tagline: 'For groups running several shops.',
    monthly: null,
    yearly: null,
    featured: false,
    cta: 'Talk to us',
    includes: ['Several shops, each with its own data', 'Everything in Niaga', 'Help importing your products', 'Onboarding for your staff', 'A named contact'],
  },
]

/*
 * These quotes are illustrative, not from real customers. While this flag is
 * true the site says so under the quotes. Replace them, then set it to false.
 */
export const TESTIMONIALS_ARE_SAMPLES = true

export const TESTIMONIALS = [
  {
    quote: 'Stock-take used to take a whole Sunday. Now the ledger tells me where every missing packet went.',
    name: 'Shop owner',
    role: 'Mini market, 1 outlet',
  },
  {
    quote: 'New cashiers learn the till in one shift. Scan, tap Pay, give the change the screen shows.',
    name: 'Supervisor',
    role: 'Convenience store',
  },
  {
    quote: 'I check the day’s sales from my phone before closing, and the numbers match the drawer.',
    name: 'Owner',
    role: 'Kedai runcit, family business',
  },
]

export const FAQS = [
  {
    question: 'What is a shop code?',
    answer:
      'Every shop on KiraSettle has its own address, and the shop code is the first part of it (for "acme-mart.kirasettle", the code is "acme-mart"). Your shop admin can tell you yours. You enter it before signing in.',
  },
  {
    question: 'What hardware do I need?',
    answer:
      'A browser on any laptop, tablet, PC or phone. Barcode scanners that type into the keyboard work out of the box, and receipts print from the browser on any printer.',
  },
  {
    question: 'Can my cashiers see cost prices or change settings?',
    answer:
      'No. Cashiers can sell, look up sales and manage customers. Cost prices, staff accounts, reports and shop settings are for administrators only.',
  },
  {
    question: 'What if a sale was rung up wrongly?',
    answer: 'An administrator voids it with a reason. The sale stays on record as voided and its items go back into stock through the ledger.',
  },
  {
    question: 'Can I get my data out?',
    answer: 'Yes. Reports export to CSV, ready for a spreadsheet or your accountant.',
  },
  {
    question: 'How do I get KiraSettle for my shop?',
    answer: 'The KiraSettle team sets up your shop and its first administrator, then gives you your shop code. From there you add products and staff yourself.',
  },
]

export const ABOUT_CARDS: Feature[] = [
  {
    icon: Smartphone,
    title: 'Runs in the browser',
    body: 'Laptops, tablets and phones you already own. Nothing to install, nothing to update by hand.',
  },
  {
    icon: LockKeyhole,
    title: 'Private by design',
    body: 'One database per shop, sessions tied to their shop, and permissions checked on every request.',
  },
]
