"use client"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Filter, Plus, RotateCcw, SlidersHorizontal } from "lucide-react"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { PageHeader } from "@/components/shared"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Skeleton } from "@/components/ui/skeleton"
import { useStore } from "@/lib/store"
import type { LeaveBalance } from "@/types"

const adjustSchema = z.object({
  annualTotal: z.number().min(0).max(60),
  annualUsed: z.number().min(0).max(60),
  sickTotal: z.number().min(0).max(30),
  sickUsed: z.number().min(0).max(30),
  casualTotal: z.number().min(0).max(30),
  casualUsed: z.number().min(0).max(30),
  carryForward: z.number().min(0).max(15),
})

export default function LeaveBalancesPage() {
  const {
    leaveBalances,
    users,
    createLeaveBalance,
    updateLeaveBalance,
    isLoaded,
  } = useStore()

  const [editing, setEditing] = React.useState<LeaveBalance | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [newUserId, setNewUserId] = React.useState("")
  const [filterOpen, setFilterOpen] = React.useState(false)
  const [employeeQuery, setEmployeeQuery] = React.useState("")
  const [yearFilter, setYearFilter] = React.useState("2026")

  const form = useForm<z.infer<typeof adjustSchema>>({
    resolver: zodResolver(adjustSchema),
    defaultValues: {
      annualTotal: 20,
      annualUsed: 0,
      sickTotal: 10,
      sickUsed: 0,
      casualTotal: 6,
      casualUsed: 0,
      carryForward: 0,
    },
  })

  const openAdjust = React.useCallback(
    (row: LeaveBalance) => {
      setEditing(row)
      form.reset({
        annualTotal: row.annualTotal,
        annualUsed: row.annualUsed,
        sickTotal: row.sickTotal,
        sickUsed: row.sickUsed,
        casualTotal: row.casualTotal,
        casualUsed: row.casualUsed,
        carryForward: row.carryForward,
      })
    },
    [form]
  )

  const handleSave = form.handleSubmit((values) => {
    if (editing) {
      updateLeaveBalance(editing.id, values)
      toast.success(`Updated leave balance for ${editing.userName}`)
      setEditing(null)
      return
    }
    const user = users.find((u) => u.id === newUserId) ?? users[0]
    if (!user) return
    createLeaveBalance({
      userId: user.id,
      userName: user.name,
      department: user.department,
      ...values,
    })
    toast.success(`Created leave balance for ${user.name}`)
    setCreateOpen(false)
    setNewUserId("")
  })

  const filteredBalances = React.useMemo(() => {
    const q = employeeQuery.trim().toLowerCase()
    return leaveBalances.filter((lb) => {
      if (q && !lb.userName.toLowerCase().includes(q)) return false
      return true
    })
  }, [leaveBalances, employeeQuery])

  const columns: ColumnDef<LeaveBalance>[] = React.useMemo(
    () => [
      {
        accessorKey: "userName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Employee" />
        ),
        cell: ({ row }) => {
          const initials = row.original.userName
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
          return (
            <div className="flex items-center gap-2.5">
              <Avatar className="size-8">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="text-sm font-medium text-foreground">
                  {row.original.userName}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {row.original.department}
                </div>
              </div>
            </div>
          )
        },
      },
      {
        id: "balances",
        header: () => <span>Leave Types</span>,
        cell: ({ row }) => {
          const lb = row.original
          const items = [
            {
              label: "Annual",
              dot: "bg-blue-500",
              rem: Math.max(0, lb.annualTotal - lb.annualUsed),
              total: lb.annualTotal,
            },
            {
              label: "Sick",
              dot: "bg-rose-500",
              rem: Math.max(0, lb.sickTotal - lb.sickUsed),
              total: lb.sickTotal,
            },
            {
              label: "Casual",
              dot: "bg-emerald-500",
              rem: Math.max(0, lb.casualTotal - lb.casualUsed),
              total: lb.casualTotal,
            },
          ]
          return (
            <div className="flex flex-col gap-1 text-xs">
              {items.map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <span className={`size-1.5 rounded-full ${item.dot}`} />
                  <span className="text-muted-foreground">
                    {item.label}:{" "}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.rem}
                    </span>
                    /{item.total}
                  </span>
                </div>
              ))}
            </div>
          )
        },
      },
      {
        id: "year",
        header: () => <span>Year</span>,
        cell: () => (
          <Badge variant="outline" className="font-mono text-xs">
            {yearFilter}
          </Badge>
        ),
      },
      {
        id: "totalAllocated",
        header: () => <span>Total Allocated</span>,
        cell: ({ row }) => {
          const lb = row.original
          const total =
            lb.annualTotal + lb.sickTotal + lb.casualTotal + lb.carryForward
          return (
            <span className="font-semibold tabular-nums text-foreground">
              {total} days
            </span>
          )
        },
      },
      {
        id: "totalUsed",
        header: () => <span>Total Used</span>,
        cell: ({ row }) => {
          const lb = row.original
          const used = lb.annualUsed + lb.sickUsed + lb.casualUsed
          return (
            <span className="font-medium tabular-nums text-amber-600 dark:text-amber-400">
              {used} days
            </span>
          )
        },
      },
      {
        id: "totalRemaining",
        header: () => <span>Total Remaining</span>,
        cell: ({ row }) => {
          const lb = row.original
          const total =
            lb.annualTotal + lb.sickTotal + lb.casualTotal + lb.carryForward
          const used = lb.annualUsed + lb.sickUsed + lb.casualUsed
          const rem = Math.max(0, total - used)
          return (
            <Badge
              variant="secondary"
              className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-mono text-xs"
            >
              {rem} days
            </Badge>
          )
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={() => openAdjust(row.original)}
              className="h-7 gap-1.5 text-xs"
            >
              <SlidersHorizontal className="size-3" />
              Adjust
            </Button>
          </div>
        ),
      },
    ],
    [openAdjust, yearFilter]
  )

  if (!isLoaded) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Balances"
        description="Employee leave allocations, type breakdowns, and annual remaining days."
        actions={
          <div className="flex items-center gap-2">
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Filter className="size-3.5" />
                  Filter
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Filter Leave Balances
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs"
                    onClick={() => {
                      setEmployeeQuery("")
                      setYearFilter("2026")
                    }}
                  >
                    <RotateCcw className="size-3" />
                    Reset
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Employee Name</Label>
                  <Input
                    value={employeeQuery}
                    onChange={(e) => setEmployeeQuery(e.target.value)}
                    placeholder="Search by name..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Year</Label>
                  <Select value={yearFilter} onValueChange={setYearFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["2024", "2025", "2026", "2027"].map((y) => (
                        <SelectItem key={y} value={y}>
                          {y}
                        </SelectItem>
                      ))}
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
              onClick={() => {
                setEditing(null)
                form.reset({
                  annualTotal: 20,
                  annualUsed: 0,
                  sickTotal: 10,
                  sickUsed: 0,
                  casualTotal: 6,
                  casualUsed: 0,
                  carryForward: 0,
                })
                setCreateOpen(true)
              }}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              Create Leave Balance
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={filteredBalances}
        emptyTitle="No leave balances found"
        emptyDescription="Create an employee leave balance to track annual, sick, and casual allowances."
      />

      <Dialog
        open={Boolean(editing) || createOpen}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null)
            setCreateOpen(false)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Adjust Leave Balance — ${editing.userName}`
                : "Create Leave Balance"}
            </DialogTitle>
            <DialogDescription>
              Configure annual, sick, casual, and carry-forward leave days.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {!editing ? (
              <div className="space-y-1.5">
                <Label>Employee</Label>
                <Select
                  value={newUserId || users[0]?.id || ""}
                  onValueChange={setNewUserId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Annual Total</Label>
                <Input
                  type="number"
                  {...form.register("annualTotal", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Annual Used</Label>
                <Input
                  type="number"
                  {...form.register("annualUsed", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sick Total</Label>
                <Input
                  type="number"
                  {...form.register("sickTotal", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sick Used</Label>
                <Input
                  type="number"
                  {...form.register("sickUsed", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Casual Total</Label>
                <Input
                  type="number"
                  {...form.register("casualTotal", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Casual Used</Label>
                <Input
                  type="number"
                  {...form.register("casualUsed", { valueAsNumber: true })}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Carry Forward</Label>
                <Input
                  type="number"
                  {...form.register("carryForward", { valueAsNumber: true })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(null)
                  setCreateOpen(false)
                }}
              >
                Cancel
              </Button>
              <Button type="submit">Save Balance</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
