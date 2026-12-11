"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { CalendarOff, Plus } from "lucide-react"
import { PageHeader, StatusBadge } from "@/components/shared"
import { ProgressBar } from "@/components/tremor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store"

export default function LeaveAllowancePage() {
  const {
    users,
    leaveBalances,
    leaveRequests,
    leaveTypes,
    createLeaveRequest,
  } = useStore()
  const currentUser = users[0]

  const [modalOpen, setModalOpen] = React.useState(false)
  const [leaveTypeId, setLeaveTypeId] = React.useState(leaveTypes[0]?.id ?? "")
  const [startDate, setStartDate] = React.useState("")
  const [endDate, setEndDate] = React.useState("")
  const [reason, setReason] = React.useState("")

  const myBalance = React.useMemo(
    () =>
      leaveBalances.find((b) => b.userId === currentUser?.id) ??
      leaveBalances[0],
    [leaveBalances, currentUser]
  )

  const myRequests = React.useMemo(
    () =>
      leaveRequests.filter(
        (r) => r.userId === (myBalance?.userId ?? currentUser?.id)
      ),
    [leaveRequests, myBalance, currentUser]
  )

  const handleRequestLeave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !endDate || !reason.trim()) {
      toast.error("Please fill start date, end date, and reason.")
      return
    }
    const lt = leaveTypes.find((t) => t.id === leaveTypeId) ?? leaveTypes[0]
    const days = Math.max(
      1,
      Math.round(
        (new Date(endDate).getTime() - new Date(startDate).getTime()) /
          (1000 * 60 * 60 * 24)
      ) + 1
    )
    createLeaveRequest({
      userId: myBalance?.userId ?? currentUser?.id ?? "usr-1",
      userName: myBalance?.userName ?? currentUser?.name ?? "Employee",
      department: myBalance?.department ?? currentUser?.department ?? "Operations",
      leaveTypeId: lt?.id ?? "lt-1",
      leaveTypeName: lt?.name ?? "Annual Leave",
      startDate,
      endDate,
      days,
      reason: reason.trim(),
    })
    toast.success("Leave request submitted")
    setStartDate("")
    setEndDate("")
    setReason("")
    setModalOpen(false)
  }

  const cards = myBalance
    ? [
        {
          label: "Annual Leave",
          used: myBalance.annualUsed,
          total: myBalance.annualTotal,
          color: "blue" as const,
        },
        {
          label: "Sick Leave",
          used: myBalance.sickUsed,
          total: myBalance.sickTotal,
          color: "rose" as const,
        },
        {
          label: "Casual Leave",
          used: myBalance.casualUsed,
          total: myBalance.casualTotal,
          color: "emerald" as const,
        },
        {
          label: "Carry Forward",
          used: 0,
          total: myBalance.carryForward,
          color: "amber" as const,
        },
      ]
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Leave Allowance"
        description={`Personal leave balances and request history for ${myBalance?.userName ?? currentUser?.name ?? "Employee"}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Request Leave
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/hrm/leave-requests">All Requests</Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const remaining = Math.max(0, c.total - c.used)
          const pct = c.total > 0 ? Math.round((c.used / c.total) * 100) : 0
          return (
            <Card key={c.label}>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">
                  {c.label}
                </CardDescription>
                <CardTitle className="flex items-baseline justify-between text-2xl font-bold tabular-nums">
                  <span>{remaining} days left</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {c.used}/{c.total} used
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ProgressBar value={pct} color={c.color} />
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarOff className="size-4 text-primary" />
            My Leave Requests ({myRequests.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Leave Type</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myRequests.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-xs text-muted-foreground"
                  >
                    No leave requests submitted yet.
                  </TableCell>
                </TableRow>
              ) : (
                myRequests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium text-xs">
                      {req.leaveTypeName}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {req.startDate} → {req.endDate}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {req.days}d
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {req.reason}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={req.status} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Leave</DialogTitle>
            <DialogDescription>
              Submit a new leave request for manager/HR approval.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestLeave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Leave Type</Label>
              <Select
                value={leaveTypeId || leaveTypes[0]?.id || ""}
                onValueChange={setLeaveTypeId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((lt) => (
                    <SelectItem key={lt.id} value={lt.id}>
                      {lt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for leave..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Submit Request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
