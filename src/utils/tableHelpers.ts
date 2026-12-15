export function paginateRecords<T>(
  records: T[],
  page: number,
  pageSize: number
): {
  items: T[]
  totalItems: number
  totalPages: number
  safePage: number
} {
  const totalItems = records.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.max(1, Math.min(page, totalPages))
  const start = (safePage - 1) * pageSize
  return {
    items: records.slice(start, start + pageSize),
    totalItems,
    totalPages,
    safePage,
  }
}
