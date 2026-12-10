"use client"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { AlertCircle, Download, FileSpreadsheet, Plus, Trash2 } from "lucide-react"
import {
  DataTable,
  DataTableColumnHeader,
  ExportDialog,
  type FacetedFilterConfig,
} from "@/components/data-table"
import { ConfirmDeleteDialog, PageHeader, StatusBadge } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useStore } from "@/lib/store"
import type { ExportLog, ExportStatus } from "@/types"

const EXPORT_STATUSES: ExportStatus[] = [
  "queued",
  "processing",
  "completed",
  "failed",
]

export default function ExportLogsPage() {
  const { exportLogs, deleteExportLog, isLoaded } = useStore()
  const [selected, setSelected] = React.useState<ExportLog | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<ExportLog | null>(null)
  const [customExportOpen, setCustomExportOpen] = React.useState(false)

  function downloadFile(log: ExportLog) {
    const csv = `${log.columns.join(",")}\n# Downloaded ${log.fileName} (${log.rowCount} rows)\n`
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = log.fileName
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${log.fileName}`)
  }

  const promptDelete = React.useCallback((log: ExportLog) => {
    setDeleteTarget(log)
  }, [])

  function handleConfirmDelete() {
    if (!deleteTarget) return
    deleteExportLog(deleteTarget.id)
    toast.success(`Removed export log: ${deleteTarget.fileName}`)
    setDeleteTarget(null)
  }

  const columns = React.useMemo<ColumnDef<ExportLog>[]>(
    () => [
      {
        accessorKey: "fileName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="File" />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-4 shrink-0 text-primary" />
            <div>
              <div className="font-mono text-xs font-medium">
                {row.original.fileName}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {row.original.module}
              </div>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "format",
        header: "Format",
        cell: ({ row }) => (
          <Badge variant="outline">{row.original.format}</Badge>
        ),
      },
      {
        accessorKey: "rowCount",
        header: "Rows",
        cell: ({ row }) => (
          <span className="tabular-nums text-xs">
            {row.original.rowCount.toLocaleString("en-US")}
          </span>
        ),
      },
      {
        accessorKey: "exportedBy",
        header: "Exported By",
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "fileSize",
        header: "Size",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.fileSize}
          </span>
        ),
      },
      {
        accessorKey: "requestedAt",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Requested" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.requestedAt}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1 justify-end">
            {row.original.status === "completed" ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => downloadFile(row.original)}
                className="gap-1"
              >
                <Download className="size-3.5" />
                Download
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => promptDelete(row.original)}
              aria-label="Delete log"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [promptDelete]
  )

  const facetedFilters = React.useMemo<FacetedFilterConfig[]>(
    () => [
      {
        columnId: "status",
        title: "Status",
        options: EXPORT_STATUSES.map((s) => ({
          label: s.charAt(0).toUpperCase() + s.slice(1),
          value: s,
        })),
      },
      {
        columnId: "format",
        title: "Format",
        options: [
          { label: "XLSX", value: "XLSX" },
          { label: "CSV", value: "CSV" },
        ],
      },
    ],
    []
  )

  if (!isLoaded) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Export Logs"
        description="Audit background CSV & XLSX report jobs across sales, billing, delivery, and HR modules."
        badge={<Badge variant="secondary">{exportLogs.length} jobs</Badge>}
        actions={
          <Button
            type="button"
            onClick={() => setCustomExportOpen(true)}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            New Custom Export
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={exportLogs}
        searchPlaceholder="Search export files, module, user..."
        facetedFilters={facetedFilters}
        exportModule="Export Audit Logs"
        onRowClick={setSelected}
      />

      {/* Detail Sheet */}
      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <SheetContent side="right" className="sm:max-w-md">
          {selected ? (
            <>
              <SheetHeader className="border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <Badge variant="outline">{selected.format}</Badge>
                </div>
                <SheetTitle className="mt-1 font-mono text-base">
                  {selected.fileName}
                </SheetTitle>
                <SheetDescription>
                  Module: {selected.module} • {selected.rowCount} rows
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-4 text-sm">
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Exported By: </span>
                    <span className="font-medium">{selected.exportedBy || "System"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Requested At: </span>
                    <span className="font-mono">{selected.requestedAt}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">File Size: </span>
                    <span>{selected.fileSize}</span>
                  </div>
                </div>

                {selected.errorMessage ? (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{selected.errorMessage}</span>
                  </div>
                ) : null}

                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">
                    Included Columns
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.columns.map((c) => (
                      <Badge key={c} variant="secondary" className="font-mono">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ExportDialog
        open={customExportOpen}
        onOpenChange={setCustomExportOpen}
        moduleName="Consolidated Agency Report"
        columns={[
          { id: "id", label: "Record ID" },
          { id: "brand", label: "Brand" },
          { id: "client", label: "Client" },
          { id: "amountUsd", label: "USD Amount" },
          { id: "status", label: "Status" },
          { id: "createdAt", label: "Created Date" },
        ]}
        rowCount={142}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open: boolean) => !open && setDeleteTarget(null)}
        title={`Delete Export Log`}
        description={`Are you sure you want to remove the log entry for "${deleteTarget?.fileName}"?`}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
