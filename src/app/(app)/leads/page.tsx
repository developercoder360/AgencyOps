"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import {
  DollarSign,
  Edit3,
  Eye,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  Trash2,
  TrendingUp,
  UserMinus,
  Users,
} from "lucide-react"
import {
  DataTable,
  DataTableColumnHeader,
  type FacetedFilterConfig,
} from "@/components/data-table"
import { LeadDetailSheet } from "@/components/leads/lead-detail-sheet"
import { LEAD_SOURCES, LeadFormSheet } from "@/components/leads/lead-form-sheet"
import {
  AvatarGroup,
  BrandBadge,
  ConfirmDeleteDialog,
  KpiCard,
  PageHeader,
  StatusBadge,
} from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatCurrency, toUsd } from "@/lib/currency"
import { useStore } from "@/lib/store"
import type { Lead, LeadStatus } from "@/types"

const LEAD_STATUSES: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal Sent",
  "Converted",
  "Lost",
]

interface LeadRowMetrics {
  settledUsd: number
  invoiceCount: number
  projectCount: number
  sortValueUsd: number
}

function copyText(value: string, label: string) {
  if (!value) {
    toast.error(`No ${label.toLowerCase()} available`)
    return
  }
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard
      .writeText(value)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error(`Unable to copy ${label.toLowerCase()}`))
  }
}

function LeadsPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const leadIdParam = searchParams.get("leadId")

  const {
    leads,
    brands,
    cities,
    users,
    invoices,
    projects,
    deleteLead,
    checkLeadDeletion,
  } = useStore()

  const [selectedLead, setSelectedLead] = React.useState<Lead | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingLead, setEditingLead] = React.useState<Lead | null>(null)

  const activeLead = React.useMemo(
    () =>
      selectedLead ??
      (leadIdParam ? leads.find((l) => l.id === leadIdParam) ?? null : null),
    [selectedLead, leadIdParam, leads]
  )

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<Lead | null>(null)
  const [deleteWarning, setDeleteWarning] = React.useState<string | undefined>()

  function openCreateSheet() {
    setEditingLead(null)
    setFormOpen(true)
  }

  const openEditSheet = React.useCallback((lead: Lead) => {
    setEditingLead(lead)
    setFormOpen(true)
  }, [])

  const promptDelete = React.useCallback(
    (lead: Lead) => {
      const check = checkLeadDeletion(lead.id)
      if (!check.allowed) {
        toast.error(check.reason || "Cannot delete this lead.")
        return
      }
      setDeleteWarning(undefined)
      setDeleteTarget(lead)
    },
    [checkLeadDeletion]
  )

  function handleConfirmDelete() {
    if (!deleteTarget) return
    const res = deleteLead(deleteTarget.id)
    if (!res.allowed) {
      toast.error(res.reason || "Failed to delete lead.")
    } else {
      toast.success(`Removed lead ${deleteTarget.code}`)
      if (selectedLead?.id === deleteTarget.id) {
        setSelectedLead(null)
      }
      if (editingLead?.id === deleteTarget.id) {
        setFormOpen(false)
      }
    }
    setDeleteTarget(null)
  }

  // Precompute per-lead invoice/project metrics and summary KPIs
  const { leadMetricsById, kpis } = React.useMemo(() => {
    const metricsMap = new Map<string, LeadRowMetrics>()
    let totalSettledUsd = 0
    let totalPipelineUsd = 0
    let convertedCount = 0
    let qualifiedCount = 0
    let unassignedCount = 0
    const brandIdSet = new Set<string>()

    for (const lead of leads) {
      if (lead.brandId) brandIdSet.add(lead.brandId)
      if (lead.status === "Converted") convertedCount += 1
      if (lead.status === "Qualified") qualifiedCount += 1
      if (!lead.assignedStaffIds || lead.assignedStaffIds.length === 0) {
        unassignedCount += 1
      }

      const emailLower = lead.email.toLowerCase().trim()
      const nameLower = lead.name.toLowerCase().trim()

      let settledUsd = 0
      let invoiceCount = 0
      for (const inv of invoices) {
        const matches =
          (inv.leadId && inv.leadId === lead.id) ||
          (inv.clientEmail &&
            inv.clientEmail.toLowerCase().trim() === emailLower) ||
          (inv.clientName && inv.clientName.toLowerCase().trim() === nameLower)
        if (!matches) continue
        invoiceCount += 1
        if (inv.status === "Success" || inv.status === "Processing") {
          settledUsd += toUsd(inv.total, inv.currency)
        }
      }

      let projectCount = 0
      for (const p of projects) {
        const matches =
          (p.leadId && p.leadId === lead.id) ||
          (p.clientName && p.clientName.toLowerCase().trim() === nameLower)
        if (matches) projectCount += 1
      }

      const estUsd = toUsd(lead.estimatedValue ?? 0, lead.currency || "USD")
      totalSettledUsd += settledUsd
      totalPipelineUsd += estUsd

      metricsMap.set(lead.id, {
        settledUsd: Math.round(settledUsd * 100) / 100,
        invoiceCount,
        projectCount,
        sortValueUsd: settledUsd > 0 ? settledUsd : estUsd,
      })
    }

    const conversionRate =
      leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : 0

    return {
      leadMetricsById: metricsMap,
      kpis: {
        total: leads.length,
        activeBrands: brandIdSet.size,
        totalSettledUsd: Math.round(totalSettledUsd * 100) / 100,
        totalPipelineUsd: Math.round(totalPipelineUsd * 100) / 100,
        conversionRate,
        convertedCount,
        qualifiedCount,
        unassignedCount,
      },
    }
  }, [leads, invoices, projects])

  const columns = React.useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        id: "id",
        accessorFn: (row) => row.code,
        meta: { label: "ID" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="ID" />
        ),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedLead(row.original)}
            className="whitespace-nowrap text-left font-mono text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            {row.original.code}
          </button>
        ),
      },
      {
        id: "lead",
        accessorFn: (row) => `${row.name} ${row.email} ${row.phone}`,
        meta: { label: "Lead" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Lead" />
        ),
        cell: ({ row }) => (
          <div className="max-w-[220px] min-w-0">
            <button
              type="button"
              onClick={() => setSelectedLead(row.original)}
              title={row.original.name}
              className="block w-full truncate text-left font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
            >
              {row.original.name}
            </button>
            <div
              title={row.original.email}
              className="truncate text-xs text-muted-foreground"
            >
              {row.original.email}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "brandName",
        meta: { label: "Brand" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Brand" />
        ),
        cell: ({ row }) => (
          <BrandBadge
            brandId={row.original.brandId}
            brandName={row.original.brandName}
            brands={brands}
          />
        ),
      },
      {
        accessorKey: "status",
        meta: { label: "Status" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) =>
          row.original.status ? (
            <StatusBadge status={row.original.status} />
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: "value",
        accessorFn: (row) => leadMetricsById.get(row.id)?.sortValueUsd ?? 0,
        meta: { label: "Value / Activity" },
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="Value"
            className="justify-end"
          />
        ),
        cell: ({ row }) => {
          const metrics = leadMetricsById.get(row.original.id)
          const hasSettled = (metrics?.settledUsd ?? 0) > 0
          const amountLabel = hasSettled
            ? formatCurrency(metrics?.settledUsd ?? 0, "USD")
            : formatCurrency(
                row.original.estimatedValue ?? 0,
                row.original.currency || "USD"
              )

          const invCount = metrics?.invoiceCount ?? 0
          const prjCount = metrics?.projectCount ?? 0
          const activityParts: string[] = []
          if (invCount > 0) activityParts.push(`${invCount} inv`)
          if (prjCount > 0) activityParts.push(`${prjCount} prj`)

          return (
            <div className="whitespace-nowrap text-right">
              <div className="text-xs font-semibold tabular-nums text-foreground">
                {amountLabel}
              </div>
              <div className="text-[11px] tabular-nums text-muted-foreground">
                {activityParts.length > 0
                  ? activityParts.join(" · ")
                  : hasSettled
                    ? "Settled"
                    : "Est. value"}
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: "source",
        meta: { label: "Source" },
        header: "Source",
        cell: ({ row }) => (
          <Badge variant="outline" className="whitespace-nowrap font-normal">
            {row.original.source}
          </Badge>
        ),
      },
      {
        accessorKey: "city",
        meta: { label: "Location" },
        header: "Location",
        cell: ({ row }) => {
          const cityObj = cities.find(
            (c) => c.name.toLowerCase() === row.original.city?.toLowerCase()
          )
          const state = row.original.state || cityObj?.state || ""
          const zip = row.original.zipCode ? ` ${row.original.zipCode}` : ""
          const label = `${row.original.city || ""}${state ? `, ${state}` : ""}${zip}`.trim()
          return (
            <span
              title={label || undefined}
              className="block max-w-[170px] truncate text-xs text-muted-foreground"
            >
              {label || "—"}
            </span>
          )
        },
      },
      {
        id: "assigned",
        accessorFn: (row) => {
          const staff = users.filter((u) =>
            (row.assignedStaffIds ?? []).includes(u.id)
          )
          return staff.length > 0
            ? staff.map((u) => u.name).join(", ")
            : "Unassigned"
        },
        enableGlobalFilter: false,
        getUniqueValues: (row) => row.assignedStaffIds ?? [],
        filterFn: (row, _columnId, filterValue: string[]) => {
          if (!Array.isArray(filterValue) || filterValue.length === 0) {
            return true
          }
          return filterValue.some((userId) =>
            (row.original.assignedStaffIds ?? []).includes(userId)
          )
        },
        meta: { label: "Assigned" },
        header: "Assigned",
        cell: ({ row }) => {
          const staff = users.filter((u) =>
            (row.original.assignedStaffIds ?? []).includes(u.id)
          )
          return staff.length > 0 ? (
            <AvatarGroup people={staff} max={3} />
          ) : (
            <span className="whitespace-nowrap text-xs text-amber-600 dark:text-amber-400">
              Unassigned
            </span>
          )
        },
      },
      {
        accessorKey: "createdAt",
        meta: { label: "Created" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Created" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
            {row.original.createdAt}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${row.original.code}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onSelect={() => setSelectedLead(row.original)}>
                <Eye className="size-3.5" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openEditSheet(row.original)}>
                <Edit3 className="size-3.5" />
                Edit Lead
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => copyText(row.original.email, "Email")}
              >
                <Mail className="size-3.5" />
                Copy Email
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => copyText(row.original.phone, "Phone")}
              >
                <Phone className="size-3.5" />
                Copy Phone
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => promptDelete(row.original)}
              >
                <Trash2 className="size-3.5" />
                Delete Lead
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [brands, cities, users, leadMetricsById, openEditSheet, promptDelete]
  )

  const facetedFilters = React.useMemo<FacetedFilterConfig[]>(
    () => [
      {
        columnId: "status",
        title: "Status",
        options: LEAD_STATUSES.map((s) => ({ label: s, value: s })),
      },
      {
        columnId: "brandName",
        title: "Brand",
        options: brands.map((b) => ({ label: b.name, value: b.name })),
      },
      {
        columnId: "source",
        title: "Source",
        options: LEAD_SOURCES.map((s) => ({ label: s, value: s })),
      },
      {
        columnId: "assigned",
        title: "Assigned User",
        options: [],
        requireSearch: true,
        searchPlaceholder: "Search users by name or email...",
        onSearch: async (query) => {
          const q = query.trim().toLowerCase()
          if (!q) return []
          await new Promise((resolve) => setTimeout(resolve, 180))
          return users
            .filter(
              (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q)
            )
            .map((u) => ({
              label: u.name,
              value: u.id,
              sublabel: u.role,
            }))
        },
      },
    ],
    [brands, users]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description="Track inbound inquiries across brands, acquisition channels, and client engagements."
        badge={<Badge variant="secondary">{leads.length} total</Badge>}
        actions={
          <Button type="button" onClick={openCreateSheet} className="gap-1.5">
            <Plus className="size-4" />
            New Lead
          </Button>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Leads"
          value={kpis.total}
          subtitle={`Across ${kpis.activeBrands} active brand${kpis.activeBrands === 1 ? "" : "s"}`}
          icon={<Users className="size-4" />}
        />
        <KpiCard
          title="Settled Revenue"
          value={formatCurrency(kpis.totalSettledUsd, "USD")}
          subtitle={`Est. pipeline ${formatCurrency(kpis.totalPipelineUsd, "USD")}`}
          icon={<DollarSign className="size-4" />}
        />
        <KpiCard
          title="Conversion Rate"
          value={`${kpis.conversionRate}%`}
          delta={`${kpis.convertedCount} converted`}
          deltaType={kpis.convertedCount > 0 ? "moderateIncrease" : "unchanged"}
          subtitle={`${kpis.qualifiedCount} qualified in pipeline`}
          icon={<TrendingUp className="size-4" />}
        />
        <KpiCard
          title="Unassigned Leads"
          value={kpis.unassignedCount}
          delta={kpis.unassignedCount > 0 ? "Needs owner" : "All covered"}
          deltaType={
            kpis.unassignedCount > 0 ? "moderateDecrease" : "moderateIncrease"
          }
          subtitle={
            kpis.unassignedCount > 0
              ? "Assign a staff member to follow up"
              : "Every lead has an assigned owner"
          }
          icon={<UserMinus className="size-4" />}
        />
      </div>

      <DataTable
        columns={columns}
        data={leads}
        searchPlaceholder="Search leads by name, email, phone, or city..."
        facetedFilters={facetedFilters}
        dateField="createdAt"
        exportModule="Leads"
        onRowClick={(lead) => setSelectedLead(lead)}
        emptyTitle="No leads found"
        emptyDescription="Try clearing your filters or add a new lead to get started."
      />

      {/* Lead Detail Drawer */}
      <LeadDetailSheet
        lead={activeLead}
        open={Boolean(activeLead)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLead(null)
            if (leadIdParam) {
              router.replace("/leads")
            }
          }
        }}
        onEdit={openEditSheet}
        onDelete={promptDelete}
      />

      {/* Create / Edit Lead Sheet */}
      <LeadFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        editingLead={editingLead}
        onSaved={(savedLead) => {
          if (editingLead) {
            setSelectedLead((prev) =>
              prev && prev.id === editingLead.id ? savedLead : prev
            )
          }
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete Lead "${deleteTarget?.name}" (${deleteTarget?.code})?`}
        description="Are you sure you want to remove this CRM lead? This action cannot be undone."
        warningMessage={deleteWarning}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default function LeadsPage() {
  return (
    <React.Suspense fallback={null}>
      <LeadsPageContent />
    </React.Suspense>
  )
}
