"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  Eye,
  Plus,
  Trash2,
  Users as UsersIcon,
} from "lucide-react"
import {
  DataTable,
  DataTableColumnHeader,
  type FacetedFilterConfig,
} from "@/components/data-table"
import {
  BrandBadge,
  ConfirmDeleteDialog,
  PageHeader,
  StatusBadge,
} from "@/components/shared"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { formatCurrency } from "@/lib/currency"
import { DEMO_ROLES } from "@/lib/permissions"
import { buildPermissions, useStore } from "@/lib/store"
import type {
  Role,
  StaffUser,
} from "@/types"

type UserStatus = StaffUser["status"]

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

const userFormSchema = z.object({
  empId: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters"),
  pseudoName: z.string().optional(),
  email: z.string().email("Valid email required"),
  role: z.enum([
    "Super Admin",
    "Sales/Account Manager",
    "Project Admin",
    "Designer/Developer",
    "QA Reviewer",
    "HR Manager",
  ]),
  designation: z.string().optional(),
  teamId: z.string().min(1, "Select a team"),
  city: z.string().min(1, "Select a city"),
  phone: z.string().min(5, "Phone number required"),
  monthlyTargetUsd: z.number().min(0).optional(),
  status: z.enum(["Active", "On Leave", "Inactive"]),
})

type UserFormValues = z.infer<typeof userFormSchema>

