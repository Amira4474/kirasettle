import { Compass } from 'lucide-react'
import { EmptyState } from './EmptyState'
import { PageHeader } from './PageHeader'

interface PlaceholderPageProps {
  title: string
  description: string
  /** The milestone that builds this page, e.g. "M7". */
  milestone: string
}

/**
 * Stands in for pages that later milestones build, so the navigation and
 * layout can be tried out now. Each one is replaced by a real page.
 */
export function PlaceholderPage({ title, description, milestone }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={Compass}
        title="Not built yet"
        description={`This page is part of milestone ${milestone} of the KiraSettle plan.`}
      />
    </>
  )
}
