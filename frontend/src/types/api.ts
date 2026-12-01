/** Laravel API Resources wrap single objects in a `data` key: { data: T }. */
export interface ResourceResponse<T> {
  data: T
}

/**
 * A Laravel paginated resource collection: { data, links, meta }.
 * Generic over T, the item type: Paginated<PlatformTenant>, Paginated<AuditLogEntry>…
 */
export interface Paginated<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
    from: number | null
    to: number | null
  }
}
