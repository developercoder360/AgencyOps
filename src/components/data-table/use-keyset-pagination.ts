import * as React from "react"

export interface UseKeysetPaginationOptions<T> {
  rows: T[]
  getRowKey: (row: T) => string
  defaultPageSize?: number
  resetKey?: string
}

export interface UseKeysetPaginationResult<T> {
  pageRows: T[]
  pageSize: number
  setPageSize: (size: number) => void
  hasPreviousPage: boolean
  hasNextPage: boolean
  goToPrevious: () => void
  goToNext: () => void
  reset: () => void
  startItem: number
  endItem: number
  totalCount: number
  cursor: string | null
}

/**
 * Client-side keyset (cursor-based) pagination over a sorted/filtered row list.
 */
export function useKeysetPagination<T>({
  rows,
  getRowKey,
  defaultPageSize = 10,
  resetKey,
}: UseKeysetPaginationOptions<T>): UseKeysetPaginationResult<T> {
  const [pageSize, setPageSizeState] = React.useState(defaultPageSize)
  const [cursor, setCursor] = React.useState<string | null>(null)
  const [cursorStack, setCursorStack] = React.useState<(string | null)[]>([])

  const reset = React.useCallback(() => {
    setCursor(null)
    setCursorStack([])
  }, [])

  React.useEffect(() => {
    reset()
  }, [resetKey, reset])

  const startIndex = React.useMemo(() => {
    if (cursor === null) return 0
    const idx = rows.findIndex((row) => getRowKey(row) === cursor)
    return idx === -1 ? 0 : idx + 1
  }, [rows, cursor, getRowKey])

  const pageRows = React.useMemo(
    () => rows.slice(startIndex, startIndex + pageSize),
    [rows, startIndex, pageSize]
  )

  const totalCount = rows.length
  const hasPreviousPage = cursorStack.length > 0 && startIndex > 0
  const hasNextPage = startIndex + pageSize < totalCount
  const nextCursor =
    pageRows.length > 0 ? getRowKey(pageRows[pageRows.length - 1]) : null

  const goToNext = React.useCallback(() => {
    if (!hasNextPage || nextCursor === null) return
    setCursorStack((prev) => [...prev, cursor])
    setCursor(nextCursor)
  }, [hasNextPage, nextCursor, cursor])

  const goToPrevious = React.useCallback(() => {
    if (cursorStack.length === 0) return
    const prevCursor = cursorStack[cursorStack.length - 1]
    setCursorStack((prev) => prev.slice(0, -1))
    setCursor(prevCursor)
  }, [cursorStack])

  const setPageSize = React.useCallback(
    (size: number) => {
      setPageSizeState(size)
      reset()
    },
    [reset]
  )

  const startItem = totalCount === 0 ? 0 : startIndex + 1
  const endItem = Math.min(startIndex + pageRows.length, totalCount)

  return {
    pageRows,
    pageSize,
    setPageSize,
    hasPreviousPage,
    hasNextPage,
    goToPrevious,
    goToNext,
    reset,
    startItem,
    endItem,
    totalCount,
    cursor,
  }
}
