"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { Eye, Pencil, Plus, Trash2 } from "lucide-react"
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
import { UserFormDrawer } from "@/components/users/user-form-drawer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/currency"
import { DEMO_ROLES } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type { StaffUser } from "@/types"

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

export default function UsersPage() {
  const router = useRouter()
  const { users, brands, deleteUser, checkUserDeletion } = useStore()

  const [formOpen, setFormOpen] = React.useState(false)
  const [editingUser, setEditingUser] = React.useState<StaffUser | null>(null)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<StaffUser | null>(null)
  const [deleteWarning, setDeleteWarning] = React.useState<string | undefined>()

  function openCreate() {
    setEditingUser(null)
    setFormOpen(true)
  }

  const openEdit = React.useCallback((user: StaffUser) => {
    setEditingUser(user)
    setFormOpen(true)
  }, [])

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
        setEditingUser(null)
      }
    }
    setDeleteTarget(null)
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
          <Link
            href={`/users/${row.original.id}`}
            className="whitespace-nowrap font-mono text-xs font-medium text-primary hover:underline"
          >
            {getEmpId(row.original)}
          </Link>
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
            {row.original.phone || "—"}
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
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation()
                openEdit(row.original)
              }}
              title="Edit user"
            >
              <Pencil className="size-3.5" />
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
    [brands, openEdit, promptDelete]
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
          <Button type="button" onClick={openCreate} className="gap-1.5">
            <Plus className="size-4" />
            Create User
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={users}
        searchPlaceholder="Search staff by emp-id, name, email, department..."
        facetedFilters={facetedFilters}
        exportModule="Users Directory"
      />

      <UserFormDrawer
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingUser(null)
        }}
        editingUser={editingUser}
      />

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
