"use client"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Eye, FileCheck2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { BriefDetailSheet } from "@/components/briefs/brief-detail-sheet"
import { BriefFormDialog } from "@/components/briefs/brief-form-dialog"
import { BRIEF_TYPE_CONFIGS, BRIEF_TYPES_LIST } from "@/components/briefs/brief-schema"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { PageHeader } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "cn"
import { useStore } from "@/lib/store"
import type { BriefRecord, BriefType } from "@/types"

export default function BriefsPage() {
  const { briefs, brands, deleteBrief } = useStore()
  const [typeFilter, setTypeFilter] = React.useState<"all" | BriefType>("all")
  const [brandFilter, setBrandFilter] = React.useState<string>("all")
  const [clientTypeFilter, setClientTypeFilter] = React.useState<"all" | "direct" | "reseller">("all")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [selectedBrief, setSelectedBrief] = React.useState<BriefRecord | null>(null)

  const filteredBriefs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return briefs.filter((b) => {
      if (typeFilter !== "all" && b.type !== typeFilter) return false
      if (brandFilter !== "all" && b.brandId !== brandFilter) return false
      if (clientTypeFilter !== "all" && b.clientType !== clientTypeFilter) return false
      if (q) {
        const hay = `${b.code} ${b.companyName} ${b.clientName} ${b.email} ${b.brandName}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [briefs, typeFilter, brandFilter, clientTypeFilter, searchQuery])

  const columns: ColumnDef<BriefRecord>[] = React.useMemo(
    () => [
      {
        accessorKey: "code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="ID" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Brief Type" />
        ),
        cell: ({ row }) => {
          const cfg = BRIEF_TYPE_CONFIGS[row.original.type]
          return (
            <Badge variant="outline" className={cn("text-[11px]", cfg.badgeClass)}>
              {cfg.shortLabel}
            </Badge>
          )
        },
      },
      {
        accessorKey: "companyName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Company / Project" />
        ),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedBrief(row.original)}
            className="text-left font-medium text-foreground hover:underline cursor-pointer"
          >
            {row.original.companyName}
          </button>
        ),
      },
      {
        accessorKey: "clientName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Client" />
        ),
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="font-medium text-foreground">{row.original.clientName}</div>
            <div className="text-muted-foreground">{row.original.email}</div>
          </div>
        ),
      },
      {
        accessorKey: "brandName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Brand / Party" />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-foreground">
              {row.original.brandName}
            </span>
            {row.original.clientType === "reseller" ? (
              <Badge variant="secondary" className="text-[10px]">
                Reseller
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Submitted" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {row.original.createdAt}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSelectedBrief(row.original)}
              title="View Brief"
            >
              <Eye className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                deleteBrief(row.original.id)
                toast.success(`Removed ${row.original.code}`)
              }}
              title="Delete Brief"
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [deleteBrief]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Briefs"
        description="Structured intake forms for Website, Logo, Animation, Content, SMM, and SEO projects."
        actions={
          <Button size="sm" onClick={() => setFormOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            New Brief
          </Button>
        }
      />

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTypeFilter("all")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
            typeFilter === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-muted-foreground hover:text-foreground"
          )}
        >
          <FileCheck2 className="size-3.5" />
          All Briefs ({briefs.length})
        </button>
        {BRIEF_TYPES_LIST.map((item) => {
          const count = briefs.filter((b) => b.type === item.type).length
          return (
            <button
              key={item.type}
              type="button"
              onClick={() => setTypeFilter(item.type)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                typeFilter === item.type
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{item.shortLabel}</span>
              <span className="font-mono text-[11px] opacity-80">{count}</span>
            </button>
          )
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search company, client, email, or code..."
          className="max-w-xs"
        />
        <Select value={brandFilter} onValueChange={setBrandFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Brands" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Brands</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={clientTypeFilter}
          onValueChange={(v) =>
            setClientTypeFilter(v as "all" | "direct" | "reseller")
          }
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Channels</SelectItem>
            <SelectItem value="direct">Direct Brand</SelectItem>
            <SelectItem value="reseller">Reseller / Party</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={filteredBriefs}
        emptyTitle="No briefs found"
        emptyDescription="Submit a new Website, Logo, Animation, Content, SMM, or SEO brief to get started."
      />

      <BriefFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultType={typeFilter === "all" ? "website" : typeFilter}
      />

      <BriefDetailSheet
        brief={selectedBrief}
        open={Boolean(selectedBrief)}
        onOpenChange={(open) => {
          if (!open) setSelectedBrief(null)
        }}
      />
    </div>
  )
}
