import type { LucideIcon } from 'lucide-react'

/** One link in the sidebar. */
export interface NavItem {
  label: string
  /** Route path, e.g. "/products". */
  to: string
  icon: LucideIcon
  /**
   * Match the path exactly. Needed for "/": without it, "/" would count as
   * active on every page, because every path starts with "/".
   */
  end?: boolean
  /**
   * Only show the link to these roles. Omit for "everyone". Plain strings here,
   * so the layout stays independent of the auth feature's role type.
   */
  roles?: readonly string[]
}

/** A titled group of sidebar links, e.g. "Catalogue". */
export interface NavSection {
  title?: string
  items: NavItem[]
}
