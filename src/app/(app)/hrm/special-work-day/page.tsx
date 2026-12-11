"use client"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { Calendar, Clock, Filter, Plus, RotateCcw, Trash2 } from "lucide-react"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { AvatarGroup, PageHeader } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store"
import type { SpecialWorkDay } from "@/types"

export default function SpecialWorkDayPage() {
  const {
    specialWorkDays,
    users,
    createSpecialWorkDay,
    deleteSpecialWorkDay,
  } = useStore()

  const [filterOpen, setFilterOpen] = React.useState(false)
  const [deptFilter, setDeptFilter] = React.useState("all")
  const [mandatoryFilter, setMandatoryFilter] = React.useState("all")
  const [modalOpen, setModalOpen] = React.useState(false)

  const [reason, setReason] = React.useState("")
  const [workDate, setWorkDate] = React.useState("")
  const [startTime, setStartTime] = React.useState("10:00")
  const [endTime, setEndTime] = React.useState("17:00")
  const [department, setDepartment] = React.useState("Operations")
  const [isMandatory, setIsMandatory] = React.useState(true)
  const [selectedUsers, setSelectedUsers] = React.useState<string[]>([])
  const [notes, setNotes] = React.useState("")

  const departments = React.useMemo(
    () => Array.from(new Set(users.map((u) => u.department).filter(Boolean))),
    [users]
  )

  const filtered = React.useMemo(() => {
    return specialWorkDays.filter((d) => {
      if (deptFilter !== "all" && d.department !== deptFilter) return false
      if (mandatoryFilter === "yes" && !d.isMandatory) return false
      if (mandatoryFilter === "no" && d.isMandatory) return false
      return true
    })
  }, [specialWorkDays, deptFilter, mandatoryFilter])

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim() || !workDate) {
      toast.error("Reason Title and Work Date are required.")
      return
    }
    createSpecialWorkDay({
      reason: reason.trim(),
      workDate,
      startTime,
      endTime,
      department,
      assignedUserIds:
        selectedUsers.length > 0
          ? selectedUsers
          : users.slice(0, 3).map((u) => u.id),
      isMandatory,
      createdByName: users[0]?.name ?? "HR Admin",
      notes: notes.trim() || undefined,
    })
    toast.success("Special work day scheduled")
    setReason("")
    setWorkDate("")
    setSelectedUsers([])
    setNotes("")
    setModalOpen(false)
  }

  const columns: ColumnDef<SpecialWorkDay>[] = React.useMemo(
    () => [
      {
        accessorKey: "reason",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Reason Title" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-foreground">
              {row.original.reason}
            </div>
            <div className="text-xs text-muted-foreground">
              {row.original.department}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "workDate",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Work Date" />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <Calendar className="size-3.5 text-muted-foreground" />
            {row.original.workDate}
          </div>
        ),
      },
      {
        id: "timing",
        header: () => <span>Timing</span>,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            {row.original.startTime} – {row.original.endTime}
          </div>
        ),
      },
      {
        id: "assignedTo",
        header: () => <span>Assigned To</span>,
        cell: ({ row }) => {
          const people = users.filter((u) =>
            row.original.assignedUserIds.includes(u.id)
          )
          return people.length > 0 ? (
            <AvatarGroup people={people} max={4} />
          ) : (
            <span className="text-xs text-muted-foreground">All staff</span>
          )
        },
      },
      {
        accessorKey: "isMandatory",
        header: () => <span>Is Mandatory</span>,
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={
              row.original.isMandatory
                ? "border-rose-200 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
            }
          >
            {row.original.isMandatory ? "Mandatory" : "Optional"}
          </Badge>
        ),
      },
      {
        accessorKey: "createdByName",
        header: () => <span>Created By</span>,
        cell: ({ row }) => (
          <span className="text-xs font-medium text-muted-foreground">
            {row.original.createdByName}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={() => {
                deleteSpecialWorkDay(row.original.id)
                toast.success("Special work day removed")
              }}
              className="text-destructive hover:text-destructive"
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [users, deleteSpecialWorkDay]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Special Work Day"
        description="Schedule mandatory or optional weekend/holiday work days and assign staff."
        actions={
          <div className="flex items-center gap-2">
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Filter className="size-3.5" />
                  Filter
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Filter Special Work Days
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs"
                    onClick={() => {
                      setDeptFilter("all")
                      setMandatoryFilter("all")
                    }}
                  >
                    <RotateCcw className="size-3" />
                    Reset
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Department</Label>
                  <Select value={deptFilter} onValueChange={setDeptFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      {departments.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Mandatory</Label>
                  <Select
                    value={mandatoryFilter}
                    onValueChange={setMandatoryFilter}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="yes">Mandatory Only</SelectItem>
                      <SelectItem value="no">Optional Only</SelectItem>
                    </SelectContent>
                  </Select>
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

            <Button
              size="sm"
              onClick={() => setModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Add Special Work Day
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={filtered}
        emptyTitle="No special work days scheduled"
        emptyDescription="Add a special work day for weekend sprints or holiday coverage."
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Special Work Day</DialogTitle>
            <DialogDescription>
              Schedule an extra work day and assign team members.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Reason Title *</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Q4 Client Launch Sprint"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Work Date *</Label>
                <Input
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(departments.length > 0 ? departments : ["Operations"]).map(
                      (d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={isMandatory}
                    onCheckedChange={(v) => setIsMandatory(Boolean(v))}
                  />
                  <span>Mandatory Attendance</span>
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Assign Staff (optional)</Label>
              <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-md border border-border p-2.5">
                {users.slice(0, 12).map((u) => {
                  const checked = selectedUsers.includes(u.id)
                  return (
                    <label
                      key={u.id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() =>
                          setSelectedUsers((prev) =>
                            checked
                              ? prev.filter((id) => id !== u.id)
                              : [...prev, u.id]
                          )
                        }
                      />
                      <span>
                        {u.name} ({u.department})
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional instructions..."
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
              <Button type="submit">Schedule Work Day</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