export default function UsersPage() {
  const router = useRouter()
  const {
    users,
    brands,
    teams,
    cities,
    createUser,
    updateUser,
    deleteUser,
    checkUserDeletion,
  } = useStore()

  const [formOpen, setFormOpen] = React.useState(false)
  const [editingUser, setEditingUser] = React.useState<StaffUser | null>(null)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<StaffUser | null>(null)
  const [deleteWarning, setDeleteWarning] = React.useState<string | undefined>()

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      empId: "",
      name: "",
      pseudoName: "",
      email: "",
      role: "Designer/Developer",
      designation: "",
      teamId: teams[0]?.id ?? "",
      city: cities[0]?.name ?? "",
      phone: "+1 (555) 204-8811",
      monthlyTargetUsd: 0,
      status: "Active",
    },
  })

  function openCreate() {
    setEditingUser(null)
    form.reset({
      empId: "",
      name: "",
      pseudoName: "",
      email: "",
      role: "Designer/Developer",
      designation: "",
      teamId: teams[0]?.id ?? "",
      city: cities[0]?.name ?? "",
      phone: "+1 (555) 204-8811",
      monthlyTargetUsd: 0,
      status: "Active",
    })
    setFormOpen(true)
  }

  const promptDelete = React.useCallback(
    (user: StaffUser) => {
      const check = checkUserDeletion(user.id)
      if (!check.allowed) {
        toast.error(check.reason || "Cannot delete this user.")
        return
      }
      setDeleteWarning(undefined)
      setDeleteTarget(user)
    },
    [checkUserDeletion]
  )

  function handleConfirmDelete() {
    if (!deleteTarget) return
    const res = deleteUser(deleteTarget.id)
    if (!res.allowed) {
      toast.error(res.reason || "Failed to delete user.")
    } else {
      toast.success(`Removed staff user ${deleteTarget.name}`)
      if (editingUser?.id === deleteTarget.id) {
        setFormOpen(false)
      }
    }
    setDeleteTarget(null)
  }

  function onFormSubmit(values: UserFormValues) {
    const team = teams.find((t) => t.id === values.teamId)
    const teamName = team ? team.name : "General"
    const department = team ? team.department : "General"

    if (editingUser) {
      updateUser(editingUser.id, {
        empId: values.empId?.trim() || undefined,
        name: values.name,
        pseudoName: values.pseudoName?.trim() || undefined,
        email: values.email,
        role: values.role as Role,
        designation: values.designation?.trim() || undefined,
        department,
        teamId: values.teamId,
        teamName,
        phone: values.phone,
        city: values.city,
        monthlyTargetUsd: values.monthlyTargetUsd ?? editingUser.monthlyTargetUsd,
        status: values.status as UserStatus,
      })
      toast.success(`Updated staff details for ${values.name}`)
    } else {
      const initials = values.name
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)

      const created = createUser({
        empId: values.empId?.trim() || undefined,
        name: values.name,
        pseudoName: values.pseudoName?.trim() || undefined,
        email: values.email,
        role: values.role as Role,
        designation: values.designation?.trim() || undefined,
        department,
        teamId: values.teamId,
        teamName,
        avatarInitials: initials || "ST",
        avatarColor: "bg-blue-600",
        phone: values.phone,
        city: values.city,
        monthlyTargetUsd: values.monthlyTargetUsd ?? 0,
        status: values.status as UserStatus,
        joinedAt: new Date().toISOString().slice(0, 10),
        redFlagCount: 0,
        permissions: buildPermissions(values.role as Role),
      })
      toast.success(`Invited staff member ${created.name}`)
    }
    form.reset()
    setFormOpen(false)
  }

  const columns = React.useMemo<ColumnDef<StaffUser>[]>(
    () => [
      {
        id: "empId",
        accessorFn: (row) => getEmpId(row),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Emp-ID" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono text-xs font-medium text-muted-foreground">
            {getEmpId(row.original)}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Name" />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar className="size-7">
              <AvatarFallback
                className={`text-[11px] font-bold text-white ${row.original.avatarColor}`}
              >
                {row.original.avatarInitials}
              </AvatarFallback>
            </Avatar>
            <Link
              href={`/users/${row.original.id}`}
              onClick={(e) => e.stopPropagation()}
              className="whitespace-nowrap font-medium text-foreground hover:text-primary hover:underline"
            >
              {row.original.name}
            </Link>
          </div>
        ),
      },
      {
        id: "pseudoName",
        accessorFn: (row) => row.pseudoName || "",
        header: "Pseudo Name",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {row.original.pseudoName || "—"}
          </span>
        ),
      },
      {
        accessorKey: "email",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Email" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {row.original.email}
          </span>
        ),
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
            {row.original.phone}
          </span>
        ),
      },
      {
        id: "brands",
        accessorFn: (row) =>
          row.brandIds
            .map((id) => brands.find((b) => b.id === id)?.name)
            .filter(Boolean)
            .join(", "),
        header: "Brands",
        cell: ({ row }) => {
          const userBrands = row.original.brandIds
            .map((id) => brands.find((b) => b.id === id))
            .filter((b): b is NonNullable<typeof b> => Boolean(b))
          if (userBrands.length === 0) {
            return <span className="text-xs text-muted-foreground">—</span>
          }
          const visible = userBrands.slice(0, 2)
          const remaining = userBrands.length - visible.length
          return (
            <div
              className="flex items-center gap-1"
              title={userBrands.map((b) => b.name).join(", ")}
            >
              {visible.map((b) => (
                <BrandBadge
                  key={b.id}
                  brandId={b.id}
                  brandName={b.name}
                  brands={brands}
                  primaryColor={b.primaryColor}
                  className="px-2 py-0 text-[11px]"
                />
              ))}
              {remaining > 0 ? (
                <Badge
                  variant="secondary"
                  className="px-1.5 py-0 text-[10px] font-medium"
                >
                  +{remaining}
                </Badge>
              ) : null}
            </div>
          )
        },
      },
      {
        id: "designation",
        accessorFn: (row) => row.designation || row.role,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Designation" />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="whitespace-nowrap font-normal">
            {row.original.designation || row.original.role}
          </Badge>
        ),
      },
      {
        accessorKey: "department",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Department" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {row.original.department}
          </span>
        ),
      },
      {
        accessorKey: "monthlyTargetUsd",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Target" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs font-medium tabular-nums text-foreground">
            {row.original.monthlyTargetUsd > 0
              ? formatCurrency(row.original.monthlyTargetUsd, "USD")
              : "—"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "Actions",
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              asChild
              variant="ghost"
              size="xs"
              className="gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Link href={`/users/${row.original.id}`}>
                <Eye className="size-3.5" />
                View
              </Link>
            </Button>
            {row.original.id !== "usr-admin" && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation()
                  promptDelete(row.original)
                }}
                title="Remove staff member"
                className="text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [brands, promptDelete]
  )

  const facetedFilters = React.useMemo<FacetedFilterConfig[]>(
    () => [
      {
        columnId: "designation",
        title: "Designation",
        options: DEMO_ROLES.map((r) => ({ label: r, value: r })),
      },
      {
        columnId: "status",
        title: "Status",
        options: [
          { label: "Active", value: "Active" },
          { label: "On Leave", value: "On Leave" },
          { label: "Inactive", value: "Inactive" },
        ],
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Directory"
        description="Manage internal users, team assignments, contact details, and User 360 profiles."
        badge={<Badge variant="secondary">{users.length} members</Badge>}
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            Invite User
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={users}
        searchPlaceholder="Search staff by emp-id, name, email, department..."
        facetedFilters={facetedFilters}
        exportModule="Users Directory"
        onRowClick={(row) => router.push(`/users/${row.id}`)}
      />

      {/* Invite / Edit User Sheet */}
      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b border-border pb-3">
            <SheetTitle>{editingUser ? `Edit ${editingUser.name}` : "Invite Internal Staff"}</SheetTitle>
            <SheetDescription>
              {editingUser ? "Update staff member role, team, and contact information." : "Provision a staff account and assign their primary team & role."}
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={form.handleSubmit(onFormSubmit)}
            className="space-y-4 p-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="usr-emp-id">Emp-ID</Label>
                <Input
                  id="usr-emp-id"
                  placeholder="EMP-001"
                  {...form.register("empId")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="usr-pseudo">Pseudo Name</Label>
                <Input
                  id="usr-pseudo"
                  placeholder="Optional alias"
                  {...form.register("pseudoName")}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="usr-name">Full Name</Label>
              <Input id="usr-name" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="usr-email">Work Email</Label>
              <Input id="usr-email" type="email" {...form.register("email")} />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Controller
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DEMO_ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="usr-designation">Designation</Label>
                <Input
                  id="usr-designation"
                  placeholder="e.g. Senior Designer"
                  {...form.register("designation")}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="usr-target">Monthly Target (USD)</Label>
              <Input
                id="usr-target"
                type="number"
                min={0}
                {...form.register("monthlyTargetUsd", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Team</Label>
              {teams.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                    <UsersIcon className="size-3.5 text-primary" />
                    No teams configured yet.
                  </div>
                  <p className="mt-1">
                    <Link href="/teams" className="text-primary underline">
                      Create a team first
                    </Link>{" "}
                    to organize staff pods.
                  </p>
                </div>
              ) : (
                <Controller
                  control={form.control}
                  name="teamId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
              {form.formState.errors.teamId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.teamId.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>City</Label>
                {cities.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                    <Link href="/cities" className="text-primary underline">
                      Add a city first
                    </Link>
                  </div>
                ) : (
                  <Controller
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select city" />
                        </SelectTrigger>
                        <SelectContent>
                          {cities.map((c) => (
                            <SelectItem key={c.id} value={c.name}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
                {form.formState.errors.city && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.city.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="usr-phone">Phone</Label>
                <Input id="usr-phone" {...form.register("phone")} />
              </div>
            </div>
            {editingUser && (
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="On Leave">On Leave</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}
            <SheetFooter className="px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingUser ? "Save Changes" : "Send Invite"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete Staff Member "${deleteTarget?.name}"?`}
        description="Are you sure you want to remove this staff user account? This cannot be undone."
        warningMessage={deleteWarning}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
