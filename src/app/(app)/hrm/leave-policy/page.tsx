"use client"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { Plus, Trash2 } from "lucide-react"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { PageHeader } from "@/components/shared"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "cn"
import { useStore } from "@/lib/store"
import type { LeavePolicy } from "@/types"

const LEAVE_TYPE_COLORS: Record<string, string> = {
  Casual: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  Sick: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  Annual: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  Maternity: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300",
  Paternity: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300",
  "Comp Off": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300",
  LWP: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
}

export default function LeavePolicyPage() {
  const { leavePolicies, createLeavePolicy, deleteLeavePolicy } = useStore()
  const [modalOpen, setModalOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [leaveType, setLeaveType] = React.useState("Annual")
  const [totalLeaves, setTotalLeaves] = React.useState(20)
  const [accrualType, setAccrualType] = React.useState<
    "Yearly" | "Monthly" | "Upfront" | "On Joining"
  >("Yearly")
  const [carryForwardLimit, setCarryForwardLimit] = React.useState(5)
  const [requiresApproval, setRequiresApproval] = React.useState(true)
  const [description, setDescription] = React.useState("")

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Policy Name is required.")
      return
    }
    createLeavePolicy({
      name: name.trim(),
      leaveType,
      totalLeaves,
      accrualType,
      carryForwardLimit,
      requiresApproval,
      description: description.trim() || undefined,
    })
    toast.success(`Created leave policy "${name.trim()}"`)
    setName("")
    setDescription("")
    setModalOpen(false)
  }

  const columns: ColumnDef<LeavePolicy>[] = React.useMemo(
    () => [
      {
        id: "index",
        header: () => <span>#</span>,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-muted-foreground">
            {row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Policy Name" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-foreground">
              {row.original.name}
            </div>
            {row.original.description ? (
              <div className="max-w-md truncate text-xs text-muted-foreground">
                {row.original.description}
              </div>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "leaveType",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Leave Type" />
        ),
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
              LEAVE_TYPE_COLORS[row.original.leaveType] ??
                "bg-muted text-foreground"
            )}
          >
            {row.original.leaveType}
          </span>
        ),
      },
      {
        accessorKey: "totalLeaves",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Total Leaves" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-foreground">
            {row.original.totalLeaves}{" "}
            {row.original.totalLeaves === 1 ? "day" : "days"}
          </span>
        ),
      },
      {
        accessorKey: "accrualType",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Accrual Type" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-xs">
            {row.original.accrualType}
          </Badge>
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
                deleteLeavePolicy(row.original.id)
                toast.success(`Removed "${row.original.name}"`)
              }}
              className="text-destructive hover:text-destructive"
              title="Delete Policy"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [deleteLeavePolicy]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Policy"
        description="Configure leave accrual rules, annual allowances, and carry-forward limits."
        actions={
          <Button
            size="sm"
            onClick={() => setModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            Add New Leave Policy
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={leavePolicies}
        emptyTitle="No leave policies configured"
        emptyDescription="Add a leave policy to define accrual rules and annual leave limits."
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Leave Policy</DialogTitle>
            <DialogDescription>
              Define leave type allowance, accrual schedule, and carry-forward rules.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Policy Name *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Standard Annual Leave Policy"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Leave Type</Label>
                <Select value={leaveType} onValueChange={setLeaveType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "Annual",
                      "Sick",
                      "Casual",
                      "Comp Off",
                      "Maternity",
                      "Paternity",
                      "LWP",
                    ].map((lt) => (
                      <SelectItem key={lt} value={lt}>
                        {lt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Accrual Type</Label>
                <Select
                  value={accrualType}
                  onValueChange={(v) =>
                    setAccrualType(
                      v as "Yearly" | "Monthly" | "Upfront" | "On Joining"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Yearly", "Monthly", "Upfront", "On Joining"].map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Total Leaves (Days)</Label>
                <Input
                  type="number"
                  min={0}
                  value={totalLeaves}
                  onChange={(e) => setTotalLeaves(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Carry Forward Limit</Label>
                <Input
                  type="number"
                  min={0}
                  value={carryForwardLimit}
                  onChange={(e) =>
                    setCarryForwardLimit(Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={requiresApproval}
                onCheckedChange={(v) => setRequiresApproval(Boolean(v))}
              />
              <span>Requires Manager / HR Approval</span>
            </label>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Policy rules and eligibility..."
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
              <Button type="submit">Save Policy</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
