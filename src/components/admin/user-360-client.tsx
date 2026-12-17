"use client"

import * as React from "react"
import Link from "next/link"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  Clock,
  DollarSign,
  Mail,
  MapPin,
  Pencil,
  Phone,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react"
import {
  getTodayIsoFromNow,
  useClientNow,
} from "@/components/delivery/task-detail"
import { BrandBadge, PageHeader, StatusBadge } from "@/components/shared"
import { UserPermissionsTab } from "@/components/admin/user-permissions-tab"
import { UserFormDrawer } from "@/components/users/user-form-drawer"
import { ProgressBar } from "@/components/tremor"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/currency"
import { useStore } from "@/lib/store"
import type { CurrencyCode, StaffUser, Transaction } from "@/types"

function getEmpId(user: StaffUser): string {
  if (user.empId?.trim()) return user.empId.trim()
  if (user.id.startsWith("usr-")) {
    const suffix = user.id.slice(4)
    return /^\d+$/.test(suffix)
      ? `EMP-${suffix.padStart(3, "0")}`
      : `EMP-${suffix.toUpperCase()}`
  }
  return user.id.toUpperCase()
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function parseShiftHours(startTime?: string, endTime?: string): number {
  if (!startTime || !endTime) return 8
  const [sh, sm] = startTime.split(":").map(Number)
  const [eh, em] = endTime.split(":").map(Number)
  if ([sh, sm, eh, em].some(Number.isNaN)) return 8
  let mins = eh * 60 + em - (sh * 60 + sm)
  if (mins <= 0) mins += 24 * 60
  return Math.round((mins / 60) * 10) / 10
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function getMonthRange(todayIso: string): { start: string; end: string; label: string } {
  const [yearStr, monthStr] = todayIso.split("-")
  const year = Number(yearStr) || 2026
  const month = Number(monthStr) || 12
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const start = `${yearStr}-${monthStr}-01`
  const end = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`
  const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
  return { start, end, label }
}

export function User360Client({ user }: { user: StaffUser }) {
  const {
    brands,
    departments,
    teams,
    invoices,
    transactions,
    attendanceRecords,
    shiftSchedules,
    holidays,
    leaveRequests,
    leaveTypes,
    leaveBalances,
    leads: allLeads,
    projects: allProjects,
  } = useStore()

  const nowMs = useClientNow()
  const todayIso = getTodayIsoFromNow(nowMs)
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined)
  const [leaveYear, setLeaveYear] = React.useState(() => todayIso.slice(0, 4) || "2026")
  const [salesDateRange, setSalesDateRange] = React.useState<DateRange | undefined>(
    undefined
  )
  const [salesCurrency, setSalesCurrency] = React.useState<"ALL" | CurrencyCode>(
    "ALL"
  )
  const [salesMinAmount, setSalesMinAmount] = React.useState("")
  const [salesMaxAmount, setSalesMaxAmount] = React.useState("")
  const [editDrawerOpen, setEditDrawerOpen] = React.useState(false)

  const empId = React.useMemo(() => getEmpId(user), [user])

  const userBrands = React.useMemo(
    () =>
      user.brandIds
        .map((id) => brands.find((b) => b.id === id))
        .filter((b): b is NonNullable<typeof b> => Boolean(b)),
    [brands, user.brandIds]
  )

  const hodDepartments = React.useMemo(
    () => departments.filter((d) => d.headIds.includes(user.id)),
    [departments, user.id]
  )

  const leadTeamIds = React.useMemo(
    () =>
      new Set(
        teams
          .filter(
            (t) =>
              (t.leadIds ?? []).includes(user.id) || t.leadId === user.id
          )
          .map((t) => t.id)
      ),
    [teams, user.id]
  )

  const userTeams = React.useMemo(() => {
    const ids = new Set<string>(user.teamIds ?? [])
    if (user.teamId) ids.add(user.teamId)
    return teams.filter(
      (t) =>
        ids.has(t.id) ||
        t.memberIds.includes(user.id) ||
        leadTeamIds.has(t.id)
    )
  }, [leadTeamIds, teams, user.id, user.teamId, user.teamIds])

  const departmentLabel = React.useMemo(() => {
    const names = Array.from(
      new Set([
        ...hodDepartments.map((d) => d.name),
        ...userTeams.map((t) => t.department),
        ...(user.department ? [user.department] : []),
      ])
    ).filter(Boolean)
    return names.length > 0 ? names.join(", ") : "Unassigned"
  }, [hodDepartments, user.department, userTeams])

  const attendance = React.useMemo(
    () => attendanceRecords.filter((a) => a.userId === user.id),
    [attendanceRecords, user.id]
  )

  const matchedShift = React.useMemo(() => {
    const fromAttendance = attendance[0]?.shiftName
    return (
      shiftSchedules.find((s) => s.name === user.shift) ??
      shiftSchedules.find((s) => s.name === fromAttendance) ??
      shiftSchedules.find((s) => s.timezone === user.timezone) ??
      shiftSchedules[0]
    )
  }, [attendance, shiftSchedules, user.shift, user.timezone])

  const shiftLabel = React.useMemo(() => {
    if (user.shift?.trim()) return user.shift.trim()
    if (matchedShift) {
      return `${matchedShift.name} (${matchedShift.startTime}–${matchedShift.endTime})`
    }
    return attendance[0]?.shiftName || "Standard Shift"
  }, [attendance, matchedShift, user.shift])

  const currentMonth = React.useMemo(() => getMonthRange(todayIso), [todayIso])
  const hasDateFilter = Boolean(dateRange?.from)
  const dateFrom = dateRange?.from ? toIsoDate(dateRange.from) : ""
  const dateTo = dateRange?.to
    ? toIsoDate(dateRange.to)
    : dateRange?.from
      ? toIsoDate(dateRange.from)
      : ""
  const effectiveFrom = dateFrom || currentMonth.start
  const effectiveTo = dateTo || currentMonth.end

  const filteredAttendance = React.useMemo(
    () =>
      attendance
        .filter((rec) => rec.date >= effectiveFrom && rec.date <= effectiveTo)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, effectiveFrom, effectiveTo]
  )

  const attendanceSummary = React.useMemo(() => {
    const rangeStart = dateFrom || currentMonth.start
    const rangeEnd = dateTo || currentMonth.end
    const workDaysSet = new Set(
      matchedShift?.workDays?.length
        ? matchedShift.workDays
        : ["Mon", "Tue", "Wed", "Thu", "Fri"]
    )
    const shiftHoursPerDay = parseShiftHours(
      matchedShift?.startTime,
      matchedShift?.endTime
    )

    const holidaysInRange = holidays.filter(
      (h) => h.date >= rangeStart && h.date <= rangeEnd
    )
    const publicHolidayDates = new Set(
      holidaysInRange.filter((h) => h.type === "Public").map((h) => h.date)
    )
    const specialDayDates = new Set(
      holidaysInRange.filter((h) => h.type !== "Public").map((h) => h.date)
    )

    let scheduledDays = 0
    let weeklyOffs = 0
    if (rangeStart <= rangeEnd) {
      const cursor = new Date(`${rangeStart}T00:00:00Z`)
      const endDt = new Date(`${rangeEnd}T00:00:00Z`)
      let guard = 0
      while (cursor <= endDt && guard < 366) {
        const iso = cursor.toISOString().slice(0, 10)
        const dayName = WEEKDAY_NAMES[cursor.getUTCDay()]
        if (!workDaysSet.has(dayName)) {
          weeklyOffs += 1
        } else if (!publicHolidayDates.has(iso) && !specialDayDates.has(iso)) {
          scheduledDays += 1
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1)
        guard += 1
      }
    }

    const presentDays = filteredAttendance.filter(
      (r) =>
        r.status === "present" || r.status === "late" || r.status === "halfday"
    ).length
    const absentDays = filteredAttendance.filter(
      (r) => r.status === "absent"
    ).length
    const actualHours = filteredAttendance.reduce(
      (sum, r) => sum + (r.workHours || 0),
      0
    )
    const scheduledHours = scheduledDays * shiftHoursPerDay

    const leaveTypePaidMap = new Map(leaveTypes.map((lt) => [lt.id, lt.paid]))
    const approvedLeaves = leaveRequests.filter(
      (lr) =>
        lr.userId === user.id &&
        lr.status === "approved" &&
        lr.endDate >= rangeStart &&
        lr.startDate <= rangeEnd
    )
    let paidLeaves = 0
    let unpaidLeaves = 0
    for (const lr of approvedLeaves) {
      const isPaid = leaveTypePaidMap.get(lr.leaveTypeId) ?? true
      if (isPaid) paidLeaves += lr.days
      else unpaidLeaves += lr.days
    }
    const leaveRecordCount = filteredAttendance.filter(
      (r) => r.status === "leave"
    ).length
    if (approvedLeaves.length === 0 && leaveRecordCount > 0) {
      paidLeaves = leaveRecordCount
    }
    const totalLeaves = paidLeaves + unpaidLeaves
    const absenceRate =
      scheduledDays > 0 ? Math.round((absentDays / scheduledDays) * 100) : 0

    return {
      scheduledDays,
      presentDays,
      actualHours,
      scheduledHours,
      totalLeaves,
      paidLeaves,
      unpaidLeaves,
      weeklyOffs,
      holidaysCount: publicHolidayDates.size,
      specialDaysCount: specialDayDates.size,
      absenceRate,
    }
  }, [
    currentMonth.end,
    currentMonth.start,
    dateFrom,
    dateTo,
    filteredAttendance,
    holidays,
    leaveRequests,
    leaveTypes,
    matchedShift,
    user.id,
  ])

  const recentLeads = React.useMemo(
    () =>
      allLeads
        .filter((l) => l.assignedStaffIds.includes(user.id))
        .slice()
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")),
    [allLeads, user.id]
  )

  const activeProjects = React.useMemo(
    () =>
      allProjects.filter(
        (p) =>
          (p.managerId === user.id || p.memberIds.includes(user.id)) &&
          p.status !== "Complete"
      ),
    [allProjects, user.id]
  )
  const salesInvoices = React.useMemo(
    () => invoices.filter((inv) => inv.salesRepId === user.id),
    [invoices, user.id]
  )

  const salesInvoiceMap = React.useMemo(
    () => new Map(salesInvoices.map((inv) => [inv.id, inv])),
    [salesInvoices]
  )

  const userTransactions = React.useMemo<Transaction[]>(
    () =>
      transactions
        .filter((tx) => salesInvoiceMap.has(tx.invoiceId))
        .slice()
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")),
    [salesInvoiceMap, transactions]
  )

  const hasSalesDateFilter = Boolean(salesDateRange?.from)
  const hasSalesAmountFilter =
    salesCurrency !== "ALL" ||
    salesMinAmount.trim() !== "" ||
    salesMaxAmount.trim() !== ""
  const hasSalesFilters = hasSalesDateFilter || hasSalesAmountFilter

  const salesAmountFilterLabel = React.useMemo(() => {
    if (!hasSalesAmountFilter) return "Amount"
    const rawMin = salesMinAmount.trim()
    const rawMax = salesMaxAmount.trim()
    const prefix = salesCurrency === "ALL" ? "USD Eq." : salesCurrency
    if (rawMin && rawMax) return `${prefix}: ${rawMin} – ${rawMax}`
    if (rawMin) return `${prefix}: ≥ ${rawMin}`
    if (rawMax) return `${prefix}: ≤ ${rawMax}`
    return `Currency: ${salesCurrency}`
  }, [hasSalesAmountFilter, salesCurrency, salesMinAmount, salesMaxAmount])

  const filteredSalesTransactions = React.useMemo(() => {
    const fromIso = salesDateRange?.from ? toIsoDate(salesDateRange.from) : null
    const toIso = salesDateRange?.to
      ? toIsoDate(salesDateRange.to)
      : fromIso
    const rawMin = salesMinAmount.trim()
    const rawMax = salesMaxAmount.trim()
    const parsedMin = rawMin === "" ? null : Number(rawMin)
    const parsedMax = rawMax === "" ? null : Number(rawMax)

    return userTransactions.filter((tx) => {
      const txDate = (tx.createdAt || "").slice(0, 10)
      if (fromIso && txDate < fromIso) return false
      if (toIso && txDate > toIso) return false

      if (salesCurrency !== "ALL" && tx.currency !== salesCurrency) {
        return false
      }
      const value = salesCurrency === "ALL" ? tx.amountUsd : tx.amount
      if (parsedMin !== null && !Number.isNaN(parsedMin) && value < parsedMin) {
        return false
      }
      if (parsedMax !== null && !Number.isNaN(parsedMax) && value > parsedMax) {
        return false
      }
      return true
    })
  }, [
    salesCurrency,
    salesDateRange,
    salesMaxAmount,
    salesMinAmount,
    userTransactions,
  ])

  const salesStats = React.useMemo(() => {
    const successTxs = filteredSalesTransactions.filter(
      (tx) => tx.status === "Success"
    )
    const refundTxs = filteredSalesTransactions.filter(
      (tx) => tx.status === "Refunded" || tx.status === "Refund Requested"
    )
    const chargebackTxs = filteredSalesTransactions.filter(
      (tx) => tx.status === "Chargeback"
    )

    const currentRevenueUsd = successTxs.reduce(
      (sum, tx) => sum + (tx.amountUsd || 0),
      0
    )

    // Previous calendar month revenue for period comparison
    const [yStr, mStr] = todayIso.split("-")
    const y = Number(yStr) || 2026
    const m = Number(mStr) || 12
    const prevDate = new Date(Date.UTC(y, m - 2, 1))
    const prevMonthPrefix = `${prevDate.getUTCFullYear()}-${String(
      prevDate.getUTCMonth() + 1
    ).padStart(2, "0")}`
    const previousPeriodUsd = userTransactions
      .filter(
        (tx) =>
          tx.status === "Success" &&
          (tx.createdAt || "").startsWith(prevMonthPrefix)
      )
      .reduce((sum, tx) => sum + (tx.amountUsd || 0), 0)

    const targetGoalUsd = user.monthlyTargetUsd > 0 ? user.monthlyTargetUsd : 15000
    const targetPct =
      targetGoalUsd > 0
        ? Math.min(999, Math.round((currentRevenueUsd / targetGoalUsd) * 100))
        : 0
    const gapToGoalUsd = Math.max(0, targetGoalUsd - currentRevenueUsd)
    const growthPct =
      previousPeriodUsd > 0
        ? ((currentRevenueUsd - previousPeriodUsd) / previousPeriodUsd) * 100
        : currentRevenueUsd > 0
          ? 100
          : 0
    const settledCount =
      successTxs.length + refundTxs.length + chargebackTxs.length
    const winRate =
      settledCount > 0 ? (successTxs.length / settledCount) * 100 : 100

    return {
      currentRevenueUsd,
      previousPeriodUsd,
      targetGoalUsd,
      targetPct,
      gapToGoalUsd,
      growthPct,
      winRate,
      successCount: successTxs.length,
      refundCount: refundTxs.length,
      chargebackCount: chargebackTxs.length,
      wonCount: 0,
    }
  }, [filteredSalesTransactions, todayIso, user.monthlyTargetUsd, userTransactions])
  const userLeaveRequests = React.useMemo(
    () =>
      leaveRequests
        .filter(
          (lr) =>
            lr.userId === user.id &&
            (lr.startDate.startsWith(leaveYear) ||
              lr.appliedAt.startsWith(leaveYear))
        )
        .slice()
        .sort((a, b) => (b.appliedAt || "").localeCompare(a.appliedAt || "")),
    [leaveRequests, leaveYear, user.id]
  )

  const leaveBalance = React.useMemo(
    () =>
      leaveBalances.find((b) => b.userId === user.id) ?? {
        id: `lb-${user.id}`,
        userId: user.id,
        userName: user.name,
        department: user.department,
        annualTotal: 20,
        annualUsed: 0,
        sickTotal: 10,
        sickUsed: 0,
        casualTotal: 6,
        casualUsed: 0,
        carryForward: 0,
      },
    [leaveBalances, user.id, user.name, user.department]
  )

  const addressText = user.address?.trim() || `${user.city} (${user.timezone})`
  const aboutText =
    user.about?.trim() ||
    `${user.designation || user.role} in ${user.department} (${user.teamName}), based in ${user.city}.`

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.name}
        description={`${user.designation || user.role} • ${user.department} • ${user.teamName}`}
        badge={<StatusBadge status={user.status} />}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => setEditDrawerOpen(true)}
            >
              <Pencil className="size-3.5" />
              Edit User
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/users">
                <ArrowLeft className="size-4" />
                Back to Users
              </Link>
            </Button>
          </div>
        }
      />

      <UserFormDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        editingUser={user}
      />

      {/* Profile Overview Card */}
      <Card>
        <CardContent className="space-y-5 pt-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <Avatar className="size-14 shrink-0">
                <AvatarFallback
                  className={`text-base font-bold text-white ${user.avatarColor}`}
                >
                  {user.avatarInitials}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-foreground">
                    {user.name}
                  </span>
                  {user.pseudoName ? (
                    <Badge variant="secondary" className="text-xs font-normal">
                      aka {user.pseudoName}
                    </Badge>
                  ) : null}
                  <Badge variant="outline" className="font-mono text-xs">
                    {empId}
                  </Badge>
                  {hodDepartments.length > 0 ? (
                    <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 border-amber-500/30 text-xs font-medium">
                      HOD
                      {hodDepartments.length === 1
                        ? ` • ${hodDepartments[0].name}`
                        : ` (${hodDepartments.length})`}
                    </Badge>
                  ) : null}
                  {leadTeamIds.size > 0 ? (
                    <Badge className="bg-indigo-500/15 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300 border-indigo-500/30 text-xs font-medium">
                      Team Lead
                      {leadTeamIds.size > 1 ? ` (${leadTeamIds.size})` : ""}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="size-3.5" />
                    {user.email}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="size-3.5" />
                    {user.phone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarIcon className="size-3.5" />
                    Joined {user.joinedAt}
                  </span>
                  {user.status === "Inactive" && user.resignationDate ? (
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                      <CalendarIcon className="size-3.5" />
                      Resigned {user.resignationDate}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-border pt-3 text-center sm:border-t-0 sm:pt-0">
              <div>
                <div className="text-xs text-muted-foreground">Recent Leads</div>
                <div className="text-lg font-bold tabular-nums">
                  {recentLeads.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Active Projects</div>
                <div className="text-lg font-bold tabular-nums">
                  {activeProjects.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">QA Flags</div>
                <div className="text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {user.redFlagCount}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details Grid */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <BadgeCheck className="size-3.5" />
                <span>Employee ID</span>
              </div>
              <div className="font-mono font-medium text-foreground">{empId}</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="size-3.5" />
                <span>Shift</span>
              </div>
              <div className="font-medium text-foreground">{shiftLabel}</div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Building2 className="size-3.5" />
                <span>Department &amp; Teams</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-foreground">
                    {departmentLabel}
                  </span>
                  {hodDepartments.length > 0 ? (
                    <Badge
                      variant="secondary"
                      className="px-1.5 py-0 text-[10px] font-medium text-amber-700 dark:text-amber-300"
                    >
                      HOD
                    </Badge>
                  ) : null}
                </div>
                {userTeams.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {userTeams.map((team) => {
                      const isLead = leadTeamIds.has(team.id)
                      return (
                        <Badge
                          key={team.id}
                          variant={isLead ? "default" : "outline"}
                          className="gap-1 px-2 py-0 text-[10px] font-normal"
                        >
                          <span>{team.name}</span>
                          {isLead ? (
                            <span className="font-semibold">• Lead</span>
                          ) : null}
                        </Badge>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    {user.teamName || "No teams assigned"}
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5" />
                <span>Address</span>
              </div>
              <div className="font-medium text-foreground">{addressText}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-xs lg:grid-cols-2">
            <div className="space-y-1.5">
              <div className="font-medium text-muted-foreground">Brands</div>
              {userBrands.length === 0 ? (
                <div className="text-muted-foreground">No brands assigned</div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {userBrands.map((b) => (
                    <BrandBadge
                      key={b.id}
                      brandId={b.id}
                      brandName={b.name}
                      brands={brands}
                      primaryColor={b.primaryColor}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="font-medium text-muted-foreground">About</div>
              <p className="leading-relaxed text-foreground">{aboutText}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User Tabs */}
      <Tabs defaultValue="attendance" className="w-full space-y-3 grid">
        <TabsList className="grid w-full lg:grid-cols-6 grid-cols-2 !h-auto p-1 bg-muted/80 rounded-xl">
          <TabsTrigger value="attendance" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Attendance ({filteredAttendance.length})
          </TabsTrigger>
          <TabsTrigger value="leave" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Leave Balance
          </TabsTrigger>
          <TabsTrigger value="sales" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Sales Performance ({userTransactions.length})
          </TabsTrigger>
          <TabsTrigger value="projects" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Active Projects ({activeProjects.length})
          </TabsTrigger>
          <TabsTrigger value="leads" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Recently Leads ({recentLeads.length})
          </TabsTrigger>
          <TabsTrigger value="permissions" className="h-8.5 px-2 text-xs font-medium rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all flex items-center justify-center gap-1.5 truncate">
            Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="attendance" className="space-y-4">
          {/* Date Range Filter (same Popover + Calendar as /invoices) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <CalendarDays className="size-4 text-muted-foreground" />
              <span className="font-medium text-foreground">
                {hasDateFilter
                  ? "Filtered Period"
                  : `Current Month (${currentMonth.label})`}
              </span>
              {!hasDateFilter ? (
                <span className="text-muted-foreground">
                  {currentMonth.start} – {currentMonth.end}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={`h-8 gap-1.5 border-dashed ${
                      dateRange?.from ? "border-solid border-primary/50" : ""
                    }`}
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
                    defaultMonth={
                      dateRange?.from ?? new Date(`${currentMonth.start}T00:00:00`)
                    }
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
              {hasDateFilter ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDateRange(undefined)}
                  className="h-8 gap-1 text-muted-foreground"
                >
                  <X className="size-3.5" />
                  Reset
                </Button>
              ) : null}
            </div>
          </div>

          {/* Row 1: 4 Primary Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-blue-200/80 dark:border-blue-500/30">
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                    <CalendarIcon className="size-4" />
                  </div>
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Schedule
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-foreground">
                    {attendanceSummary.scheduledDays}
                  </span>
                  <span className="text-xs text-muted-foreground">Days</span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {hasDateFilter ? "Selected Date Range" : "Current Billing Cycle"}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                  </div>
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Present
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {attendanceSummary.presentDays}
                  </span>
                  <span className="text-xs text-muted-foreground">Days</span>
                </div>
                <ProgressBar
                  value={
                    attendanceSummary.scheduledDays > 0
                      ? Math.round(
                          (attendanceSummary.presentDays /
                            attendanceSummary.scheduledDays) *
                            100
                        )
                      : 0
                  }
                  color="emerald"
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Clock className="size-4" />
                  </div>
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Efficiency
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-foreground">
                    {attendanceSummary.actualHours.toFixed(1)}h
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    / {attendanceSummary.scheduledHours.toFixed(1)}h
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Actual vs Scheduled Hours
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400">
                    <Briefcase className="size-4" />
                  </div>
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Leave
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold tabular-nums text-foreground">
                      {attendanceSummary.totalLeaves}
                    </span>
                    <span className="text-xs text-muted-foreground">Total</span>
                  </div>
                  <span className="text-[11px] font-medium tabular-nums text-purple-600 dark:text-purple-400">
                    {attendanceSummary.paidLeaves}P &bull;{" "}
                    {attendanceSummary.unpaidLeaves}U
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: 4 Compact Secondary Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="py-3">
              <CardContent className="flex items-center justify-between py-0">
                <span className="text-xs text-muted-foreground">Weekly Offs</span>
                <span className="text-sm font-bold tabular-nums text-foreground">
                  {attendanceSummary.weeklyOffs}
                </span>
              </CardContent>
            </Card>
            <Card className="py-3">
              <CardContent className="flex items-center justify-between py-0">
                <span className="text-xs text-muted-foreground">Holidays</span>
                <span className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {attendanceSummary.holidaysCount}
                </span>
              </CardContent>
            </Card>
            <Card className="py-3">
              <CardContent className="flex items-center justify-between py-0">
                <span className="text-xs text-muted-foreground">Special Days</span>
                <span className="text-sm font-bold tabular-nums text-teal-600 dark:text-teal-400">
                  {attendanceSummary.specialDaysCount}
                </span>
              </CardContent>
            </Card>
            <Card className="py-3">
              <CardContent className="flex items-center justify-between py-0">
                <span className="text-xs text-muted-foreground">Absence Rate</span>
                <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {attendanceSummary.absenceRate}%
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Attendance Record Table */}
          <Card>
            <CardHeader>
              <CardTitle>Attendance Records</CardTitle>
              <CardDescription>
                Daily shift check-in/out logs and worked hours
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredAttendance.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No attendance records found for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Check In / Out</TableHead>
                        <TableHead>Shift</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Metrics (Hrs)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAttendance.map((rec) => (
                        <TableRow key={rec.id}>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {rec.date}
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            <span>{rec.checkIn ?? "—"}</span>
                            <span className="mx-1.5 text-muted-foreground">/</span>
                            <span>{rec.checkOut ?? "—"}</span>
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {rec.shiftName}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={rec.status} />
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums whitespace-nowrap">
                            <span className="font-medium text-foreground">
                              {rec.workHours.toFixed(1)}h
                            </span>
                            {rec.lateMinutes > 0 ? (
                              <span className="ml-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                                ({rec.lateMinutes}m late)
                              </span>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leads">
          <Card>
            <CardHeader>
              <CardTitle>Recently Leads</CardTitle>
              <CardDescription>
                Most recently assigned leads for {user.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentLeads.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No sales leads currently assigned to {user.name}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Brand</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentLeads.map((l) => (
                        <TableRow key={l.id}>
                          <TableCell className="font-mono text-xs">
                            {l.code}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{l.name}</div>
                            {l.company ? (
                              <div className="text-xs text-muted-foreground">
                                {l.company}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs">{l.brandName}</TableCell>
                          <TableCell className="tabular-nums text-xs font-medium">
                            {formatCurrency(l.estimatedValue || 0, l.currency)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={l.status || "New"} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects">
          <Card>
            <CardHeader>
              <CardTitle>Active Projects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeProjects.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No active project assignments.
                </p>
              ) : (
                activeProjects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex flex-col gap-2 rounded-lg border border-border p-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {p.code}
                        </span>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-1 font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.brandName} • Deadline {p.deadline}
                      </div>
                    </div>
                    <div className="w-36">
                      <ProgressBar value={p.progress} label={`${p.progress}%`} />
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales" className="space-y-4">
          {/* Date Range & Amount Range Filters (matching /transactions) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={`h-8 gap-1.5 border-dashed ${
                      salesDateRange?.from ? "border-solid border-primary/50" : ""
                    }`}
                  >
                    <CalendarIcon className="size-3.5" />
                    <span>
                      {salesDateRange?.from
                        ? salesDateRange.to
                          ? `${format(salesDateRange.from, "MMM d")} – ${format(
                              salesDateRange.to,
                              "MMM d"
                            )}`
                          : format(salesDateRange.from, "MMM d, yyyy")
                        : "Date range"}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-3">
                  <Calendar
                    mode="range"
                    selected={salesDateRange}
                    onSelect={setSalesDateRange}
                    defaultMonth={
                      salesDateRange?.from ?? new Date(2026, 10, 1)
                    }
                  />
                  {salesDateRange?.from ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setSalesDateRange(undefined)}
                      className="mt-2 w-full"
                    >
                      Clear dates
                    </Button>
                  ) : null}
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={`h-8 gap-1.5 border-dashed ${
                      hasSalesAmountFilter ? "border-solid border-primary/50" : ""
                    }`}
                  >
                    <DollarSign className="size-3.5" />
                    <span>{salesAmountFilterLabel}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 space-y-3 p-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Currency</Label>
                    <Select
                      value={salesCurrency}
                      onValueChange={(v) =>
                        setSalesCurrency(v as "ALL" | CurrencyCode)
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="All currencies" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          All currencies (USD eq.)
                        </SelectItem>
                        {(["USD", "GBP", "CAD", "AED"] as CurrencyCode[]).map(
                          (c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="sales-amount-min"
                        className="text-xs font-medium"
                      >
                        Min
                      </Label>
                      <Input
                        id="sales-amount-min"
                        type="number"
                        min={0}
                        step="any"
                        placeholder="0"
                        value={salesMinAmount}
                        onChange={(e) => setSalesMinAmount(e.target.value)}
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor="sales-amount-max"
                        className="text-xs font-medium"
                      >
                        Max
                      </Label>
                      <Input
                        id="sales-amount-max"
                        type="number"
                        min={0}
                        step="any"
                        placeholder="No limit"
                        value={salesMaxAmount}
                        onChange={(e) => setSalesMaxAmount(e.target.value)}
                        className="h-8 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {salesCurrency === "ALL"
                      ? "Min and Max filter by USD equivalent across all currencies."
                      : `Showing ${salesCurrency} transactions within this amount range.`}
                  </p>
                  {hasSalesAmountFilter ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setSalesCurrency("ALL")
                        setSalesMinAmount("")
                        setSalesMaxAmount("")
                      }}
                      className="w-full"
                    >
                      Clear amount filter
                    </Button>
                  ) : null}
                </PopoverContent>
              </Popover>

              {hasSalesFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSalesDateRange(undefined)
                    setSalesCurrency("ALL")
                    setSalesMinAmount("")
                    setSalesMaxAmount("")
                  }}
                  className="h-8 gap-1 text-muted-foreground"
                >
                  <X className="size-3.5" />
                  Reset
                </Button>
              ) : null}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {filteredSalesTransactions.length} transactions
            </span>
          </div>

          {/* Stats Performance Card */}
          <Card className="overflow-hidden border-border/80 bg-gradient-to-br from-card via-card to-muted/20 shadow-sm">
            <CardContent className="p-0">
              <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center">
                {/* Circular Progress Gauge + Status Pill */}
                <div className="flex shrink-0 flex-col items-center justify-center gap-3 rounded-2xl border border-border/60 bg-muted/25 px-6 py-5">
                  {(() => {
                    const radius = 48
                    const circumference = 2 * Math.PI * radius
                    const clampedPct = Math.min(100, Math.max(0, salesStats.targetPct))
                    const strokeDashoffset =
                      circumference - (clampedPct / 100) * circumference
                    const ringColor =
                      salesStats.targetPct >= 100
                        ? "stroke-emerald-500"
                        : salesStats.targetPct >= 70
                          ? "stroke-blue-500"
                          : "stroke-rose-500"

                    return (
                      <div className="relative flex size-32 items-center justify-center">
                        <svg className="size-32 -rotate-90" viewBox="0 0 120 120">
                          <circle
                            cx="60"
                            cy="60"
                            r={radius}
                            fill="none"
                            strokeWidth="9"
                            className="stroke-muted"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r={radius}
                            fill="none"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className={`transition-all duration-500 ${ringColor}`}
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                          <span className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                            {salesStats.targetPct}%
                          </span>
                          <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                            of Goal
                          </span>
                        </div>
                      </div>
                    )
                  })()}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase ${
                      salesStats.targetPct >= 100
                        ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30"
                        : salesStats.targetPct >= 70
                          ? "bg-blue-100 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/30"
                          : "bg-rose-100 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/30"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        salesStats.targetPct >= 100
                          ? "bg-emerald-500"
                          : salesStats.targetPct >= 70
                            ? "bg-blue-500"
                            : "bg-rose-500"
                      }`}
                    />
                    {salesStats.targetPct >= 100
                      ? "Target Achieved"
                      : salesStats.targetPct >= 70
                        ? "On Track"
                        : "Needs Attention"}
                  </span>
                </div>

                {/* Main Stats Content */}
                <div className="flex-1 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Stats Performance
                      </div>
                      <div className="text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
                        {formatCurrency(salesStats.currentRevenueUsd, "USD")}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/30">
                          {hasSalesDateFilter ? "Filtered Period" : "This Month"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold tabular-nums ${
                            salesStats.growthPct >= 0
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                          }`}
                        >
                          {salesStats.growthPct >= 0 ? (
                            <TrendingUp className="size-3.5" />
                          ) : (
                            <TrendingDown className="size-3.5" />
                          )}
                          {Math.abs(salesStats.growthPct).toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border/70 bg-muted/30 px-4 py-2.5 text-right">
                      <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Target Goal
                      </div>
                      <div className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                        {formatCurrency(salesStats.targetGoalUsd, "USD")}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Monthly quota
                      </div>
                    </div>
                  </div>

                  {/* 3 Sub-Stat Cards */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border/70 bg-background/80 px-4 py-3 shadow-2xs">
                      <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Previous Period
                      </div>
                      <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                        {formatCurrency(salesStats.previousPeriodUsd, "USD")}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-background/80 px-4 py-3 shadow-2xs">
                      <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Gap to Goal
                      </div>
                      <div
                        className={`mt-1 text-base font-bold tabular-nums ${
                          salesStats.gapToGoalUsd > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {formatCurrency(salesStats.gapToGoalUsd, "USD")}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-background/80 px-4 py-3 shadow-2xs">
                      <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Win Rate
                      </div>
                      <div className="mt-1 text-base font-bold tabular-nums text-blue-600 dark:text-blue-400">
                        {salesStats.winRate.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Outcome Counts */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 bg-muted/30 px-6 py-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                <div className="flex flex-wrap items-center gap-5">
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span>Success</span>
                    <span className="font-bold text-foreground tabular-nums">
                      ({salesStats.successCount})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2 rounded-full bg-amber-500" />
                    <span>Refund</span>
                    <span className="font-bold text-foreground tabular-nums">
                      ({salesStats.refundCount})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2 rounded-full bg-rose-500" />
                    <span>Chargeback</span>
                    <span className="font-bold text-foreground tabular-nums">
                      ({salesStats.chargebackCount})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2 rounded-full bg-blue-500" />
                    <span>Won</span>
                    <span className="font-bold text-foreground tabular-nums">
                      ({salesStats.wonCount})
                    </span>
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transaction History Table */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>
                Transactions attributed to {user.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredSalesTransactions.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No transactions found for {user.name}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice ID</TableHead>
                        <TableHead>Sale Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Stats</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSalesTransactions.map((tx) => {
                        const inv = salesInvoiceMap.get(tx.invoiceId)
                        const saleType = tx.saleType || inv?.saleType || "Sale"
                        const pctOfGoal =
                          salesStats.targetGoalUsd > 0
                            ? Math.round(
                                (tx.amountUsd / salesStats.targetGoalUsd) * 100
                              )
                            : 0
                        return (
                          <TableRow key={tx.id}>
                            <TableCell className="font-mono text-xs font-medium">
                              {tx.invoiceNumber}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-normal">
                                {saleType}
                              </Badge>
                            </TableCell>
                            <TableCell className="tabular-nums text-xs">
                              <span className="font-semibold text-foreground">
                                {formatCurrency(tx.amount, tx.currency)}
                              </span>
                              {tx.currency !== "USD" ? (
                                <span className="ml-1.5 text-[11px] text-muted-foreground">
                                  (≈ {formatCurrency(tx.amountUsd, "USD")})
                                </span>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={tx.status} />
                            </TableCell>
                            <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                              {(tx.createdAt || "").slice(0, 10)}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <span
                                className={
                                  tx.status === "Success"
                                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                                    : tx.status === "Chargeback" ||
                                        tx.status === "Refunded"
                                      ? "font-medium text-rose-600 dark:text-rose-400"
                                      : "text-muted-foreground"
                                }
                              >
                                {tx.gateway} &bull; {pctOfGoal}% of goal
                              </span>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leave" className="space-y-6">
          {/* Leave Allowance Header + Year Filter */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-base font-semibold text-foreground">
              Leave Allowance
            </h3>
            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                Leave Year
              </div>
              <Select value={leaveYear} onValueChange={setLeaveYear}>
                <SelectTrigger className="h-9 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2026">2026</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2024">2024</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 3 Leave Allowance Cards */}
          {(() => {
            const casualRemaining = Math.max(
              0,
              leaveBalance.casualTotal - leaveBalance.casualUsed
            )
            const casualPct =
              leaveBalance.casualTotal > 0
                ? Math.round(
                    (leaveBalance.casualUsed / leaveBalance.casualTotal) * 100
                  )
                : 0
            const sickRemaining = Math.max(
              0,
              leaveBalance.sickTotal - leaveBalance.sickUsed
            )
            const sickPct =
              leaveBalance.sickTotal > 0
                ? Math.round(
                    (leaveBalance.sickUsed / leaveBalance.sickTotal) * 100
                  )
                : 0
            const annualRemaining = Math.max(
              0,
              leaveBalance.annualTotal - leaveBalance.annualUsed
            )
            const annualPct =
              leaveBalance.annualTotal > 0
                ? Math.round(
                    (leaveBalance.annualUsed / leaveBalance.annualTotal) * 100
                  )
                : 0

            const totalAllotted =
              leaveBalance.casualTotal +
              leaveBalance.sickTotal +
              leaveBalance.annualTotal
            const totalUsed =
              leaveBalance.casualUsed +
              leaveBalance.sickUsed +
              leaveBalance.annualUsed
            const totalRemaining = Math.max(0, totalAllotted - totalUsed)
            const overallPct =
              totalAllotted > 0
                ? Math.round((totalUsed / totalAllotted) * 100)
                : 0

            const allowanceCards = [
              {
                num: 1,
                label: "Casual",
                remaining: casualRemaining,
                used: leaveBalance.casualUsed,
                total: leaveBalance.casualTotal,
                pct: casualPct,
                color: "blue" as const,
                iconBg:
                  "bg-blue-50 text-blue-600 ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/30",
                hoverBorder:
                  "hover:border-blue-300/80 dark:hover:border-blue-500/40",
              },
              {
                num: 2,
                label: "Sick",
                remaining: sickRemaining,
                used: leaveBalance.sickUsed,
                total: leaveBalance.sickTotal,
                pct: sickPct,
                color: "emerald" as const,
                iconBg:
                  "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30",
                hoverBorder:
                  "hover:border-emerald-300/80 dark:hover:border-emerald-500/40",
              },
              {
                num: 3,
                label: "Annual",
                remaining: annualRemaining,
                used: leaveBalance.annualUsed,
                total: leaveBalance.annualTotal,
                pct: annualPct,
                color: "indigo" as const,
                iconBg:
                  "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/30",
                hoverBorder:
                  "hover:border-indigo-300/80 dark:hover:border-indigo-500/40",
              },
            ]

            return (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {allowanceCards.map((item) => (
                    <Card
                      key={item.label}
                      className={`transition-all hover:shadow-sm ${item.hoverBorder}`}
                    >
                      <CardContent className="space-y-4 pt-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex size-9 items-center justify-center rounded-lg ${item.iconBg}`}
                            >
                              <CalendarIcon className="size-4" />
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                              {item.label}
                            </span>
                          </div>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                            {item.num}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                              {item.remaining}
                            </span>
                            <span className="text-xs font-medium text-muted-foreground">
                              / {item.total} days
                            </span>
                          </div>
                          <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                            {item.used} used
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <ProgressBar value={item.pct} color={item.color} />
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{item.pct}% used</span>
                            <span>{item.remaining} remaining</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Overall Usage Summary */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-foreground">
                      Overall Usage Summary
                    </h3>
                    {leaveBalance.carryForward > 0 ? (
                      <Badge variant="secondary" className="text-[11px]">
                        +{leaveBalance.carryForward} carried forward
                      </Badge>
                    ) : null}
                  </div>
                  <Card className="bg-gradient-to-r from-card to-muted/20">
                    <CardContent className="flex flex-col gap-5 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 border-b border-border pb-4 text-xs sm:min-w-[240px] sm:border-r sm:border-b-0 sm:pr-6 sm:pb-0">
                        <span className="text-muted-foreground">Total Used</span>
                        <span className="text-right font-semibold tabular-nums text-foreground">
                          {totalUsed} Days
                        </span>
                        <span className="text-muted-foreground">
                          Total Remaining
                        </span>
                        <span className="text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {totalRemaining} Days
                        </span>
                      </div>

                      <div className="flex flex-1 items-center gap-5">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">
                              Total annual leave utilization
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              {totalUsed} of {totalAllotted} days
                            </span>
                          </div>
                          <ProgressBar value={overallPct} color="indigo" />
                        </div>
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-bold tabular-nums text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/30">
                          {overallPct}%
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )
          })()}

          {/* Request History */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle>Request History</CardTitle>
                <CardDescription>
                  Leave applications submitted in {leaveYear}
                </CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {userLeaveRequests.length}{" "}
                {userLeaveRequests.length === 1 ? "request" : "requests"}
              </Badge>
            </CardHeader>
            <CardContent>
              {userLeaveRequests.length === 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Start Date</TableHead>
                        <TableHead>End Date</TableHead>
                        <TableHead>Leave Type</TableHead>
                        <TableHead>Total Days</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Decided By</TableHead>
                        <TableHead>Decided At</TableHead>
                        <TableHead>Applied On &darr;</TableHead>
                      </TableRow>
                    </TableHeader>
                  </Table>
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <CalendarDays className="size-5" />
                    </div>
                    <div className="text-sm font-semibold text-foreground">
                      No requests found
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Your leave request history will appear here once you start
                      applying.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Start Date</TableHead>
                        <TableHead>End Date</TableHead>
                        <TableHead>Leave Type</TableHead>
                        <TableHead>Total Days</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Decided By</TableHead>
                        <TableHead>Decided At</TableHead>
                        <TableHead>Applied On &darr;</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {userLeaveRequests.map((lr) => (
                        <TableRow key={lr.id}>
                          <TableCell className="font-mono text-xs uppercase">
                            {lr.id}
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {lr.startDate}
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {lr.endDate}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {lr.leaveTypeName}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {lr.days}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={lr.status} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {lr.reviewedBy ?? "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {lr.reviewedBy ? lr.appliedAt : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {lr.appliedAt}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions">
          <UserPermissionsTab user={user} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
