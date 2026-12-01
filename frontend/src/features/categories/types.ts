/** GET /api/v1/categories (backend CategoryResource). */
export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  created_at: string
  updated_at: string
}
