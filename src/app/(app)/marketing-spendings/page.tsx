"use client"

import * as React from "react"
import Link from "next/link"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import { toast } from "sonner"
import {
  Award,
  CalendarIcon,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Percent,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { cn } from "cn"
import { ConfirmDeleteDialog, KpiCard, PageHeader } from "@/components/shared"
import { BarChart } from "@/components/tremor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { formatCurrency } from "@/lib/currency"
import { useStore } from "@/lib/store"
import type { Brand, LeadSource, MarketingSpend } from "@/types"

interface ChannelColumn {
  source: LeadSource
  label: string
}

const SPEND_CHANNELS: ChannelColumn[] = [
  { source: "Bing Ads", label: "Bing" },
  { source: "Google Ads", label: "Google" },
  { source: "Social Media", label: "Social Media" },
  { source: "Bark", label: "Bark" },
]

const SALES_CHANNELS: ChannelColumn[] = [
  { source: "Bing Ads", label: "Bing" },
  { source: "Google Ads", label: "Google" },
  { source: "Website", label: "Website" },
  { source: "Social Media", label: "Social Media" },
  { source: "Bark", label: "Bark" },
]

const ALL_SPEND_SOURCES: LeadSource[] = SPEND_CHANNELS.map((c) => c.source)

interface BrandDayRow {
  date: string
  brandId: string
  brandName: string
  brandCode: string
  brandColor: string
  budget: number
  spendEntries: MarketingSpend[]
  spending: Record<string, number>
  spendingTotal: number
  frontSales: Record<string, number>
  frontSalesTotal: number
  upsell: Record<string, number>
  upsellTotal: number
  totalSales: Record<string, number>
  totalSalesTotal: number
}

interface DateGroup {
  date: string
  label: string
  rows: BrandDayRow[]
  subtotal: {
    budget: number
    spending: Record<string, number>
    spendingTotal: number
    frontSales: Record<string, number>
    frontSalesTotal: number
    upsell: Record<string, number>
    upsellTotal: number
    totalSales: Record<string, number>
    totalSalesTotal: number
  }
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatMoneyOrDash(amount: number): string {
  if (!amount) return "--"
  return formatCurrency(amount, "USD")
}

function calcRoiPercent(revenue: number, spend: number): number | null {
  if (spend <= 0) return null
  return ((revenue - spend) / spend) * 100
}

function formatRoiOrDash(roi: number | null): string {
  if (roi === null) return "--"
  return `${roi.toFixed(2)}%`
}

function roiColorClass(roi: number | null): string {
  if (roi === null) return "text-muted-foreground"
  if (roi > 0) return "text-emerald-600 dark:text-emerald-400 font-medium"
  if (roi < 0) return "text-rose-600 dark:text-rose-400 font-medium"
  return "text-muted-foreground"
}

function createEmptyChannelMap(channels: ChannelColumn[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const ch of channels) {
    map[ch.source] = 0
  }
  return map
}

function sumChannelMaps(
  target: Record<string, number>,
  sourceMap: Record<string, number>,
  channels: ChannelColumn[]
) {
  for (const ch of channels) {
    target[ch.source] = (target[ch.source] ?? 0) + (sourceMap[ch.source] ?? 0)
  }
}

export default function MarketingSpendingsPage() {
  const {
    brands,
    marketingSpends,
    transactions,
    invoices,
    leads,
    createMarketingSpend,
    updateMarketingSpend,
    deleteMarketingSpend,
  } = useStore()

  const [logOpen, setLogOpen] = React.useState(false)
  const [editingRow, setEditingRow] = React.useState<BrandDayRow | null>(null)
  const [brandId, setBrandId] = React.useState("")
  const [spendDate, setSpendDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  )
  const [budgetAmount, setBudgetAmount] = React.useState("")
  const [channelAmounts, setChannelAmounts] = React.useState<
    Record<string, string>
  >({
    "Bing Ads": "",
    "Google Ads": "",
    "Social Media": "",
    Bark: "",
  })

  const [brandFilter, setBrandFilter] = React.useState<string>("all")
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>()
  const [isGraphOpen, setIsGraphOpen] = React.useState(true)
  const [deleteTarget, setDeleteTarget] = React.useState<MarketingSpend | null>(null)

  const activeBrandId = brandId || brands[0]?.id || ""

  const resolvedSales = React.useMemo(() => {
    const invoiceById = new Map(invoices.map((inv) => [inv.id, inv]))
    const leadById = new Map(leads.map((ld) => [ld.id, ld]))
    return transactions.map((tx) => {
      const linkedInvoice = invoiceById.get(tx.invoiceId)
      const linkedLead = linkedInvoice?.leadId
        ? leadById.get(linkedInvoice.leadId)
        : undefined
      return {
        ...tx,
        date: tx.createdAt.slice(0, 10),
        saleType: tx.saleType ?? linkedInvoice?.saleType ?? "Sale",
        source: tx.source ?? linkedLead?.source ?? "Website",
      }
    })
  }, [transactions, invoices, leads])

  const filteredSpends = React.useMemo(() => {
    const fromIso = dateRange?.from ? toIsoDate(dateRange.from) : null
    const toIso = dateRange?.from
      ? dateRange.to
        ? toIsoDate(dateRange.to)
        : fromIso
      : null
    return marketingSpends.filter((s) => {
      if (brandFilter !== "all" && s.brandId !== brandFilter) return false
      if (fromIso && toIso && (s.date < fromIso || s.date > toIso)) return false
      return true
    })
  }, [marketingSpends, brandFilter, dateRange])

  const filteredSales = React.useMemo(() => {
    const fromIso = dateRange?.from ? toIsoDate(dateRange.from) : null
    const toIso = dateRange?.from
      ? dateRange.to
        ? toIsoDate(dateRange.to)
        : fromIso
      : null
    return resolvedSales.filter((tx) => {
      if (brandFilter !== "all" && tx.brandId !== brandFilter) return false
      if (fromIso && toIso && (tx.date < fromIso || tx.date > toIso)) return false
      return true
    })
  }, [resolvedSales, brandFilter, dateRange])

  // Section 1: 8 KPI Cards
  const kpis = React.useMemo(() => {
    const totalSpendings = filteredSpends.reduce((sum, s) => sum + s.spendUsd, 0)

    const successSales = filteredSales.filter((tx) => tx.status === "Success")
    const totalFrontSales = successSales
      .filter((tx) => tx.saleType === "Sale")
      .reduce((sum, tx) => sum + tx.amountUsd, 0)
    const totalUpsellSales = successSales
      .filter((tx) => tx.saleType === "Upsell")
      .reduce((sum, tx) => sum + tx.amountUsd, 0)
    const totalGrossSales = totalFrontSales + totalUpsellSales

    const cbRefundTxs = filteredSales.filter(
      (tx) =>
        tx.status === "Chargeback" ||
        tx.status === "Refunded" ||
        tx.status === "Refund Requested"
    )
    const chargebacksAndRefunds = cbRefundTxs.reduce(
      (sum, tx) => sum + tx.amountUsd,
      0
    )

    const cbWonTxs = filteredSales.filter(
      (tx) =>
        tx.status === "Success" &&
        tx.events.some((evt) => evt.status === "Chargeback")
    )
    const chargebackWon = cbWonTxs.reduce((sum, tx) => sum + tx.amountUsd, 0)

    const totalNetSales = totalGrossSales - chargebacksAndRefunds + chargebackWon
    const frontRoi = calcRoiPercent(totalFrontSales, totalSpendings) ?? 0
    const totalRoi = calcRoiPercent(totalNetSales, totalSpendings) ?? 0

    return {
      totalSpendings,
      totalFrontSales,
      totalUpsellSales,
      totalGrossSales,
      chargebacksAndRefunds,
      cbRefundCount: cbRefundTxs.length,
      chargebackWon,
      cbWonCount: cbWonTxs.length,
      totalNetSales,
      frontRoi,
      totalRoi,
    }
  }, [filteredSpends, filteredSales])

  // Section 2: Daily Graph (Spending vs Front Sales vs Total Sales)
  const chartData = React.useMemo(() => {
    const byDate = new Map<
      string,
      { iso: string; date: string; Spending: number; "Front Sales": number; "Total Sales": number }
    >()

    const ensureEntry = (iso: string) => {
      const existing = byDate.get(iso)
      if (existing) return existing
      const created = {
        iso,
        date: iso.slice(5),
        Spending: 0,
        "Front Sales": 0,
        "Total Sales": 0,
      }
      byDate.set(iso, created)
      return created
    }

    for (const s of filteredSpends) {
      ensureEntry(s.date).Spending += s.spendUsd
    }
    for (const tx of filteredSales) {
      if (tx.status !== "Success") continue
      const entry = ensureEntry(tx.date)
      if (tx.saleType === "Sale") {
        entry["Front Sales"] += tx.amountUsd
      }
      entry["Total Sales"] += tx.amountUsd
    }

    return Array.from(byDate.values())
      .sort((a, b) => a.iso.localeCompare(b.iso))
      .slice(-21)
      .map(({ date, Spending, "Front Sales": front, "Total Sales": total }) => ({
        date,
        Spending: Math.round(Spending),
        "Front Sales": Math.round(front),
        "Total Sales": Math.round(total),
      }))
  }, [filteredSpends, filteredSales])

  // Section 3: Daily Brand × Channel Performance Matrix (matches attached table)
  const dateGroups = React.useMemo<DateGroup[]>(() => {
    const brandById = new Map<string, Brand>(brands.map((b) => [b.id, b]))
    const rowMap = new Map<string, BrandDayRow>()

    const ensureRow = (date: string, bId: string, fallbackName: string): BrandDayRow => {
      const key = `${date}__${bId}`
      const existing = rowMap.get(key)
      if (existing) return existing
      const brand = brandById.get(bId)
      const created: BrandDayRow = {
        date,
        brandId: bId,
        brandName: brand?.name ?? fallbackName,
        brandCode:
          brand?.logoText ??
          fallbackName
            .split(/\s+/)
            .map((w) => w[0])
            .join("")
            .slice(0, 3)
            .toUpperCase(),
        brandColor: brand?.primaryColor ?? "#2563EB",
        budget: 0,
        spendEntries: [],
        spending: createEmptyChannelMap(SPEND_CHANNELS),
        spendingTotal: 0,
        frontSales: createEmptyChannelMap(SALES_CHANNELS),
        frontSalesTotal: 0,
        upsell: createEmptyChannelMap(SALES_CHANNELS),
        upsellTotal: 0,
        totalSales: createEmptyChannelMap(SALES_CHANNELS),
        totalSalesTotal: 0,
      }
      rowMap.set(key, created)
      return created
    }

    for (const s of filteredSpends) {
      const row = ensureRow(s.date, s.brandId, s.brandName)
      row.spendEntries.push(s)
      row.spending[s.source] = (row.spending[s.source] ?? 0) + s.spendUsd
      row.spendingTotal += s.spendUsd
      if (typeof s.budget === "number") {
        row.budget = s.budget
      } else if (!row.spendEntries.some((e) => typeof e.budget === "number")) {
        row.budget += s.spendUsd
      }
    }

    for (const tx of filteredSales) {
      if (tx.status !== "Success") continue
      const row = ensureRow(tx.date, tx.brandId, tx.brandName)
      if (tx.saleType === "Upsell") {
        row.upsell[tx.source] = (row.upsell[tx.source] ?? 0) + tx.amountUsd
        row.upsellTotal += tx.amountUsd
      } else {
        row.frontSales[tx.source] = (row.frontSales[tx.source] ?? 0) + tx.amountUsd
        row.frontSalesTotal += tx.amountUsd
      }
      row.totalSales[tx.source] = (row.totalSales[tx.source] ?? 0) + tx.amountUsd
      row.totalSalesTotal += tx.amountUsd
    }

    const byDate = new Map<string, BrandDayRow[]>()
    for (const row of rowMap.values()) {
      const list = byDate.get(row.date) ?? []
      list.push(row)
      byDate.set(row.date, list)
    }

    return Array.from(byDate.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, rows]) => {
        const sortedRows = rows.sort((a, b) =>
          a.brandName.localeCompare(b.brandName)
        )
        const subtotal = {
          budget: 0,
          spending: createEmptyChannelMap(SPEND_CHANNELS),
          spendingTotal: 0,
          frontSales: createEmptyChannelMap(SALES_CHANNELS),
          frontSalesTotal: 0,
          upsell: createEmptyChannelMap(SALES_CHANNELS),
          upsellTotal: 0,
          totalSales: createEmptyChannelMap(SALES_CHANNELS),
          totalSalesTotal: 0,
        }
        for (const r of sortedRows) {
          subtotal.budget += r.budget
          subtotal.spendingTotal += r.spendingTotal
          subtotal.frontSalesTotal += r.frontSalesTotal
          subtotal.upsellTotal += r.upsellTotal
          subtotal.totalSalesTotal += r.totalSalesTotal
          sumChannelMaps(subtotal.spending, r.spending, SPEND_CHANNELS)
          sumChannelMaps(subtotal.frontSales, r.frontSales, SALES_CHANNELS)
          sumChannelMaps(subtotal.upsell, r.upsell, SALES_CHANNELS)
          sumChannelMaps(subtotal.totalSales, r.totalSales, SALES_CHANNELS)
        }
        return {
          date,
          label: formatDisplayDate(date),
          rows: sortedRows,
          subtotal,
        }
      })
  }, [brands, filteredSpends, filteredSales])

  function openNewSpendDialog() {
    setEditingRow(null)
    setBrandId(brands[0]?.id ?? "")
    setSpendDate(new Date().toISOString().slice(0, 10))
    setBudgetAmount("")
    setChannelAmounts({
      "Bing Ads": "",
      "Google Ads": "",
      "Social Media": "",
      Bark: "",
    })
    setLogOpen(true)
  }

  function openEditSpendDialog(row: BrandDayRow) {
    setEditingRow(row)
    setBrandId(row.brandId)
    setSpendDate(row.date)
    setBudgetAmount(row.budget > 0 ? String(row.budget) : "")
    setChannelAmounts({
      "Bing Ads": row.spending["Bing Ads"] ? String(row.spending["Bing Ads"]) : "",
      "Google Ads": row.spending["Google Ads"]
        ? String(row.spending["Google Ads"])
        : "",
      "Social Media": row.spending["Social Media"]
        ? String(row.spending["Social Media"])
        : "",
      Bark: row.spending["Bark"] ? String(row.spending["Bark"]) : "",
    })
    setLogOpen(true)
  }

  function handleSaveSpend(e: React.FormEvent) {
    e.preventDefault()
    const brand = brands.find((b) => b.id === activeBrandId) ?? brands[0]
    if (!brand) {
      toast.error("Please add a brand first.")
      return
    }

    const parsedBudget = Math.max(0, parseFloat(budgetAmount) || 0)

    if (editingRow) {
      for (const ch of SPEND_CHANNELS) {
        const amount = Math.max(0, parseFloat(channelAmounts[ch.source] || "0") || 0)
        const existing = editingRow.spendEntries.find(
          (entry) => entry.source === ch.source
        )
        if (existing) {
          if (amount > 0) {
            updateMarketingSpend(existing.id, {
              spendUsd: amount,
              budget: parsedBudget || undefined,
            })
          } else {
            deleteMarketingSpend(existing.id)
          }
        } else if (amount > 0) {
          const clicks = Math.round(amount * 2.3)
          createMarketingSpend({
            brandId: editingRow.brandId,
            brandName: editingRow.brandName,
            source: ch.source,
            date: editingRow.date,
            budget: parsedBudget || undefined,
            spendUsd: amount,
            impressions: clicks * 24,
            clicks,
            leadsGenerated: Math.max(1, Math.round(clicks * 0.08)),
            revenueAttributedUsd: Math.round(amount * 2.8),
          })
        }
      }
      toast.success(
        `Updated spending for ${editingRow.brandName} (${formatDisplayDate(editingRow.date)})`
      )
    } else {
      let createdCount = 0
      for (const ch of SPEND_CHANNELS) {
        const amount = Math.max(0, parseFloat(channelAmounts[ch.source] || "0") || 0)
        if (amount <= 0) continue
        const clicks = Math.round(amount * 2.3)
        createMarketingSpend({
          brandId: brand.id,
          brandName: brand.name,
          source: ch.source,
          date: spendDate,
          budget: parsedBudget || undefined,
          spendUsd: amount,
          impressions: clicks * 24,
          clicks,
          leadsGenerated: Math.max(1, Math.round(clicks * 0.08)),
          revenueAttributedUsd: Math.round(amount * 2.8),
        })
        createdCount++
      }
      if (createdCount === 0) {
        toast.error("Enter a spend amount for at least one channel.")
        return
      }
      toast.success(
        `Added spending for ${brand.name} (${formatDisplayDate(spendDate)})`
      )
    }

    setLogOpen(false)
    setEditingRow(null)
  }

  const promptDelete = React.useCallback((item: MarketingSpend) => {
    setDeleteTarget(item)
  }, [])

  function handleConfirmDelete() {
    if (!deleteTarget) return
    deleteMarketingSpend(deleteTarget.id)
    toast.success(`Removed spend entry for ${deleteTarget.brandName}`)
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing"
        description="Channel spend allocation, front & upsell sales performance, and daily ROI analytics across brands."
        badge={<Badge variant="secondary">{dateGroups.length} days</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-9 border-dashed gap-1.5 text-xs",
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
                      : "Date range"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-3">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  defaultMonth={new Date(2026, 10, 1)}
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

            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="h-9 w-44 text-xs">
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
            <Button
              type="button"
              onClick={openNewSpendDialog}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Add Spending
            </Button>
          </div>
        }
      />

      {/* 1st Section: 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Spendings"
          value={formatCurrency(kpis.totalSpendings)}
          subtitle={`${filteredSpends.length} spend entries`}
          icon={<Wallet className="size-4" />}
        />
        <KpiCard
          title="Total Front Sales"
          value={formatCurrency(kpis.totalFrontSales)}
          subtitle="Initial Sale transactions"
          icon={<DollarSign className="size-4" />}
        />
        <KpiCard
          title="Total Gross Sales"
          value={formatCurrency(kpis.totalGrossSales)}
          subtitle={`Includes ${formatCurrency(kpis.totalUpsellSales)} upsells`}
          icon={<TrendingUp className="size-4" />}
        />
        <KpiCard
          title="Chargebacks/Refunds"
          value={formatCurrency(kpis.chargebacksAndRefunds)}
          subtitle={`${kpis.cbRefundCount} disputed / refunded`}
          icon={<ShieldAlert className="size-4" />}
        />
        <KpiCard
          title="Chargeback Won"
          value={formatCurrency(kpis.chargebackWon)}
          subtitle={`${kpis.cbWonCount} recovered disputes`}
          icon={<Award className="size-4" />}
        />
        <KpiCard
          title="Total Net Sales"
          value={formatCurrency(kpis.totalNetSales)}
          subtitle="Gross minus chargebacks/refunds"
          icon={<RotateCcw className="size-4" />}
        />
        <KpiCard
          title="Front ROI"
          value={`${kpis.frontRoi.toFixed(2)}%`}
          delta={kpis.frontRoi >= 0 ? "Positive" : "Negative"}
          deltaType={kpis.frontRoi >= 0 ? "increase" : "decrease"}
          icon={<Percent className="size-4" />}
        />
        <KpiCard
          title="Total ROI"
          value={`${kpis.totalRoi.toFixed(2)}%`}
          delta={kpis.totalRoi >= 0 ? "Positive" : "Negative"}
          deltaType={kpis.totalRoi >= 0 ? "increase" : "decrease"}
          icon={<TrendingUp className="size-4" />}
        />
      </div>

      {/* 2nd Section: Collapsible Graph */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <CardTitle>Spending vs Front Sales vs Total Sales</CardTitle>
            <CardDescription>
              Daily USD media spend compared against Front Sales and Total Gross Sales
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsGraphOpen((prev) => !prev)}
            className="shrink-0 gap-1.5 text-xs text-muted-foreground"
            aria-expanded={isGraphOpen}
          >
            {isGraphOpen ? (
              <>
                Collapse
                <ChevronUp className="size-4" />
              </>
            ) : (
              <>
                Expand
                <ChevronDown className="size-4" />
              </>
            )}
          </Button>
        </CardHeader>
        {isGraphOpen ? (
          <CardContent>
            {chartData.length > 0 ? (
              <BarChart
                data={chartData}
                index="date"
                categories={["Spending", "Front Sales", "Total Sales"]}
                colors={["rose", "emerald", "violet"]}
                valueFormatter={(v) => formatCurrency(v, "USD", true)}
              />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                No marketing activity recorded yet.
              </div>
            )}
          </CardContent>
        ) : null}
      </Card>

      {/* 3rd Section: Performance Matrix Table */}
      <Card className="overflow-hidden py-0">
            <CardContent className="p-0">
              {dateGroups.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No daily spending or sales data available yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-center text-xs whitespace-nowrap">
                    <thead>
                      {/* Super Header Row */}
                      <tr className="text-[11px] font-bold tracking-wider uppercase text-white">
                        <th
                          rowSpan={2}
                          className="border border-slate-700 bg-slate-900 px-3 py-2.5 text-left"
                        >
                          Date
                        </th>
                        <th
                          rowSpan={2}
                          className="border border-slate-700 bg-slate-900 px-3 py-2.5"
                        >
                          Brand
                        </th>
                        <th
                          rowSpan={2}
                          className="border border-slate-700 bg-slate-900 px-3 py-2.5"
                        >
                          Budget
                        </th>
                        <th
                          colSpan={SPEND_CHANNELS.length + 1}
                          className="border border-red-900 bg-red-800 px-2 py-2"
                        >
                          Spending
                        </th>
                        <th
                          colSpan={SALES_CHANNELS.length + 1}
                          className="border border-emerald-900 bg-emerald-800 px-2 py-2"
                        >
                          Front Sales
                        </th>
                        <th
                          colSpan={SALES_CHANNELS.length + 1}
                          className="border border-blue-900 bg-blue-700 px-2 py-2"
                        >
                          Upsell
                        </th>
                        <th
                          colSpan={SALES_CHANNELS.length + 1}
                          className="border border-purple-900 bg-purple-700 px-2 py-2"
                        >
                          Total Sales
                        </th>
                        <th
                          colSpan={SPEND_CHANNELS.length + 1}
                          className="border border-amber-900 bg-amber-800 px-2 py-2"
                        >
                          Front ROI
                        </th>
                        <th
                          colSpan={SPEND_CHANNELS.length + 1}
                          className="border border-indigo-900 bg-indigo-800 px-2 py-2"
                        >
                          Total ROI
                        </th>
                      </tr>

                      {/* Sub-Header Channel Row */}
                      <tr className="text-[11px] font-semibold text-white">
                        {SPEND_CHANNELS.map((ch) => (
                          <th
                            key={`sp-h-${ch.source}`}
                            className="border border-red-800 bg-red-700 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-red-800 bg-red-800 px-2.5 py-1.5">
                          Total
                        </th>

                        {SALES_CHANNELS.map((ch) => (
                          <th
                            key={`fs-h-${ch.source}`}
                            className="border border-emerald-800 bg-emerald-700 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-emerald-800 bg-emerald-800 px-2.5 py-1.5">
                          Total
                        </th>

                        {SALES_CHANNELS.map((ch) => (
                          <th
                            key={`up-h-${ch.source}`}
                            className="border border-blue-700 bg-blue-600 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-blue-700 bg-blue-700 px-2.5 py-1.5">
                          Total
                        </th>

                        {SALES_CHANNELS.map((ch) => (
                          <th
                            key={`ts-h-${ch.source}`}
                            className="border border-purple-700 bg-purple-600 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-purple-700 bg-purple-700 px-2.5 py-1.5">
                          Total
                        </th>

                        {SPEND_CHANNELS.map((ch) => (
                          <th
                            key={`fr-h-${ch.source}`}
                            className="border border-amber-800 bg-amber-700 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-amber-800 bg-amber-800 px-2.5 py-1.5">
                          Total
                        </th>

                        {SPEND_CHANNELS.map((ch) => (
                          <th
                            key={`tr-h-${ch.source}`}
                            className="border border-indigo-800 bg-indigo-700 px-2.5 py-1.5"
                          >
                            {ch.label}
                          </th>
                        ))}
                        <th className="border border-indigo-800 bg-indigo-800 px-2.5 py-1.5">
                          Total
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border bg-card">
                      {dateGroups.map((group) => (
                        <React.Fragment key={group.date}>
                          {group.rows.map((row) => {
                            const primarySpend = row.spendEntries[0]
                            return (
                              <tr
                                key={`${row.date}-${row.brandId}`}
                                className="hover:bg-muted/30"
                              >
                                {/* DATE + optional spend edit/delete */}
                                <td className="border border-border px-3 py-2 text-left tabular-nums">
                                  <div className="font-medium text-foreground">
                                    {group.label}
                                  </div>
                                  {primarySpend ? (
                                    <div className="mt-0.5 flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => openEditSpendDialog(row)}
                                        title={`Edit ${row.brandName} spend`}
                                        className="text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
                                      >
                                        <Pencil className="size-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => promptDelete(primarySpend)}
                                        title={`Delete ${row.brandName} spend`}
                                        className="text-rose-600 hover:text-rose-500 dark:text-rose-400"
                                      >
                                        <Trash2 className="size-3" />
                                      </button>
                                    </div>
                                  ) : null}
                                </td>

                                {/* BRAND */}
                                <td className="border border-border px-3 py-2">
                                  <span
                                    title={row.brandName}
                                    className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-muted/40 text-[10px] font-bold"
                                    style={{
                                      color: row.brandColor,
                                      borderColor: `${row.brandColor}40`,
                                    }}
                                  >
                                    {row.brandCode}
                                  </span>
                                </td>

                                {/* BUDGET */}
                                <td className="border border-border px-3 py-2 font-semibold tabular-nums text-foreground">
                                  {formatMoneyOrDash(row.budget)}
                                </td>

                                {/* SPENDING */}
                                {SPEND_CHANNELS.map((ch) => (
                                  <td
                                    key={`sp-${ch.source}`}
                                    className="border border-border px-2.5 py-2 tabular-nums text-rose-600 dark:text-rose-400"
                                  >
                                    {formatMoneyOrDash(row.spending[ch.source] ?? 0)}
                                  </td>
                                ))}
                                <td className="border border-border bg-rose-50/80 px-2.5 py-2 font-bold tabular-nums text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                                  {formatMoneyOrDash(row.spendingTotal)}
                                </td>

                                {/* FRONT SALES */}
                                {SALES_CHANNELS.map((ch) => (
                                  <td
                                    key={`fs-${ch.source}`}
                                    className="border border-border px-2.5 py-2 tabular-nums text-emerald-600 dark:text-emerald-400"
                                  >
                                    {formatMoneyOrDash(row.frontSales[ch.source] ?? 0)}
                                  </td>
                                ))}
                                <td className="border border-border bg-emerald-50/80 px-2.5 py-2 font-bold tabular-nums text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                                  {formatMoneyOrDash(row.frontSalesTotal)}
                                </td>

                                {/* UPSELL */}
                                {SALES_CHANNELS.map((ch) => (
                                  <td
                                    key={`up-${ch.source}`}
                                    className="border border-border px-2.5 py-2 tabular-nums text-blue-600 dark:text-blue-400"
                                  >
                                    {formatMoneyOrDash(row.upsell[ch.source] ?? 0)}
                                  </td>
                                ))}
                                <td className="border border-border bg-blue-50/80 px-2.5 py-2 font-bold tabular-nums text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                                  {formatMoneyOrDash(row.upsellTotal)}
                                </td>

                                {/* TOTAL SALES */}
                                {SALES_CHANNELS.map((ch) => (
                                  <td
                                    key={`ts-${ch.source}`}
                                    className="border border-border px-2.5 py-2 tabular-nums text-purple-600 dark:text-purple-400"
                                  >
                                    {formatMoneyOrDash(row.totalSales[ch.source] ?? 0)}
                                  </td>
                                ))}
                                <td className="border border-border bg-purple-50/80 px-2.5 py-2 font-bold tabular-nums text-purple-700 dark:bg-purple-950/30 dark:text-purple-300">
                                  {formatMoneyOrDash(row.totalSalesTotal)}
                                </td>

                                {/* FRONT ROI */}
                                {SPEND_CHANNELS.map((ch) => {
                                  const roi = calcRoiPercent(
                                    row.frontSales[ch.source] ?? 0,
                                    row.spending[ch.source] ?? 0
                                  )
                                  return (
                                    <td
                                      key={`fr-${ch.source}`}
                                      className={cn(
                                        "border border-border px-2.5 py-2 tabular-nums",
                                        roiColorClass(roi)
                                      )}
                                    >
                                      {formatRoiOrDash(roi)}
                                    </td>
                                  )
                                })}
                                {(() => {
                                  const totalFrontRoi = calcRoiPercent(
                                    row.frontSalesTotal,
                                    row.spendingTotal
                                  )
                                  return (
                                    <td
                                      className={cn(
                                        "border border-border bg-amber-50/80 px-2.5 py-2 font-bold tabular-nums dark:bg-amber-950/30",
                                        roiColorClass(totalFrontRoi)
                                      )}
                                    >
                                      {formatRoiOrDash(totalFrontRoi)}
                                    </td>
                                  )
                                })()}

                                {/* TOTAL ROI */}
                                {SPEND_CHANNELS.map((ch) => {
                                  const roi = calcRoiPercent(
                                    row.totalSales[ch.source] ?? 0,
                                    row.spending[ch.source] ?? 0
                                  )
                                  return (
                                    <td
                                      key={`tr-${ch.source}`}
                                      className={cn(
                                        "border border-border px-2.5 py-2 tabular-nums",
                                        roiColorClass(roi)
                                      )}
                                    >
                                      {formatRoiOrDash(roi)}
                                    </td>
                                  )
                                })}
                                {(() => {
                                  const totalRowRoi = calcRoiPercent(
                                    row.totalSalesTotal,
                                    row.spendingTotal
                                  )
                                  return (
                                    <td
                                      className={cn(
                                        "border border-border bg-indigo-50/80 px-2.5 py-2 font-bold tabular-nums dark:bg-indigo-950/30",
                                        roiColorClass(totalRowRoi)
                                      )}
                                    >
                                      {formatRoiOrDash(totalRowRoi)}
                                    </td>
                                  )
                                })()}
                              </tr>
                            )
                          })}

                          {/* Subtotal Row per Date Group */}
                          <tr className="font-bold text-white tabular-nums">
                            <td
                              colSpan={2}
                              className="border border-slate-700 bg-slate-900 px-3 py-2 text-left"
                            >
                              Subtotal: {group.label}
                            </td>
                            <td className="border border-slate-700 bg-slate-900 px-3 py-2">
                              {formatMoneyOrDash(group.subtotal.budget)}
                            </td>

                            {/* Subtotal Spending */}
                            {SPEND_CHANNELS.map((ch) => (
                              <td
                                key={`sub-sp-${ch.source}`}
                                className="border border-red-900 bg-red-800 px-2.5 py-2"
                              >
                                {formatMoneyOrDash(
                                  group.subtotal.spending[ch.source] ?? 0
                                )}
                              </td>
                            ))}
                            <td className="border border-red-900 bg-red-900 px-2.5 py-2">
                              {formatMoneyOrDash(group.subtotal.spendingTotal)}
                            </td>

                            {/* Subtotal Front Sales */}
                            {SALES_CHANNELS.map((ch) => (
                              <td
                                key={`sub-fs-${ch.source}`}
                                className="border border-emerald-900 bg-emerald-800 px-2.5 py-2"
                              >
                                {formatMoneyOrDash(
                                  group.subtotal.frontSales[ch.source] ?? 0
                                )}
                              </td>
                            ))}
                            <td className="border border-emerald-900 bg-emerald-900 px-2.5 py-2">
                              {formatMoneyOrDash(group.subtotal.frontSalesTotal)}
                            </td>

                            {/* Subtotal Upsell */}
                            {SALES_CHANNELS.map((ch) => (
                              <td
                                key={`sub-up-${ch.source}`}
                                className="border border-blue-800 bg-blue-700 px-2.5 py-2"
                              >
                                {formatMoneyOrDash(
                                  group.subtotal.upsell[ch.source] ?? 0
                                )}
                              </td>
                            ))}
                            <td className="border border-blue-800 bg-blue-800 px-2.5 py-2">
                              {formatMoneyOrDash(group.subtotal.upsellTotal)}
                            </td>

                            {/* Subtotal Total Sales */}
                            {SALES_CHANNELS.map((ch) => (
                              <td
                                key={`sub-ts-${ch.source}`}
                                className="border border-purple-800 bg-purple-700 px-2.5 py-2"
                              >
                                {formatMoneyOrDash(
                                  group.subtotal.totalSales[ch.source] ?? 0
                                )}
                              </td>
                            ))}
                            <td className="border border-purple-800 bg-purple-800 px-2.5 py-2">
                              {formatMoneyOrDash(group.subtotal.totalSalesTotal)}
                            </td>

                            {/* Subtotal Front ROI */}
                            {SPEND_CHANNELS.map((ch) => (
                              <td
                                key={`sub-fr-${ch.source}`}
                                className="border border-amber-900 bg-amber-800 px-2.5 py-2"
                              >
                                {formatRoiOrDash(
                                  calcRoiPercent(
                                    group.subtotal.frontSales[ch.source] ?? 0,
                                    group.subtotal.spending[ch.source] ?? 0
                                  )
                                )}
                              </td>
                            ))}
                            <td className="border border-amber-900 bg-amber-900 px-2.5 py-2">
                              {formatRoiOrDash(
                                calcRoiPercent(
                                  group.subtotal.frontSalesTotal,
                                  group.subtotal.spendingTotal
                                )
                              )}
                            </td>

                            {/* Subtotal Total ROI */}
                            {SPEND_CHANNELS.map((ch) => (
                              <td
                                key={`sub-tr-${ch.source}`}
                                className="border border-indigo-900 bg-indigo-800 px-2.5 py-2"
                              >
                                {formatRoiOrDash(
                                  calcRoiPercent(
                                    group.subtotal.totalSales[ch.source] ?? 0,
                                    group.subtotal.spending[ch.source] ?? 0
                                  )
                                )}
                              </td>
                            ))}
                            <td className="border border-indigo-900 bg-indigo-900 px-2.5 py-2">
                              {formatRoiOrDash(
                                calcRoiPercent(
                                  group.subtotal.totalSalesTotal,
                                  group.subtotal.spendingTotal
                                )
                              )}
                            </td>
                          </tr>
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

      {/* Add / Edit Spending Dialog */}
      <Dialog
        open={logOpen}
        onOpenChange={(open) => {
          setLogOpen(open)
          if (!open) setEditingRow(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingRow ? "Edit Spending" : "Add Spending"}
            </DialogTitle>
            <DialogDescription>
              {editingRow
                ? "Update budget and channel spending for this date and brand."
                : "Enter daily budget and channel spending for a brand."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSpend} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="spend-date">Date</Label>
                <Input
                  id="spend-date"
                  type="date"
                  value={spendDate}
                  onChange={(e) => setSpendDate(e.target.value)}
                  disabled={Boolean(editingRow)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Brand</Label>
                {brands.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                    <Link href="/brands" className="text-primary underline">
                      Add a brand first
                    </Link>
                  </div>
                ) : (
                  <Select
                    value={activeBrandId}
                    onValueChange={setBrandId}
                    disabled={Boolean(editingRow)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="spend-budget">Budget (USD)</Label>
              <Input
                id="spend-budget"
                type="number"
                min={0}
                step="any"
                placeholder="0.00"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SPEND_CHANNELS.map((ch) => (
                <div key={ch.source} className="space-y-1.5">
                  <Label htmlFor={`spend-${ch.source}`}>{ch.label}</Label>
                  <Input
                    id={`spend-${ch.source}`}
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0.00"
                    value={channelAmounts[ch.source] ?? ""}
                    onChange={(e) =>
                      setChannelAmounts((prev) => ({
                        ...prev,
                        [ch.source]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setLogOpen(false)
                  setEditingRow(null)
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={brands.length === 0}>
                {editingRow ? "Save Changes" : "Add Spending"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete Spend Record?"
        description="Are you sure you want to remove this marketing spend entry? This will adjust your ROAS and attribution numbers."
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
