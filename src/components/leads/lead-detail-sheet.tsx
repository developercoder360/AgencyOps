"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  Building2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  KeyRound,
  Layers,
  Mail,
  MapPin,
  Phone,
  Trash2,
  UserCheck,
} from "lucide-react"
import { BrandBadge, GatewayBadge, StatusBadge } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency, toUsd } from "@/lib/currency"
import { useStore } from "@/lib/store"
import type { CurrencyCode, Lead } from "@/types"

export interface LeadDetailSheetProps {
  lead: Lead | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit?: (lead: Lead) => void
  onDelete?: (lead: Lead) => void
}

export function LeadDetailSheet({
  lead,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: LeadDetailSheetProps) {
  const { brands, cities, users, invoices, projects } = useStore()
  const [revealedPasswordLeadId, setRevealedPasswordLeadId] = React.useState<
    string | null
  >(null)
  const showDrawerPassword = Boolean(
    open && lead && revealedPasswordLeadId === lead.id
  )

  const leadInvoices = React.useMemo(() => {
    if (!lead) return []
    const emailLower = lead.email.toLowerCase().trim()
    const nameLower = lead.name.toLowerCase().trim()
    return invoices.filter((inv) => {
      if (inv.leadId && inv.leadId === lead.id) return true
      if (inv.clientEmail && inv.clientEmail.toLowerCase().trim() === emailLower)
        return true
      if (inv.clientName && inv.clientName.toLowerCase().trim() === nameLower)
        return true
      return false
    })
  }, [invoices, lead])

  const leadRevenueStats = React.useMemo(() => {
    const currencies: CurrencyCode[] = ["USD", "GBP", "CAD", "AED"]
    const byCurrency: Record<
      CurrencyCode,
      { amount: number; amountUsd: number; count: number }
    > = {
      USD: { amount: 0, amountUsd: 0, count: 0 },
      GBP: { amount: 0, amountUsd: 0, count: 0 },
      CAD: { amount: 0, amountUsd: 0, count: 0 },
      AED: { amount: 0, amountUsd: 0, count: 0 },
    }
    let totalUsd = 0
    let settledCount = 0

    for (const inv of leadInvoices) {
      if (inv.status !== "Success" && inv.status !== "Processing") continue
      const usdVal = toUsd(inv.total, inv.currency)
      totalUsd += usdVal
      settledCount += 1
      if (byCurrency[inv.currency]) {
        byCurrency[inv.currency].amount += inv.total
        byCurrency[inv.currency].amountUsd += usdVal
        byCurrency[inv.currency].count += 1
      }
    }

    return {
      currencies,
      byCurrency,
      totalUsd: Math.round(totalUsd * 100) / 100,
      settledCount,
    }
  }, [leadInvoices])

  const leadProjects = React.useMemo(() => {
    if (!lead) return []
    const nameLower = lead.name.toLowerCase().trim()
    return projects.filter((p) => {
      if (p.leadId && p.leadId === lead.id) return true
      if (p.clientName && p.clientName.toLowerCase().trim() === nameLower)
        return true
      return false
    })
  }, [projects, lead])

  const leadCityObj = React.useMemo(() => {
    if (!lead) return null
    return (
      cities.find((c) => c.name.toLowerCase() === lead.city?.toLowerCase()) ??
      null
    )
  }, [cities, lead])

  const leadState = lead?.state || leadCityObj?.state || ""
  const leadCountry = lead?.country || leadCityObj?.country || "United States"

  const leadBrand = React.useMemo(() => {
    if (!lead) return null
    return (
      brands.find((b) => b.id === lead.brandId || b.name === lead.brandName) ??
      null
    )
  }, [brands, lead])

  const leadBrandColor = leadBrand?.primaryColor || "#2563EB"

  return (
    <Sheet open={open && Boolean(lead)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-[100vw] flex-col gap-0 overflow-hidden p-0 sm:w-full sm:max-w-2xl lg:max-w-3xl"
      >
        {lead ? (
          <>
            <SheetHeader className="shrink-0 border-b border-border bg-background/95 px-6 py-5 pr-14">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono">
                  {lead.code}
                </Badge>
                <BrandBadge
                  brandId={lead.brandId}
                  brandName={lead.brandName}
                  brands={brands}
                />
                {lead.status ? <StatusBadge status={lead.status} /> : null}
              </div>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <SheetTitle className="text-xl font-semibold tracking-tight">
                    {lead.name}
                  </SheetTitle>
                  <SheetDescription className="mt-0.5">
                    Acquired via {lead.source}
                  </SheetDescription>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {leadRevenueStats.totalUsd > 0
                      ? "Settled Revenue"
                      : "Est. Value"}
                  </div>
                  <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {leadRevenueStats.totalUsd > 0
                      ? formatCurrency(leadRevenueStats.totalUsd, "USD")
                      : formatCurrency(
                          lead.estimatedValue ?? 0,
                          lead.currency || "USD"
                        )}
                  </div>
                </div>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Contact & Brand info */}
              <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-muted/20 p-3.5 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 text-foreground">
                  <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                  <a
                    href={`mailto:${lead.email}`}
                    className="truncate hover:text-primary hover:underline"
                  >
                    {lead.email}
                  </a>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                  <a
                    href={`tel:${lead.phone}`}
                    className="hover:text-primary hover:underline"
                  >
                    {lead.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                  <span
                    className="font-medium"
                    style={{ color: leadBrandColor }}
                  >
                    {lead.brandName}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-foreground">
                  <span className="text-muted-foreground">Source:</span>
                  <span className="font-medium">{lead.source}</span>
                </div>
              </div>

              {/* Client Password Display */}
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <KeyRound className="size-3.5 shrink-0 text-primary" />
                  <span className="shrink-0 font-medium text-muted-foreground">
                    Client Password:
                  </span>
                  {lead.clientPassword ? (
                    <span className="truncate font-mono font-medium text-foreground select-all">
                      {showDrawerPassword
                        ? lead.clientPassword
                        : "••••••••••••"}
                    </span>
                  ) : (
                    <span className="italic text-muted-foreground">Not set</span>
                  )}
                </div>
                {lead.clientPassword && (
                  <div className="ml-2 flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-foreground"
                      onClick={() =>
                        setRevealedPasswordLeadId((prev) =>
                          prev === lead.id ? null : lead.id
                        )
                      }
                      title={
                        showDrawerPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showDrawerPassword ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        navigator.clipboard.writeText(lead.clientPassword || "")
                        toast.success("Password copied to clipboard")
                      }}
                      title="Copy password"
                    >
                      <Copy className="size-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Location Details */}
              <div className="space-y-2.5 rounded-xl border border-border bg-muted/25 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="size-3.5 text-primary" />
                  Location
                </div>
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <span className="block text-[11px] text-muted-foreground">
                      Street Address
                    </span>
                    <span className="font-medium text-foreground">
                      {lead.address || "No street address provided"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">
                      City
                    </span>
                    <span className="font-medium text-foreground">
                      {lead.city || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">
                      State / Region
                    </span>
                    <span className="font-medium text-foreground">
                      {leadState || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">
                      Zip / Postal Code
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      {lead.zipCode || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted-foreground">
                      Country
                    </span>
                    <span className="font-medium text-foreground">
                      {leadCountry || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Requested Services Badges */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Layers className="size-3.5 text-primary" />
                    Services ({lead.services?.length || 0})
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lead.services && lead.services.length > 0 ? (
                    lead.services.map((svc) => (
                      <Badge
                        key={svc}
                        variant="secondary"
                        className="border border-border/60 text-xs font-normal"
                      >
                        {svc}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs italic text-muted-foreground">
                      No services selected
                    </span>
                  )}
                </div>
              </div>

              {/* Assigned Users */}
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <UserCheck className="size-3.5" />
                  Assigned Users ({lead.assignedStaffIds?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {users
                    .filter((u) => lead.assignedStaffIds?.includes(u.id))
                    .map((staff) => (
                      <div
                        key={staff.id}
                        className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 text-xs"
                      >
                        <span
                          className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${staff.avatarColor}`}
                        >
                          {staff.avatarInitials}
                        </span>
                        <div>
                          <div className="font-medium text-foreground">
                            {staff.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {staff.role} • {staff.department}
                          </div>
                        </div>
                      </div>
                    ))}
                  {(!lead.assignedStaffIds ||
                    lead.assignedStaffIds.length === 0) && (
                    <span className="text-xs italic text-muted-foreground">
                      No assigned users
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              {lead.description || lead.notes ? (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Description
                  </h3>
                  <p className="whitespace-pre-line rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
                    {lead.description || lead.notes}
                  </p>
                </div>
              ) : null}

              {/* Tabs of Invoices and Projects */}
              <div className="space-y-2.5 pt-2">
                <Tabs defaultValue="invoices" className="w-full space-y-3">
                  <TabsList className="grid w-full grid-cols-2 items-center rounded-xl bg-muted/80 p-1 group-data-horizontal/tabs:h-10">
                    <TabsTrigger
                      value="invoices"
                      className="h-full w-full justify-center"
                    >
                      <FileText className="size-3.5" />
                      <span>Invoices</span>
                      <Badge
                        variant="secondary"
                        className="h-4 px-1.5 py-0 text-[10px] leading-none"
                      >
                        {leadInvoices.length}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger
                      value="projects"
                      className="h-full w-full justify-center"
                    >
                      <FolderKanban className="size-3.5" />
                      <span>Projects</span>
                      <Badge
                        variant="secondary"
                        className="h-4 px-1.5 py-0 text-[10px] leading-none"
                      >
                        {leadProjects.length}
                      </Badge>
                    </TabsTrigger>
                  </TabsList>

                  {/* Invoices Tab Content */}
                  <TabsContent
                    value="invoices"
                    className="space-y-3 pt-1 focus-visible:outline-none"
                  >
                    {leadInvoices.length > 0 ? (
                      <>
                        <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Revenue by Currency
                            </span>
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="text-[11px] text-muted-foreground">
                                Total (USD Eq.):
                              </span>
                              <span className="font-semibold tabular-nums text-foreground">
                                {formatCurrency(
                                  leadRevenueStats.totalUsd,
                                  "USD"
                                )}
                              </span>
                              <Badge
                                variant="outline"
                                className="h-4 px-1.5 text-[10px] font-normal"
                              >
                                {leadRevenueStats.settledCount}/
                                {leadInvoices.length} settled
                              </Badge>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {leadRevenueStats.currencies.map((code) => {
                              const stat = leadRevenueStats.byCurrency[code]
                              return (
                                <div
                                  key={code}
                                  className="rounded-lg border border-border/70 bg-background px-2.5 py-2"
                                >
                                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                    <span className="font-mono font-semibold text-foreground">
                                      {code}
                                    </span>
                                    <span>{stat.count} inv</span>
                                  </div>
                                  <div className="mt-0.5 truncate text-xs font-semibold tabular-nums text-foreground">
                                    {formatCurrency(stat.amount, code)}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {leadInvoices.map((inv) => {
                            const saleType = inv.saleType || "Sale"
                            return (
                              <div
                                key={inv.id}
                                className="flex items-center justify-between rounded-xl border border-border p-3 text-xs transition-colors hover:bg-muted/30"
                              >
                                <div className="min-w-0 space-y-1 pr-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Link
                                      href={`/invoice/${inv.id}`}
                                      className="truncate font-mono font-semibold text-primary hover:underline"
                                    >
                                      {inv.invoiceNumber}
                                    </Link>
                                    <StatusBadge status={inv.status} />
                                    <Badge
                                      variant={
                                        saleType === "Upsell"
                                          ? "default"
                                          : "secondary"
                                      }
                                      className="h-5 px-1.5 text-[10px] font-normal"
                                    >
                                      {saleType}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                    <span>Due {inv.dueDate}</span>
                                    <span>•</span>
                                    <GatewayBadge gateway={inv.gateway} />
                                  </div>
                                </div>
                                <div className="shrink-0 text-right">
                                  <div className="text-sm font-semibold tabular-nums text-foreground">
                                    {formatCurrency(inv.total, inv.currency)}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {inv.currency}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                        <FileText className="mx-auto mb-2 size-8 text-muted-foreground/40" />
                        <p className="font-medium text-foreground">
                          No invoices linked yet
                        </p>
                        <p className="mt-1 text-[11px]">
                          Invoices billed to this client or lead ID will appear
                          here.
                        </p>
                      </div>
                    )}
                  </TabsContent>

                  {/* Projects Tab Content */}
                  <TabsContent
                    value="projects"
                    className="space-y-2 pt-1 focus-visible:outline-none"
                  >
                    {leadProjects.length > 0 ? (
                      <div className="space-y-2">
                        {leadProjects.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded-xl border border-border p-3 text-xs transition-colors hover:bg-muted/30"
                          >
                            <div className="min-w-0 space-y-1 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {p.code}
                                </span>
                                <span className="truncate font-medium text-foreground">
                                  {p.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <StatusBadge status={p.status} />
                                <span>•</span>
                                <span>Target: {p.deadline}</span>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-semibold tabular-nums text-foreground">
                                {formatCurrency(p.budget, p.currency)}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {p.progress}% done
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                        <FolderKanban className="mx-auto mb-2 size-8 text-muted-foreground/40" />
                        <p className="font-medium text-foreground">
                          No projects linked yet
                        </p>
                        <p className="mt-1 text-[11px]">
                          Projects assigned to this lead will appear here.
                        </p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>

            {onEdit || onDelete ? (
              <SheetFooter className="shrink-0 flex-row items-center justify-between border-t border-border bg-background px-6 py-4 sm:justify-between">
                {onDelete ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => onDelete(lead)}
                  >
                    <Trash2 className="mr-1.5 size-4" />
                    Delete Lead
                  </Button>
                ) : (
                  <div />
                )}
                {onEdit ? (
                  <Button type="button" onClick={() => onEdit(lead)}>
                    <Edit3 className="mr-1.5 size-4" />
                    Edit Lead
                  </Button>
                ) : null}
              </SheetFooter>
            ) : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
