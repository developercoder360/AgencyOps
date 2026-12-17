"use client"

import * as React from "react"
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import {
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Inbox,
  Search,
  X,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ExportDialog, type ExportColumnOption } from "./export-dialog"
import { FacetedFilterPopover } from "./faceted-filter"
import type { FacetedFilterConfig } from "./types"
import { useKeysetPagination } from "./use-keyset-pagination"

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function getColumnLabel(col: {
  id: string
  columnDef: { header?: unknown; meta?: unknown }
}): string {
  const metaLabel = (col.columnDef.meta as { label?: string } | undefined)?.label
  if (metaLabel) return metaLabel
  if (typeof col.columnDef.header === "string") return col.columnDef.header
  return col.id.replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim()
}

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  searchPlaceholder?: string
  facetedFilters?: FacetedFilterConfig[]
  dateField?: keyof TData | ((row: TData) => string)
  dateRangeLabel?: string
  exportModule?: string
  onRowClick?: (row: TData) => void
  isLoading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  toolbarExtra?: React.ReactNode
  filterExtra?: React.ReactNode
  hasExtraFilters?: boolean
  onResetExtraFilters?: () => void
  defaultPageSize?: number
  enableRowSelection?: boolean
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchPlaceholder = "Search records...",
  facetedFilters = [],
  dateField,
  dateRangeLabel = "Date range",
  exportModule = "Records",
  onRowClick,
  isLoading = false,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search query or clearing active filters.",
  toolbarExtra,
  filterExtra,
  hasExtraFilters = false,
  onResetExtraFilters,
  defaultPageSize = 10,
  enableRowSelection = true,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>()
  const [exportOpen, setExportOpen] = React.useState(false)

  // Optional date-range pre-filtering before passing to TanStack Table
  const dateFilteredData = React.useMemo(() => {
    if (!dateField || !dateRange?.from) return data
    const fromIso = toIsoDate(dateRange.from)
    const toIso = dateRange.to ? toIsoDate(dateRange.to) : fromIso
    return data.filter((row) => {
      const raw =
        typeof dateField === "function"
          ? dateField(row)
          : String((row as Record<string, unknown>)[dateField as string] ?? "")
      const datePart = raw.slice(0, 10)
      return datePart >= fromIso && datePart <= toIso
    })
  }, [data, dateField, dateRange])

  const pageRowsRef = React.useRef<{ id: string; getIsSelected: () => boolean }[]>([])

  const mergedColumns = React.useMemo<ColumnDef<TData, TValue>[]>(() => {
    if (!enableRowSelection) return columns
    const selectColumn: ColumnDef<TData, TValue> = {
      id: "select",
      header: () => {
        const currentRows = pageRowsRef.current
        const allSelected =
          currentRows.length > 0 && currentRows.every((r) => r.getIsSelected())
        const someSelected =
          currentRows.some((r) => r.getIsSelected()) && !allSelected
        return (
          <Checkbox
            checked={allSelected || (someSelected && "indeterminate")}
            onCheckedChange={(value) => {
              setRowSelection((prev) => {
                const next = { ...prev }
                for (const r of currentRows) {
                  if (value) next[r.id] = true
                  else delete next[r.id]
                }
                return next
              })
            }}
            aria-label="Select all rows on page"
          />
        )
      },
      cell: ({ row }) => (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center"
        >
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    }
    return [selectColumn, ...columns]
  }, [columns, enableRowSelection])

  // Enhance faceted filter columns with multi-select array filterFn when not set
  const tableColumns = React.useMemo(() => {
    const facetedIds = new Set(facetedFilters.map((f) => f.columnId))
    return mergedColumns.map((col) => {
      const colId =
        col.id ?? ("accessorKey" in col ? String(col.accessorKey) : undefined)
      if (colId && facetedIds.has(colId) && !col.filterFn) {
        return {
          ...col,
          filterFn: (
            row: { getValue: (id: string) => unknown },
            id: string,
            filterValue: unknown
          ) => {
            if (!Array.isArray(filterValue) || filterValue.length === 0) {
              return true
            }
            const cellVal = String(row.getValue(id) ?? "")
            return filterValue.includes(cellVal)
          },
        } as ColumnDef<TData, TValue>
      }
      return col
    })
  }, [mergedColumns, facetedFilters])

  const table = useReactTable({
    data: dateFilteredData,
    columns: tableColumns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      rowSelection,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  const sortedAndFilteredRows = table.getRowModel().rows
  const keysetResetKey = React.useMemo(
    () =>
      JSON.stringify({
        sorting,
        columnFilters,
        globalFilter,
        from: dateRange?.from?.getTime() ?? null,
        to: dateRange?.to?.getTime() ?? null,
        len: dateFilteredData.length,
      }),
    [sorting, columnFilters, globalFilter, dateRange, dateFilteredData.length]
  )
  const getRowKey = React.useCallback(
    (row: (typeof sortedAndFilteredRows)[number]) => row.id,
    []
  )
  const {
    pageRows,
    pageSize,
    setPageSize,
    hasPreviousPage,
    hasNextPage,
    goToPrevious,
    goToNext,
    startItem,
    endItem,
    totalCount,
  } = useKeysetPagination({
    rows: sortedAndFilteredRows,
    getRowKey,
    defaultPageSize,
    resetKey: keysetResetKey,
  })
  pageRowsRef.current = pageRows

  const exportColumns = React.useMemo<ExportColumnOption[]>(
    () =>
      table
        .getAllLeafColumns()
        .filter((col) => col.id !== "select" && col.id !== "actions")
        .map((col) => ({
          id: col.id,
          label: getColumnLabel(col),
        })),
    [table]
  )

  const hasActiveFilters =
    globalFilter.length > 0 ||
    columnFilters.length > 0 ||
    Boolean(dateRange?.from) ||
    hasExtraFilters

  function resetAllFilters() {
    setGlobalFilter("")
    setColumnFilters([])
    setDateRange(undefined)
    onResetExtraFilters?.()
  }

  const filteredRows = table.getFilteredRowModel().rows
  const selectedRows = table.getFilteredSelectedRowModel().rows
  const exportRowsCount =
    selectedRows.length > 0 ? selectedRows.length : filteredRows.length

  function handleExportDownload(
    formatType: "CSV" | "XLSX",
    selectedColIds: string[]
  ) {
    const sourceRows = selectedRows.length > 0 ? selectedRows : filteredRows
    const headers = selectedColIds.join(",")
    const lines = sourceRows.map((row) =>
      selectedColIds
        .map((colId) => {
          const val = row.getValue(colId)
          const str = Array.isArray(val)
            ? val.join("; ")
            : String(val ?? "")
          return `"${str.replace(/"/g, '""')}"`
        })
        .join(",")
    )
    const content = [headers, ...lines].join("\n")
    const blob = new Blob([content], {
      type:
        formatType === "CSV"
          ? "text/csv;charset=utf-8;"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${exportModule.toLowerCase().replace(/\s+/g, "-")}.${formatType.toLowerCase()}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {/* Global search */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-8 pl-8 text-sm"
            />
          </div>

          {/* Faceted filters */}
          {facetedFilters.map((filter) => {
            const col = table.getColumn(filter.columnId)
            if (!col) return null
            const selected = (col.getFilterValue() as string[] | undefined) ?? []
            const facets = col.accessorFn
              ? col.getFacetedUniqueValues()
              : new Map()

            return (
              <FacetedFilterPopover
                key={filter.columnId}
                filter={filter}
                selected={selected}
                facets={facets}
                onSelectChange={(next) => col.setFilterValue(next)}
              />
            )
          })}

          {/* Date-range filter */}
          {dateField ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-8 border-dashed gap-1.5",
                    dateRange?.from && "border-solid border-primary/50"
                  )}
                >
                  <CalendarIcon className="size-3.5" />
                  <span>
                    {dateRange?.from
                      ? dateRange.to
                        ? `${format(dateRange.from, "MMM d")} – ${format(
                            dateRange.to,
                            "MMM d"
                          )}`
                        : format(dateRange.from, "MMM d, yyyy")
                      : dateRangeLabel}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-3">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  defaultMonth={new Date(2026, 9, 1)}
                />
                {dateRange?.from ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setDateRange(undefined)}
                    className="mt-2 w-full"
                  >
                    Clear dates
                  </Button>
                ) : null}
              </PopoverContent>
            </Popover>
          ) : null}

          {filterExtra}

          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetAllFilters}
              className="h-8 gap-1 px-2 text-muted-foreground"
            >
              Reset
              <X className="size-3.5" />
            </Button>
          ) : null}
        </div>

        {/* Right toolbar actions */}
        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}

          {/* Column visibility toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5">
                <Columns3 className="size-3.5" />
                <span className="hidden sm:inline">Columns</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">
                Toggle columns
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table
                .getAllColumns()
                .filter(
                  (col) => typeof col.accessorFn !== "undefined" && col.getCanHide()
                )
                .map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    className="capitalize"
                    checked={col.getIsVisible()}
                    onCheckedChange={(value) => col.toggleVisibility(!!value)}
                  >
                    {getColumnLabel(col)}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Export button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExportOpen(true)}
            className="h-8 gap-1.5"
          >
            <Download className="size-3.5" />
            <span>Export</span>
          </Button>
        </div>
      </div>

      {/* Table container: horizontal scroll on narrow screens; single vertical document scroll */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="relative w-full overflow-x-auto">
          <table className="w-full min-w-full caption-bottom text-sm">
            <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur-xs">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="bg-muted/95">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, rowIdx) => (
                  <TableRow key={`skeleton-${rowIdx}`}>
                    {table.getVisibleLeafColumns().map((col) => (
                      <TableCell key={col.id}>
                        <Skeleton className="h-5 w-full max-w-[140px]" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : pageRows.length > 0 ? (
                pageRows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={(e) => {
                      if (!onRowClick) return
                      const target = e.target as HTMLElement
                      if (
                        target.closest(
                          'button,a,input,[role="checkbox"],[role="menuitem"]'
                        )
                      ) {
                        return
                      }
                      onRowClick(row.original)
                    }}
                    onKeyDown={(e) => {
                      if (
                        onRowClick &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        const target = e.target as HTMLElement
                        if (target.closest("button,a,input")) return
                        e.preventDefault()
                        onRowClick(row.original)
                      }
                    }}
                    className={cn(
                      onRowClick &&
                        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={table.getVisibleLeafColumns().length}
                    className="h-48 text-center"
                  >
                    <div className="mx-auto flex max-w-sm flex-col items-center justify-center gap-2 py-6">
                      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Inbox className="size-5" />
                      </div>
                      <div className="text-sm font-medium text-foreground">
                        {emptyTitle}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {emptyDescription}
                      </p>
                      {hasActiveFilters ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={resetAllFilters}
                          className="mt-1"
                        >
                          Clear all filters
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </table>
        </div>
      </div>

      {/* Keyset pagination footer */}
      <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted-foreground">
          {enableRowSelection ? (
            <>
              <span className="font-medium text-foreground">
                {selectedRows.length}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground">
                {filteredRows.length}
              </span>{" "}
              row(s) selected
            </>
          ) : totalCount === 0 ? (
            "Showing 0 record(s)"
          ) : (
            <>
              Showing{" "}
              <span className="font-medium text-foreground">
                {startItem}–{endItem}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground">{totalCount}</span>{" "}
              record(s)
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => setPageSize(Number(value))}
            >
              <SelectTrigger
                aria-label="Rows per page"
                className="h-8 w-[72px] text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 30, 50].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="text-xs font-medium tabular-nums">
            {totalCount === 0 ? "0 of 0" : `${startItem}–${endItem} of ${totalCount}`}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2.5 text-xs"
              onClick={goToPrevious}
              disabled={!hasPreviousPage}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 px-2.5 text-xs"
              onClick={goToNext}
              disabled={!hasNextPage}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Shared Export Dialog */}
      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        moduleName={exportModule}
        columns={exportColumns}
        rowCount={exportRowsCount}
        onExportDownload={handleExportDownload}
      />
    </div>
  )
}
