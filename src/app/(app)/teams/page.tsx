"use client"

import * as React from "react"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  ChevronsUpDown,
  Edit3,
  Eye,
  Plus,
  Trash2,
  Users as UsersIcon,
  X,
} from "lucide-react"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import { AvatarGroup, ConfirmDeleteDialog, PageHeader } from "@/components/shared"
import { DepartmentDrawer } from "@/components/teams/department-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useStore } from "@/lib/store"
import type { Department } from "@/types"

const departmentSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Department name must be at least 2 characters"),
  headIds: z
    .array(z.string())
    .min(1, "At least one Head of Department is required"),
})

type DepartmentFormValues = z.infer<typeof departmentSchema>

export default function TeamsPage() {
  const {
    departments,
    teams,
    users,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    checkDepartmentDeletion,
  } = useStore()

  // Department Create/Edit sheet state
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Department | null>(null)
  const [headsPopoverOpen, setHeadsPopoverOpen] = React.useState(false)

  // Department View drawer state (Teams & Members inside department)
  const [viewingDepartmentId, setViewingDepartmentId] = React.useState<
    string | null
  >(null)
  const viewingDepartment = React.useMemo(
    () => departments.find((d) => d.id === viewingDepartmentId) ?? null,
    [departments, viewingDepartmentId]
  )

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<Department | null>(
    null
  )

  const activeUsers = React.useMemo(
    () => users.filter((u) => u.status === "Active"),
    [users]
  )

  const form = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      id: "",
      name: "",
      headIds: activeUsers[0]?.id ? [activeUsers[0].id] : [],
    },
  })

  function openCreate() {
    setEditing(null)
    form.reset({
      id: "",
      name: "",
      headIds: activeUsers[0]?.id ? [activeUsers[0].id] : [],
    })
    setFormOpen(true)
  }

  const openEdit = React.useCallback(
    (dept: Department) => {
      setEditing(dept)
      form.reset({
        id: dept.id,
        name: dept.name,
        headIds: dept.headIds,
      })
      setFormOpen(true)
    },
    [form]
  )

  const openViewDrawer = React.useCallback((dept: Department) => {
    setViewingDepartmentId(dept.id)
  }, [])

  const promptDelete = React.useCallback(
    (dept: Department) => {
      const check = checkDepartmentDeletion(dept.id)
      if (!check.allowed) {
        toast.error(
          check.reason ||
            "Cannot delete this department because teams belong to it."
        )
        return
      }
      setDeleteTarget(dept)
    },
    [checkDepartmentDeletion]
  )

  function handleConfirmDelete() {
    if (!deleteTarget) return
    const res = deleteDepartment(deleteTarget.id)
    if (!res.allowed) {
      toast.error(res.reason || "Failed to delete department.")
    } else {
      toast.success(`Removed department "${deleteTarget.name}"`)
      if (editing?.id === deleteTarget.id) {
        setFormOpen(false)
      }
      if (viewingDepartmentId === deleteTarget.id) {
        setViewingDepartmentId(null)
      }
    }
    setDeleteTarget(null)
  }

  function onSubmit(values: DepartmentFormValues) {
    const customId = values.id?.trim()

    if (editing) {
      updateDepartment(editing.id, {
        name: values.name.trim(),
        headIds: values.headIds,
      })
      toast.success(`Updated department "${values.name.trim()}"`)
    } else {
      if (customId && departments.some((d) => d.id === customId)) {
        form.setError("id", {
          type: "manual",
          message: `Department ID "${customId}" already exists`,
        })
        return
      }
      const created = createDepartment({
        id: customId || undefined,
        name: values.name.trim(),
        headIds: values.headIds,
      })
      toast.success(`Created department "${created.name}"`)
    }

    form.reset()
    setFormOpen(false)
  }

  const columns = React.useMemo<ColumnDef<Department>[]>(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-xs">
            {row.original.id}
          </Badge>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Department" />
        ),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => openViewDrawer(row.original)}
            className="text-left font-medium hover:text-primary hover:underline"
          >
            {row.original.name}
          </button>
        ),
      },
      {
        id: "heads",
        header: "HOD",
        cell: ({ row }) => {
          const heads = users.filter((u) =>
            row.original.headIds.includes(u.id)
          )
          return heads.length > 0 ? (
            <AvatarGroup people={heads} max={4} />
          ) : (
            <span className="text-xs text-muted-foreground">Unassigned</span>
          )
        },
      },
      {
        id: "teams",
        header: "Teams",
        cell: ({ row }) => {
          const deptTeams = teams.filter(
            (t) => t.departmentId === row.original.id
          )
          if (deptTeams.length === 0) {
            return <span className="text-xs text-muted-foreground">None</span>
          }
          const teamColors = [
            "bg-blue-600",
            "bg-emerald-600",
            "bg-violet-600",
            "bg-amber-600",
            "bg-rose-600",
            "bg-indigo-600",
          ]
          const teamAvatars = deptTeams.map((t, idx) => {
            const initials = t.name
              .split(/\s+/)
              .filter((w) => /[a-zA-Z0-9]/.test(w))
              .map((w) => w[0])
              .join("")
              .toUpperCase()
              .slice(0, 2)
            return {
              id: t.id,
              name: t.name,
              avatarInitials: initials || "TM",
              avatarColor: teamColors[idx % teamColors.length],
              role: `${t.memberIds.length} ${t.memberIds.length === 1 ? "member" : "members"}`,
            }
          })
          return (
            <button
              type="button"
              onClick={() => openViewDrawer(row.original)}
              className="cursor-pointer"
              title="View teams in department"
            >
              <AvatarGroup people={teamAvatars} max={4} />
            </button>
          )
        },
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => openViewDrawer(row.original)}
              title="View department & teams"
            >
              <Eye className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => openEdit(row.original)}
              title="Edit department"
            >
              <Edit3 className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => promptDelete(row.original)}
              title="Delete department"
              className="text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [users, teams, openViewDrawer, openEdit, promptDelete]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments & Teams"
        description="Manage departments, assign one or more heads of department, and organize teams and members inside each department."
        badge={
          <Badge variant="secondary">
            {departments.length} departments · {teams.length} teams
          </Badge>
        }
        actions={
          <Button type="button" onClick={openCreate} className="gap-1.5">
            <Plus className="size-4" />
            New Department
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={departments}
        searchPlaceholder="Search departments..."
        exportModule="Teams"
      />

      {/* Create / Edit Department Sheet */}
      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader className="border-b border-border pb-3">
            <SheetTitle>
              {editing
                ? `Edit Department "${editing.name}"`
                : "Create Department"}
            </SheetTitle>
            <SheetDescription>
              Assign an ID, department name, and one or more Heads of
              Department.
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="dept-id">
                Department ID{" "}
                {!editing && (
                  <span className="text-xs font-normal text-muted-foreground">
                    (optional, auto-generated if blank)
                  </span>
                )}
              </Label>
              <Input
                id="dept-id"
                placeholder="E.g. dept-engineering"
                disabled={Boolean(editing)}
                {...form.register("id")}
              />
              {form.formState.errors.id && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.id.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dept-name">Department Name</Label>
              <Input
                id="dept-name"
                placeholder="E.g. Design & Engineering"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Head of Department (1 or more required)</Label>
              {activeUsers.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                    <UsersIcon className="size-3.5 text-primary" />
                    No staff members available.
                  </div>
                  <p className="mt-1">
                    Add staff members in the{" "}
                    <Link href="/users" className="text-primary underline">
                      Users Directory
                    </Link>{" "}
                    first.
                  </p>
                </div>
              ) : (
                <Controller
                  control={form.control}
                  name="headIds"
                  render={({ field }) => {
                    const selectedHeads = activeUsers.filter((u) =>
                      field.value.includes(u.id)
                    )

                    function toggleHead(userId: string) {
                      const exists = field.value.includes(userId)
                      const next = exists
                        ? field.value.filter((id) => id !== userId)
                        : [...field.value, userId]
                      field.onChange(next)
                    }

                    return (
                      <div className="space-y-2">
                        <Popover
                          open={headsPopoverOpen}
                          onOpenChange={setHeadsPopoverOpen}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              role="combobox"
                              aria-expanded={headsPopoverOpen}
                              className="w-full justify-between font-normal"
                            >
                              <span className="truncate">
                                {selectedHeads.length === 0
                                  ? "Select Head(s) of Department..."
                                  : `${selectedHeads.length} selected`}
                              </span>
                              <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent align="start" className="w-80 p-0">
                            <Command>
                              <CommandInput placeholder="Search staff..." />
                              <CommandList>
                                <CommandEmpty>
                                  No staff member found.
                                </CommandEmpty>
                                <CommandGroup>
                                  {activeUsers.map((u) => {
                                    const checked = field.value.includes(u.id)
                                    return (
                                      <CommandItem
                                        key={u.id}
                                        value={`${u.name} ${u.role}`}
                                        onSelect={() => toggleHead(u.id)}
                                      >
                                        <Checkbox
                                          checked={checked}
                                          className="pointer-events-none"
                                        />
                                        <div className="flex min-w-0 flex-1 flex-col">
                                          <span className="truncate text-sm font-medium">
                                            {u.name}
                                          </span>
                                          <span className="truncate text-xs text-muted-foreground">
                                            {u.role}
                                          </span>
                                        </div>
                                      </CommandItem>
                                    )
                                  })}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>

                        {selectedHeads.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedHeads.map((head) => (
                              <Badge
                                key={head.id}
                                variant="secondary"
                                className="gap-1 pr-1"
                              >
                                <span>{head.name}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleHead(head.id)}
                                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                  title={`Remove ${head.name}`}
                                >
                                  <X className="size-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  }}
                />
              )}
              {form.formState.errors.headIds && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.headIds.message}
                </p>
              )}
            </div>

            <SheetFooter className="px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Changes" : "Create Department"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* View Department Drawer (Teams CRUD + Team Members Add/Remove) */}
      <DepartmentDrawer
        department={viewingDepartment}
        open={Boolean(viewingDepartment)}
        onOpenChange={(v) => {
          if (!v) setViewingDepartmentId(null)
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete Department "${deleteTarget?.name}"?`}
        description="Are you sure you want to remove this department?"
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
