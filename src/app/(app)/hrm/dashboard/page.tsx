"use client"

import * as React from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  AlertTriangle,
  Award,
  Calendar,
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  RotateCcw,
  Timer,
  UserX,
  X,
  XCircle,
} from "lucide-react"
import { PageHeader, StatusBadge } from "@/components/shared"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "cn"
import { useStore } from "@/lib/store"
import type { LeaveRequest } from "@/types"

const rejectSchema = z.object({
  remarks: z.string().min(4, "Provide rejection remarks for the employee"),
})

export default function HrmDashboardPage() {
  const {
    attendanceRecords,
    leaveRequests,
    holidays,
    users,
    reviewLeaveRequest,
  } = useStore()

  const [dismissedAlerts, setDismissedAlerts] = React.useState<
    Record<string, boolean>
  >({})
  const [dateFrom, setDateFrom] = React.useState("")
  const [dateTo, setDateTo] = React.useState("")
  const [filterOpen, setFilterOpen] = React.useState(false)
  const [rejectTarget, setRejectTarget] = React.useState<LeaveRequest | null>(
    null
  )

  const form = useForm<z.infer<typeof rejectSchema>>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { remarks: "" },
  })

  const filteredAttendance = React.useMemo(() => {
    return attendanceRecords.filter((r) => {
      if (dateFrom && r.date < dateFrom) return false
      if (dateTo && r.date > dateTo) return false
      return true
    })
  }, [attendanceRecords, dateFrom, dateTo])

  const presentCount = filteredAttendance.filter(
    (r) => r.status === "present" || r.status === "halfday"
  ).length
  const lateCount = filteredAttendance.filter((r) => r.status === "late").length
  const absentCount = filteredAttendance.filter(
    (r) => r.status === "absent"
  ).length
  const leaveCount = filteredAttendance.filter(
    (r) => r.status === "leave"
  ).length
  const totalAttendance =
    presentCount + lateCount + absentCount + leaveCount

  const pct = (n: number) =>
    totalAttendance > 0 ? ((n / totalAttendance) * 100).toFixed(1) : "0.0"

  const pendingLeaves = React.useMemo(
    () => leaveRequests.filter((r) => r.status === "pending"),
    [leaveRequests]
  )

  const incompleteAttendanceCount = React.useMemo(
    () =>
      filteredAttendance.filter(
        (r) =>
          (r.status === "present" || r.status === "late") &&
          (!r.checkIn || !r.checkOut)
      ).length,
    [filteredAttendance]
  )

  // Leaderboards
  const leaderboards = React.useMemo(() => {
    const map = new Map<
      string,
      {
        userId: string
        name: string
        punctual: number
        absences: number
        leaves: number
        overtimeMins: number
      }
    >()
    for (const u of users) {
      map.set(u.id, {
        userId: u.id,
        name: u.name,
        punctual: 0,
        absences: 0,
        leaves: 0,
        overtimeMins: 0,
      })
    }
    for (const r of filteredAttendance) {
      const entry = map.get(r.userId) ?? {
        userId: r.userId,
        name: r.userName,
        punctual: 0,
        absences: 0,
        leaves: 0,
        overtimeMins: 0,
      }
      if (r.status === "present") entry.punctual += 1
      if (r.status === "absent") entry.absences += 1
      if (r.status === "leave") entry.leaves += 1
      entry.overtimeMins += Math.max(0, Math.round((r.workHours - 8) * 60))
      map.set(r.userId, entry)
    }
    const list = Array.from(map.values())
    return {
      mostPunctual: [...list]
        .sort((a, b) => b.punctual - a.punctual)
        .filter((x) => x.punctual > 0)
        .slice(0, 5),
      mostAbsences: [...list]
        .sort((a, b) => b.absences - a.absences)
        .filter((x) => x.absences > 0)
        .slice(0, 5),
      mostLeaves: [...list]
        .sort((a, b) => b.leaves - a.leaves)
        .filter((x) => x.leaves > 0)
        .slice(0, 5),
      mostOvertime: [...list]
        .sort((a, b) => b.overtimeMins - a.overtimeMins)
        .filter((x) => x.overtimeMins > 0)
        .slice(0, 5),
    }
  }, [users, filteredAttendance])

  const handleApprove = (req: LeaveRequest) => {
    reviewLeaveRequest(req.id, "approved", "Approved from HR Dashboard")
    toast.success(`Approved ${req.userName}'s leave request`)
  }

  const handleConfirmReject = form.handleSubmit((values) => {
    if (!rejectTarget) return
    reviewLeaveRequest(rejectTarget.id, "rejected", values.remarks)
    toast.success(`Rejected ${rejectTarget.userName}'s leave request`)
    form.reset()
    setRejectTarget(null)
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR Dashboard"
        description="Attendance rates, alert summaries, staff leaderboards, leave approvals, and holidays."
      />

      {/* 1. Compact Alert Boxes Grid (matches hr-dashboard.blade.php) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {pendingLeaves.length > 0 && !dismissedAlerts.pending ? (
          <div className="group relative overflow-hidden rounded-lg border border-border bg-card p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute left-0 right-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-amber-500 to-amber-600 transition-transform duration-300 group-hover:scale-x-100" />
            <button
              type="button"
              onClick={() =>
                setDismissedAlerts((prev) => ({ ...prev, pending: true }))
              }
              className="absolute right-2 top-2 flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Dismiss alert"
            >
              <X className="size-3.5" />
            </button>
            <div className="mb-2 flex items-start gap-2 pr-6">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600 dark:bg-amber-900/20">
                <Calendar className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-foreground">
                  Pending Leaves
                </h3>
                <p className="text-xs text-muted-foreground">
                  Requests awaiting approval
                </p>
              </div>
            </div>
            <div className="flex items-end justify-between border-t border-border pt-2">
              <div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-500 tabular-nums">
                  {pendingLeaves.length}
                </div>
                <p className="text-xs text-muted-foreground">Pending requests</p>
              </div>
              <Link
                href="/hrm/leave-requests"
                className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400"
              >
                Review →
              </Link>
            </div>
          </div>
        ) : null}

        {incompleteAttendanceCount > 0 && !dismissedAlerts.incomplete ? (
          <div className="group relative overflow-hidden rounded-lg border border-border bg-card p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute left-0 right-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-orange-500 to-orange-600 transition-transform duration-300 group-hover:scale-x-100" />
            <button
              type="button"
              onClick={() =>
                setDismissedAlerts((prev) => ({ ...prev, incomplete: true }))
              }
              className="absolute right-2 top-2 flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Dismiss alert"
            >
              <X className="size-3.5" />
            </button>
            <div className="mb-2 flex items-start gap-2 pr-6">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-orange-50 text-orange-600 dark:bg-orange-900/20">
                <AlertTriangle className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-foreground">
                  Incomplete Attendance
                </h3>
                <p className="text-xs text-muted-foreground">
                  Missing check-in or check-out
                </p>
              </div>
            </div>
            <div className="flex items-end justify-between border-t border-border pt-2">
              <div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-500 tabular-nums">
                  {incompleteAttendanceCount}
                </div>
                <p className="text-xs text-muted-foreground">Records flagged</p>
              </div>
              <Link
                href="/hrm/daily-attendance"
                className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
              >
                Inspect →
              </Link>
            </div>
          </div>
        ) : null}

        {lateCount > 0 && !dismissedAlerts.late ? (
          <div className="group relative overflow-hidden rounded-lg border border-border bg-card p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute left-0 right-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-rose-500 to-rose-600 transition-transform duration-300 group-hover:scale-x-100" />
            <button
              type="button"
              onClick={() =>
                setDismissedAlerts((prev) => ({ ...prev, late: true }))
              }
              className="absolute right-2 top-2 flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Dismiss alert"
            >
              <X className="size-3.5" />
            </button>
            <div className="mb-2 flex items-start gap-2 pr-6">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600 dark:bg-rose-900/20">
                <Clock className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-foreground">
                  Late Check-Ins
                </h3>
                <p className="text-xs text-muted-foreground">
                  Arrivals after grace window
                </p>
              </div>
            </div>
            <div className="flex items-end justify-between border-t border-border pt-2">
              <div>
                <div className="text-2xl font-bold text-rose-600 dark:text-rose-500 tabular-nums">
                  {lateCount}
                </div>
                <p className="text-xs text-muted-foreground">Late arrivals</p>
              </div>
              <Link
                href="/hrm/daily-attendance"
                className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
              >
                View logs →
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Attendance Overview Section */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-4">
          <div className="flex items-center gap-3">
            <span className="size-3 rounded-full bg-indigo-500" />
            <CardTitle className="text-lg font-bold">Attendance</CardTitle>
            <Badge variant="secondary" className="text-xs">
              {dateFrom || dateTo ? "Filtered Range" : "Current Period"}
            </Badge>
          </div>

          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Filter className="size-3.5" />
                Filter Options
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Filter Date Range</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 text-xs"
                  onClick={() => {
                    setDateFrom("")
                    setDateTo("")
                  }}
                >
                  <RotateCcw className="size-3" />
                  Reset
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">From</Label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">To</Label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                className="w-full"
                onClick={() => setFilterOpen(false)}
              >
                Apply Filters
              </Button>
            </PopoverContent>
          </Popover>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Present",
                count: presentCount,
                rate: pct(presentCount),
                colorText: "text-emerald-600 dark:text-emerald-400",
                badgeBg: "bg-emerald-100 dark:bg-emerald-900/30",
                barColor: "bg-emerald-500",
                icon: CheckCircle2,
              },
              {
                label: "Absent",
                count: absentCount,
                rate: pct(absentCount),
                colorText: "text-rose-600 dark:text-rose-400",
                badgeBg: "bg-rose-100 dark:bg-rose-900/30",
                barColor: "bg-rose-500",
                icon: XCircle,
              },
              {
                label: "On Leave",
                count: leaveCount,
                rate: pct(leaveCount),
                colorText: "text-indigo-600 dark:text-indigo-400",
                badgeBg: "bg-indigo-100 dark:bg-indigo-900/30",
                barColor: "bg-indigo-500",
                icon: CalendarOff,
              },
              {
                label: "Late",
                count: lateCount,
                rate: pct(lateCount),
                colorText: "text-amber-600 dark:text-amber-400",
                badgeBg: "bg-amber-100 dark:bg-amber-900/30",
                barColor: "bg-amber-500",
                icon: Clock,
              },
            ].map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border/70 bg-muted/15 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        {stat.label}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold tabular-nums text-foreground">
                          {stat.rate}%
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          ({stat.count})
                        </span>
                      </div>
                    </div>
                    <div className={cn("rounded-lg p-2", stat.badgeBg)}>
                      <Icon className={cn("size-5", stat.colorText)} />
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${stat.rate}%` }}
                      className={cn("h-full rounded-full transition-all", stat.barColor)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 3. 4-Column Leaderboard Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Most Punctual",
            icon: Award,
            accent: "text-emerald-600",
            rows: leaderboards.mostPunctual.map((x) => ({
              id: x.userId,
              name: x.name,
              metric: `${x.punctual} on-time`,
            })),
          },
          {
            title: "Most Absences",
            icon: UserX,
            accent: "text-rose-600",
            rows: leaderboards.mostAbsences.map((x) => ({
              id: x.userId,
              name: x.name,
              metric: `${x.absences} absent`,
            })),
          },
          {
            title: "Most Leave Taken",
            icon: CalendarOff,
            accent: "text-indigo-600",
            rows: leaderboards.mostLeaves.map((x) => ({
              id: x.userId,
              name: x.name,
              metric: `${x.leaves} days`,
            })),
          },
          {
            title: "Most Overtime",
            icon: Timer,
            accent: "text-amber-600",
            rows: leaderboards.mostOvertime.map((x) => ({
              id: x.userId,
              name: x.name,
              metric: `${Math.round(x.overtimeMins / 60)}h ${x.overtimeMins % 60}m`,
            })),
          },
        ].map((board) => {
          const Icon = board.icon
          return (
            <Card key={board.title}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-bold">
                  <Icon className={cn("size-4", board.accent)} />
                  {board.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {board.rows.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No records in selected period.
                  </p>
                ) : (
                  board.rows.map((row, idx) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-border/50 bg-muted/15 px-2.5 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                          #{idx + 1}
                        </span>
                        <Avatar className="size-6">
                          <AvatarFallback className="text-[10px]">
                            {row.name
                              .split(" ")
                              .map((p) => p[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate font-medium text-foreground">
                          {row.name}
                        </span>
                      </div>
                      <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
                        {row.metric}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 4. Bottom Grid: Pending Leave Requests + Upcoming Holidays */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-bold">
              Pending Leave Requests ({pendingLeaves.length})
            </CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link href="/hrm/leave-requests">View All</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingLeaves.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-xs text-muted-foreground"
                    >
                      All leave requests are reviewed.
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingLeaves.slice(0, 5).map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium text-xs">
                        {req.userName}
                      </TableCell>
                      <TableCell className="text-xs">{req.leaveTypeName}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {req.startDate} → {req.endDate} ({req.days}d)
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={req.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon-xs"
                            variant="outline"
                            onClick={() => handleApprove(req)}
                            title="Approve"
                            className="text-emerald-600"
                          >
                            <Check className="size-3.5" />
                          </Button>
                          <Button
                            size="icon-xs"
                            variant="outline"
                            onClick={() => setRejectTarget(req)}
                            title="Reject"
                            className="text-rose-600"
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-bold">
              Holidays ({holidays.length})
            </CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link href="/hrm/holidays">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {holidays.length === 0 ? (
              <p className="text-xs text-muted-foreground">No holidays configured.</p>
            ) : (
              holidays.slice(0, 5).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/15 p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {h.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {h.date} • {h.region}
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {h.type}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Reject Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null)
            form.reset()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              Provide rejection remarks for {rejectTarget?.userName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmReject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-remarks">Remarks</Label>
              <Textarea
                id="reject-remarks"
                rows={3}
                placeholder="Reason for rejection..."
                {...form.register("remarks")}
              />
              {form.formState.errors.remarks ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.remarks.message}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                Confirm Reject
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
