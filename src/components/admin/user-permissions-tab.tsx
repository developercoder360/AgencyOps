"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  ArrowLeftRight,
  Building2,
  Check,
  CheckSquare,
  Download,
  FileText,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Megaphone,
  Palette,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { useStore } from "@/lib/store"
import type { StaffUser } from "@/types"

export interface DetailedPermissionsState {
  // 1. Dashboard Access
  dashboardView: "manager" | "individual"
  canViewHrDashboard: boolean

  // 2. Sign-ups Access
  signupsView: "all" | "assigned" | "none"
  signupsCanDelete: boolean

  // 3. Website Form Access
  websiteFormView: "all" | "assigned_brands" | "none"
  websiteFormCanDelete: boolean

  // 4. Logo Form Access
  logoFormView: "all" | "assigned_brands" | "none"
  logoFormCanDelete: boolean

  // 5. Reseller Websites Forms Access
  resellerWebAllForms: boolean
  resellerWebCanDelete: boolean

  // 6. Reseller Logo Forms Access
  resellerLogoAllForms: boolean
  resellerLogoCanDelete: boolean

  // 7. Leads Access
  leadsView: "all" | "assigned" | "assigned_brands" | "none"
  leadsCanCreate: boolean
  leadsCanEdit: boolean
  leadsCanAssignOthers: boolean
  leadsCanDelete: boolean

  // 8. Projects Access
  projectsView: "assigned" | "all" | "none"
  projectsCanCreate: boolean
  projectsCanEdit: boolean
  projectsCanDelete: boolean
  projectsCanAddMembers: boolean
  projectsCanRemoveMembers: boolean
  projectsCanViewFiles: boolean
  projectsCanUploadFiles: boolean
  projectsCanDeleteFiles: boolean

  // 9. Tasks Access
  tasksView: "all" | "assigned" | "none"
  tasksCanCreate: boolean
  tasksCanEdit: boolean
  tasksCanDelete: boolean
  tasksCanAddCollaborators: boolean
  tasksCanUploadFiles: boolean
  tasksCanDeleteFiles: boolean
  tasksClientFileVisibility: boolean
  tasksCanShareFiles: boolean
  tasksCanAddComments: boolean
  tasksCanUpdateComments: boolean
  tasksCanDeleteComments: boolean
  tasksCanReviewQa: boolean
  tasksCanReviewRevisions: boolean
  tasksCanHoldTask: boolean

  // 10. Invoice Access
  invoiceView: "all" | "assigned_brands" | "assigned_leads" | "none"
  invoiceCanCreate: boolean
  invoiceCanDelete: boolean
  invoiceCanAutopay: boolean
  invoiceCanManipulateStats: boolean
  invoiceRefundLevel: "approve_reject" | "send_request" | "none"

  // 11. Transactions Access
  transactionsView: "all" | "assigned_brands" | "assigned_leads" | "none"

  // 12. Marketing Access
  marketingCanView: boolean
  marketingAddSpendings: boolean
  marketingEditSpendings: boolean
  marketingDeleteSpendings: boolean

  // 13. Brands Access
  brandsCanView: boolean
  brandsCanCreate: boolean
  brandsCanEdit: boolean

  // 14. Human Resource Management Access
  hrmManageWorkShifts: boolean
  hrmManageSpecialWorkDays: boolean
  hrmManageHolidays: boolean
  hrmManageLeavePolicies: boolean
  hrmManageLeaveTypes: boolean
  hrmManageLeaveBalance: boolean
  hrmViewAttendance: boolean
  hrmCreateAttendance: boolean
  hrmEditAttendance: boolean
  hrmDeleteAttendance: boolean
  hrmImportAttendance: boolean
  hrmMonthlyAttendanceReport: boolean
  hrmViewAllLeaveRequests: boolean
  hrmCreateEmployeeLeaveRequests: boolean
  hrmApproveRejectLeaveRequests: boolean
  hrmViewCreateEditUsers: boolean
  hrmTeamDepartmentPermissions: boolean

  // 15. Export Access
  exportLeads: boolean
  exportProjects: boolean
  exportTasks: boolean
  exportInvoices: boolean
  exportTransactions: boolean
  exportSignups: boolean
}

function buildDefaultDetailedPermissions(
  user: StaffUser
): DetailedPermissionsState {
  const isAdmin = user.role === "Super Admin"
  const isSales = user.role === "Sales/Account Manager"
  const isPm = user.role === "Project Admin"
  const isDev = user.role === "Designer/Developer"
  const isQa = user.role === "QA Reviewer"
  const isHr = user.role === "HR Manager"

  return {
    dashboardView: isAdmin || isPm || isHr ? "manager" : "individual",
    canViewHrDashboard: isAdmin || isHr,

    signupsView: isAdmin ? "all" : isSales ? "assigned" : "none",
    signupsCanDelete: isAdmin,

    websiteFormView: isAdmin ? "all" : isSales || isPm ? "assigned_brands" : "none",
    websiteFormCanDelete: isAdmin,

    logoFormView: isAdmin ? "all" : isSales || isPm ? "assigned_brands" : "none",
    logoFormCanDelete: isAdmin,

    resellerWebAllForms: isAdmin,
    resellerWebCanDelete: isAdmin,

    resellerLogoAllForms: isAdmin,
    resellerLogoCanDelete: isAdmin,

    leadsView: isAdmin
      ? "all"
      : isSales
        ? "assigned_brands"
        : isPm
          ? "assigned"
          : "none",
    leadsCanCreate: isAdmin || isSales,
    leadsCanEdit: isAdmin || isSales,
    leadsCanAssignOthers: isAdmin || isPm,
    leadsCanDelete: isAdmin,

    projectsView: isAdmin || isPm || isQa ? "all" : isDev || isSales ? "assigned" : "none",
    projectsCanCreate: isAdmin || isPm,
    projectsCanEdit: isAdmin || isPm,
    projectsCanDelete: isAdmin,
    projectsCanAddMembers: isAdmin || isPm,
    projectsCanRemoveMembers: isAdmin || isPm,
    projectsCanViewFiles: isAdmin || isPm || isDev || isQa,
    projectsCanUploadFiles: isAdmin || isPm || isDev,
    projectsCanDeleteFiles: isAdmin || isPm,

    tasksView: isAdmin || isPm || isQa ? "all" : isDev ? "assigned" : "none",
    tasksCanCreate: isAdmin || isPm,
    tasksCanEdit: isAdmin || isPm || isDev,
    tasksCanDelete: isAdmin,
    tasksCanAddCollaborators: isAdmin || isPm,
    tasksCanUploadFiles: isAdmin || isPm || isDev,
    tasksCanDeleteFiles: isAdmin || isPm,
    tasksClientFileVisibility: isAdmin || isPm,
    tasksCanShareFiles: isAdmin || isPm || isDev,
    tasksCanAddComments: isAdmin || isPm || isDev || isQa,
    tasksCanUpdateComments: isAdmin || isPm || isDev,
    tasksCanDeleteComments: isAdmin,
    tasksCanReviewQa: isAdmin || isQa,
    tasksCanReviewRevisions: isAdmin || isPm || isQa,
    tasksCanHoldTask: isAdmin || isPm || isQa,

    invoiceView: isAdmin
      ? "all"
      : isSales
        ? "assigned_leads"
        : "none",
    invoiceCanCreate: isAdmin || isSales,
    invoiceCanDelete: isAdmin,
    invoiceCanAutopay: isAdmin || isSales,
    invoiceCanManipulateStats: isAdmin,
    invoiceRefundLevel: isAdmin
      ? "approve_reject"
      : isSales
        ? "send_request"
        : "none",

    transactionsView: isAdmin
      ? "all"
      : isSales
        ? "assigned_leads"
        : "none",

    marketingCanView: isAdmin || isSales,
    marketingAddSpendings: isAdmin || isSales,
    marketingEditSpendings: isAdmin || isSales,
    marketingDeleteSpendings: isAdmin,

    brandsCanView: true,
    brandsCanCreate: isAdmin,
    brandsCanEdit: isAdmin,

    hrmManageWorkShifts: isAdmin || isHr,
    hrmManageSpecialWorkDays: isAdmin || isHr,
    hrmManageHolidays: isAdmin || isHr,
    hrmManageLeavePolicies: isAdmin || isHr,
    hrmManageLeaveTypes: isAdmin || isHr,
    hrmManageLeaveBalance: isAdmin || isHr,
    hrmViewAttendance: isAdmin || isHr,
    hrmCreateAttendance: isAdmin || isHr,
    hrmEditAttendance: isAdmin || isHr,
    hrmDeleteAttendance: isAdmin,
    hrmImportAttendance: isAdmin || isHr,
    hrmMonthlyAttendanceReport: isAdmin || isHr,
    hrmViewAllLeaveRequests: isAdmin || isHr,
    hrmCreateEmployeeLeaveRequests: isAdmin || isHr,
    hrmApproveRejectLeaveRequests: isAdmin || isHr,
    hrmViewCreateEditUsers: isAdmin || isHr,
    hrmTeamDepartmentPermissions: isAdmin || isHr,

    exportLeads: Boolean(user.permissions?.leads?.export),
    exportProjects: Boolean(user.permissions?.projects?.export),
    exportTasks: Boolean(user.permissions?.tasks?.export),
    exportInvoices: Boolean(user.permissions?.invoices?.export),
    exportTransactions: Boolean(user.permissions?.transactions?.export),
    exportSignups: Boolean(user.permissions?.signups?.export),
  }
}

function SegmentedRadio<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
              active
                ? "border-primary bg-primary/10 text-primary shadow-2xs"
                : "border-border bg-background text-muted-foreground hover:border-border/80 hover:bg-muted/50 hover:text-foreground"
            }`}
          >
            <span
              className={`flex size-3.5 items-center justify-center rounded-full border ${
                active ? "border-primary bg-primary" : "border-muted-foreground/40"
              }`}
            >
              {active ? <span className="size-1.5 rounded-full bg-white" /> : null}
            </span>
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

function PermissionCheckItem({
  label,
  checked,
  onCheckedChange,
}: {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all select-none ${
        checked
          ? "border-primary/40 bg-primary/5 text-foreground"
          : "border-border/70 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
      }`}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(Boolean(v))}
      />
      <span className="leading-tight">{label}</span>
    </label>
  )
}

function SectionHeader({
  icon: Icon,
  title,
  description,
  right,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  right?: React.ReactNode
}) {
  return (
    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </div>
        <div>
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
      </div>
      {right}
    </CardHeader>
  )
}

export function UserPermissionsTab({ user }: { user: StaffUser }) {
  const { updateUser } = useStore()
  const storageKey = `agencyops:user-permissions:${user.id}`

  const [perms, setPerms] = React.useState<DetailedPermissionsState>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(storageKey)
        if (raw) {
          return { ...buildDefaultDetailedPermissions(user), ...JSON.parse(raw) }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return buildDefaultDetailedPermissions(user)
  })

  const [search, setSearch] = React.useState("")
  const [savedAt, setSavedAt] = React.useState<string | null>(null)

  const setField = React.useCallback(
    <K extends keyof DetailedPermissionsState>(
      key: K,
      value: DetailedPermissionsState[K]
    ) => {
      setPerms((prev) => ({ ...prev, [key]: value }))
    },
    []
  )

  const enabledBooleanCount = React.useMemo(() => {
    let count = 0
    for (const val of Object.values(perms)) {
      if (val === true) count += 1
    }
    return count
  }, [perms])

  const totalBooleanCount = React.useMemo(
    () => Object.values(perms).filter((v) => typeof v === "boolean").length,
    [perms]
  )

  const matchesSearch = React.useCallback(
    (keywords: string) => {
      const q = search.trim().toLowerCase()
      if (!q) return true
      return keywords.toLowerCase().includes(q)
    },
    [search]
  )

  function handleReset() {
    const defaults = buildDefaultDetailedPermissions(user)
    setPerms(defaults)
    try {
      window.localStorage.removeItem(storageKey)
    } catch {
      // Ignore
    }
    toast.info(`Reset permissions to ${user.role} defaults`)
  }

  function handleSave() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(perms))
    } catch {
      // Ignore
    }
    updateUser(user.id, {
      permissions: {
        ...user.permissions,
        leads: {
          ...user.permissions.leads,
          view: perms.leadsView !== "none",
          create: perms.leadsCanCreate,
          edit: perms.leadsCanEdit,
          delete: perms.leadsCanDelete,
          export: perms.exportLeads,
        },
        projects: {
          ...user.permissions.projects,
          view: perms.projectsView !== "none",
          create: perms.projectsCanCreate,
          edit: perms.projectsCanEdit,
          delete: perms.projectsCanDelete,
          export: perms.exportProjects,
        },
        tasks: {
          ...user.permissions.tasks,
          view: perms.tasksView !== "none",
          create: perms.tasksCanCreate,
          edit: perms.tasksCanEdit,
          delete: perms.tasksCanDelete,
          export: perms.exportTasks,
        },
        invoices: {
          ...user.permissions.invoices,
          view: perms.invoiceView !== "none",
          create: perms.invoiceCanCreate,
          delete: perms.invoiceCanDelete,
          export: perms.exportInvoices,
        },
        transactions: {
          ...user.permissions.transactions,
          view: perms.transactionsView !== "none",
          export: perms.exportTransactions,
        },
        signups: {
          ...user.permissions.signups,
          view: perms.signupsView !== "none",
          delete: perms.signupsCanDelete,
          export: perms.exportSignups,
        },
        marketing: {
          ...user.permissions.marketing,
          view: perms.marketingCanView,
          create: perms.marketingAddSpendings,
          edit: perms.marketingEditSpendings,
          delete: perms.marketingDeleteSpendings,
        },
        brands: {
          ...user.permissions.brands,
          view: perms.brandsCanView,
          create: perms.brandsCanCreate,
          edit: perms.brandsCanEdit,
        },
      },
    })
    setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
    toast.success(`Saved permissions for ${user.name}`)
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="outline" className="font-medium">
            Role: {user.role}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            {enabledBooleanCount} / {totalBooleanCount} capabilities enabled
          </Badge>
          {savedAt ? (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" />
              Saved at {savedAt}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter permissions..."
              className="h-8 w-48 pl-8 text-xs"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="h-8 gap-1.5 text-xs"
          >
            <RotateCcw className="size-3.5" />
            Reset Defaults
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="h-8 gap-1.5 text-xs"
          >
            <Save className="size-3.5" />
            Save Permissions
          </Button>
        </div>
      </div>

      {/* Row 1: Dashboard & Sign-ups */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {matchesSearch("dashboard access manager individual hr dashboard") ? (
          <Card>
            <SectionHeader
              icon={LayoutDashboard}
              title="Dashboard Access"
              description="Choose Dashboard view level"
            />
            <CardContent className="space-y-3">
              <SegmentedRadio
                value={perms.dashboardView}
                onChange={(v) => setField("dashboardView", v)}
                options={[
                  { value: "manager", label: "Manager Dashboard" },
                  { value: "individual", label: "Individual Dashboard" },
                ]}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Can View HR Dashboard"
                  checked={perms.canViewHrDashboard}
                  onCheckedChange={(v) => setField("canViewHrDashboard", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch("signups sign's ups's access all assigned none delete") ? (
          <Card>
            <SectionHeader
              icon={Users}
              title="Sign's ups's Access"
              description="Choose Sign's ups view level"
            />
            <CardContent className="space-y-3">
              <SegmentedRadio
                value={perms.signupsView}
                onChange={(v) => setField("signupsView", v)}
                options={[
                  { value: "all", label: "All Signups" },
                  { value: "assigned", label: "Assigned Signups" },
                  { value: "none", label: "None" },
                ]}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Can Delete"
                  checked={perms.signupsCanDelete}
                  onCheckedChange={(v) => setField("signupsCanDelete", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch("website form access all web assigned brands none delete") ? (
          <Card>
            <SectionHeader
              icon={Globe}
              title="Website Form Access"
              description="Choose website form view level"
            />
            <CardContent className="space-y-3">
              <SegmentedRadio
                value={perms.websiteFormView}
                onChange={(v) => setField("websiteFormView", v)}
                options={[
                  { value: "all", label: "All Web" },
                  { value: "assigned_brands", label: "Assigned Brands Web Form" },
                  { value: "none", label: "None" },
                ]}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Can Delete"
                  checked={perms.websiteFormCanDelete}
                  onCheckedChange={(v) => setField("websiteFormCanDelete", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch("logo form access all logo assigned brands none delete") ? (
          <Card>
            <SectionHeader
              icon={Palette}
              title="Logo Form Access"
              description="Choose logo form view level"
            />
            <CardContent className="space-y-3">
              <SegmentedRadio
                value={perms.logoFormView}
                onChange={(v) => setField("logoFormView", v)}
                options={[
                  { value: "all", label: "All Logo" },
                  { value: "assigned_brands", label: "Assigned Brands Logo Form" },
                  { value: "none", label: "None" },
                ]}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Can Delete"
                  checked={perms.logoFormCanDelete}
                  onCheckedChange={(v) => setField("logoFormCanDelete", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch("reseller websites forms access all forms delete") ? (
          <Card>
            <SectionHeader
              icon={Globe}
              title="Reseller Websites Forms Access"
              description="Choose Reseller Websites Forms view level"
            />
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                <PermissionCheckItem
                  label="All Forms"
                  checked={perms.resellerWebAllForms}
                  onCheckedChange={(v) => setField("resellerWebAllForms", v)}
                />
                <PermissionCheckItem
                  label="Can Delete"
                  checked={perms.resellerWebCanDelete}
                  onCheckedChange={(v) => setField("resellerWebCanDelete", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch("reseller logo forms access all forms delete") ? (
          <Card>
            <SectionHeader
              icon={Palette}
              title="Reseller Logo Forms Access"
              description="Choose Reseller Logo Forms view level"
            />
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                <PermissionCheckItem
                  label="All Forms"
                  checked={perms.resellerLogoAllForms}
                  onCheckedChange={(v) => setField("resellerLogoAllForms", v)}
                />
                <PermissionCheckItem
                  label="Can Delete"
                  checked={perms.resellerLogoCanDelete}
                  onCheckedChange={(v) => setField("resellerLogoCanDelete", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Leads Access */}
      {matchesSearch(
        "leads access view all assigned brands create edit assign others delete"
      ) ? (
        <Card>
          <SectionHeader
            icon={Users}
            title="Leads Access"
            description="Choose Leads view level"
          />
          <CardContent className="space-y-3">
            <SegmentedRadio
              value={perms.leadsView}
              onChange={(v) => setField("leadsView", v)}
              options={[
                { value: "all", label: "View All Leads" },
                { value: "assigned", label: "View Assigned Leads" },
                { value: "assigned_brands", label: "View Assigned Brands Leads" },
                { value: "none", label: "None" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <PermissionCheckItem
                label="Can Create"
                checked={perms.leadsCanCreate}
                onCheckedChange={(v) => setField("leadsCanCreate", v)}
              />
              <PermissionCheckItem
                label="Can Edit"
                checked={perms.leadsCanEdit}
                onCheckedChange={(v) => setField("leadsCanEdit", v)}
              />
              <PermissionCheckItem
                label="Can Assign to Others"
                checked={perms.leadsCanAssignOthers}
                onCheckedChange={(v) => setField("leadsCanAssignOthers", v)}
              />
              <PermissionCheckItem
                label="Can Delete"
                checked={perms.leadsCanDelete}
                onCheckedChange={(v) => setField("leadsCanDelete", v)}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Projects & Tasks Access */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {matchesSearch(
          "projects access only assign all none create edit delete add remove members view upload delete files"
        ) ? (
          <Card>
            <SectionHeader
              icon={FolderKanban}
              title="Projects Access"
              description="Choose Projects view level"
            />
            <CardContent className="space-y-4">
              <SegmentedRadio
                value={perms.projectsView}
                onChange={(v) => setField("projectsView", v)}
                options={[
                  { value: "assigned", label: "Only Assigned Projects" },
                  { value: "all", label: "All Projects" },
                  { value: "none", label: "None" },
                ]}
              />

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  General
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Create"
                    checked={perms.projectsCanCreate}
                    onCheckedChange={(v) => setField("projectsCanCreate", v)}
                  />
                  <PermissionCheckItem
                    label="Can Edit"
                    checked={perms.projectsCanEdit}
                    onCheckedChange={(v) => setField("projectsCanEdit", v)}
                  />
                  <PermissionCheckItem
                    label="Can Delete"
                    checked={perms.projectsCanDelete}
                    onCheckedChange={(v) => setField("projectsCanDelete", v)}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Team Members
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Add Members"
                    checked={perms.projectsCanAddMembers}
                    onCheckedChange={(v) => setField("projectsCanAddMembers", v)}
                  />
                  <PermissionCheckItem
                    label="Can Remove Members"
                    checked={perms.projectsCanRemoveMembers}
                    onCheckedChange={(v) => setField("projectsCanRemoveMembers", v)}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Files
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can View Files"
                    checked={perms.projectsCanViewFiles}
                    onCheckedChange={(v) => setField("projectsCanViewFiles", v)}
                  />
                  <PermissionCheckItem
                    label="Can Upload Files"
                    checked={perms.projectsCanUploadFiles}
                    onCheckedChange={(v) => setField("projectsCanUploadFiles", v)}
                  />
                  <PermissionCheckItem
                    label="Can Delete Files"
                    checked={perms.projectsCanDeleteFiles}
                    onCheckedChange={(v) => setField("projectsCanDeleteFiles", v)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch(
          "tasks access all only assign none create edit delete collaborators upload delete client file visibility share comments review qa revisions hold task"
        ) ? (
          <Card>
            <SectionHeader
              icon={CheckSquare}
              title="Tasks Access"
              description="Choose Tasks view level"
            />
            <CardContent className="space-y-4">
              <SegmentedRadio
                value={perms.tasksView}
                onChange={(v) => setField("tasksView", v)}
                options={[
                  { value: "all", label: "All Tasks" },
                  { value: "assigned", label: "Only Assigned Tasks" },
                  { value: "none", label: "None" },
                ]}
              />

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  General
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Create"
                    checked={perms.tasksCanCreate}
                    onCheckedChange={(v) => setField("tasksCanCreate", v)}
                  />
                  <PermissionCheckItem
                    label="Can Edit"
                    checked={perms.tasksCanEdit}
                    onCheckedChange={(v) => setField("tasksCanEdit", v)}
                  />
                  <PermissionCheckItem
                    label="Can Delete"
                    checked={perms.tasksCanDelete}
                    onCheckedChange={(v) => setField("tasksCanDelete", v)}
                  />
                  <PermissionCheckItem
                    label="Can Add Collaborators"
                    checked={perms.tasksCanAddCollaborators}
                    onCheckedChange={(v) => setField("tasksCanAddCollaborators", v)}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Files
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Upload Files"
                    checked={perms.tasksCanUploadFiles}
                    onCheckedChange={(v) => setField("tasksCanUploadFiles", v)}
                  />
                  <PermissionCheckItem
                    label="Can Delete Files"
                    checked={perms.tasksCanDeleteFiles}
                    onCheckedChange={(v) => setField("tasksCanDeleteFiles", v)}
                  />
                  <PermissionCheckItem
                    label="Client File Visibility"
                    checked={perms.tasksClientFileVisibility}
                    onCheckedChange={(v) =>
                      setField("tasksClientFileVisibility", v)
                    }
                  />
                  <PermissionCheckItem
                    label="Can Share Files"
                    checked={perms.tasksCanShareFiles}
                    onCheckedChange={(v) => setField("tasksCanShareFiles", v)}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Comments
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Add Comments"
                    checked={perms.tasksCanAddComments}
                    onCheckedChange={(v) => setField("tasksCanAddComments", v)}
                  />
                  <PermissionCheckItem
                    label="Can Update Comments"
                    checked={perms.tasksCanUpdateComments}
                    onCheckedChange={(v) => setField("tasksCanUpdateComments", v)}
                  />
                  <PermissionCheckItem
                    label="Can Delete Comments"
                    checked={perms.tasksCanDeleteComments}
                    onCheckedChange={(v) => setField("tasksCanDeleteComments", v)}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  QA &amp; Workflow
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <PermissionCheckItem
                    label="Can Review QA"
                    checked={perms.tasksCanReviewQa}
                    onCheckedChange={(v) => setField("tasksCanReviewQa", v)}
                  />
                  <PermissionCheckItem
                    label="Can Review Revisions"
                    checked={perms.tasksCanReviewRevisions}
                    onCheckedChange={(v) => setField("tasksCanReviewRevisions", v)}
                  />
                  <PermissionCheckItem
                    label="Can Hold Task"
                    checked={perms.tasksCanHoldTask}
                    onCheckedChange={(v) => setField("tasksCanHoldTask", v)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Invoice Access */}
      {matchesSearch(
        "invoice access view all brands leads none create delete autopay manipulate stats approve reject refund request"
      ) ? (
        <Card>
          <SectionHeader
            icon={FileText}
            title="Invoice Access"
            description="Choose Invoice view level"
          />
          <CardContent className="space-y-4">
            <SegmentedRadio
              value={perms.invoiceView}
              onChange={(v) => setField("invoiceView", v)}
              options={[
                { value: "all", label: "View All Invoices" },
                {
                  value: "assigned_brands",
                  label: "Only View Assigned Brands Invoices",
                },
                {
                  value: "assigned_leads",
                  label: "Only View Assigned Leads Invoices",
                },
                { value: "none", label: "None" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3 sm:grid-cols-4">
              <PermissionCheckItem
                label="Can Create"
                checked={perms.invoiceCanCreate}
                onCheckedChange={(v) => setField("invoiceCanCreate", v)}
              />
              <PermissionCheckItem
                label="Can Delete"
                checked={perms.invoiceCanDelete}
                onCheckedChange={(v) => setField("invoiceCanDelete", v)}
              />
              <PermissionCheckItem
                label="Can Autopay"
                checked={perms.invoiceCanAutopay}
                onCheckedChange={(v) => setField("invoiceCanAutopay", v)}
              />
              <PermissionCheckItem
                label="Can Manipulate Stats"
                checked={perms.invoiceCanManipulateStats}
                onCheckedChange={(v) => setField("invoiceCanManipulateStats", v)}
              />
            </div>
            <div className="space-y-2 border-t border-border/70 pt-3">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Refund Authority
              </div>
              <SegmentedRadio
                value={perms.invoiceRefundLevel}
                onChange={(v) => setField("invoiceRefundLevel", v)}
                options={[
                  {
                    value: "approve_reject",
                    label: "Can Approve/Reject Invoice Refund",
                  },
                  {
                    value: "send_request",
                    label: "Only Send Refund Request",
                  },
                  { value: "none", label: "None" },
                ]}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Transactions, Marketing, Brands */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {matchesSearch(
          "transactions access all only assigned brands leads none"
        ) ? (
          <Card>
            <SectionHeader
              icon={ArrowLeftRight}
              title="Transactions Access"
              description="Choose Transactions view level"
            />
            <CardContent>
              <SegmentedRadio
                value={perms.transactionsView}
                onChange={(v) => setField("transactionsView", v)}
                options={[
                  { value: "all", label: "All Access" },
                  { value: "assigned_brands", label: "Only Assigned Brands" },
                  { value: "assigned_leads", label: "Only Assigned Leads" },
                  { value: "none", label: "None" },
                ]}
              />
            </CardContent>
          </Card>
        ) : null}

        {matchesSearch(
          "marketing access view add edit delete spendings"
        ) ? (
          <Card>
            <SectionHeader
              icon={Megaphone}
              title="Marketing Access"
              description="Choose Marketing view level"
            />
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                <PermissionCheckItem
                  label="Can View"
                  checked={perms.marketingCanView}
                  onCheckedChange={(v) => setField("marketingCanView", v)}
                />
                <PermissionCheckItem
                  label="Add Spendings"
                  checked={perms.marketingAddSpendings}
                  onCheckedChange={(v) => setField("marketingAddSpendings", v)}
                />
                <PermissionCheckItem
                  label="Edit Spendings"
                  checked={perms.marketingEditSpendings}
                  onCheckedChange={(v) => setField("marketingEditSpendings", v)}
                />
                <PermissionCheckItem
                  label="Can Delete Spendings"
                  checked={perms.marketingDeleteSpendings}
                  onCheckedChange={(v) => setField("marketingDeleteSpendings", v)}
                />
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {matchesSearch("brands access view create edit") ? (
        <Card>
          <SectionHeader
            icon={Building2}
            title="Brands Access"
            description="Choose Brands view level"
          />
          <CardContent>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <PermissionCheckItem
                label="Can View"
                checked={perms.brandsCanView}
                onCheckedChange={(v) => setField("brandsCanView", v)}
              />
              <PermissionCheckItem
                label="Can Create"
                checked={perms.brandsCanCreate}
                onCheckedChange={(v) => setField("brandsCanCreate", v)}
              />
              <PermissionCheckItem
                label="Can Edit"
                checked={perms.brandsCanEdit}
                onCheckedChange={(v) => setField("brandsCanEdit", v)}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Human Resource Management Access */}
      {matchesSearch(
        "human resource management hrm work shifts special work days holidays leave policies types balance attendance import monthly report leave requests approve reject users team department"
      ) ? (
        <Card>
          <SectionHeader
            icon={ShieldCheck}
            title="Human Resource Management Access"
            description="Configure HRM module permissions and access levels"
          />
          <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5">
              <div className="text-xs font-semibold text-foreground">
                Management Permissions
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Manage Work Shifts"
                  checked={perms.hrmManageWorkShifts}
                  onCheckedChange={(v) => setField("hrmManageWorkShifts", v)}
                />
                <PermissionCheckItem
                  label="Manage Special Work Days"
                  checked={perms.hrmManageSpecialWorkDays}
                  onCheckedChange={(v) => setField("hrmManageSpecialWorkDays", v)}
                />
                <PermissionCheckItem
                  label="Manage Holidays"
                  checked={perms.hrmManageHolidays}
                  onCheckedChange={(v) => setField("hrmManageHolidays", v)}
                />
                <PermissionCheckItem
                  label="Manage Leave Policies"
                  checked={perms.hrmManageLeavePolicies}
                  onCheckedChange={(v) => setField("hrmManageLeavePolicies", v)}
                />
                <PermissionCheckItem
                  label="Manage Leave Types"
                  checked={perms.hrmManageLeaveTypes}
                  onCheckedChange={(v) => setField("hrmManageLeaveTypes", v)}
                />
                <PermissionCheckItem
                  label="Manage Leave Balance"
                  checked={perms.hrmManageLeaveBalance}
                  onCheckedChange={(v) => setField("hrmManageLeaveBalance", v)}
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5">
              <div className="text-xs font-semibold text-foreground">
                Attendance Management
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="View Attendance Records"
                  checked={perms.hrmViewAttendance}
                  onCheckedChange={(v) => setField("hrmViewAttendance", v)}
                />
                <PermissionCheckItem
                  label="Create Attendance Records"
                  checked={perms.hrmCreateAttendance}
                  onCheckedChange={(v) => setField("hrmCreateAttendance", v)}
                />
                <PermissionCheckItem
                  label="Edit Attendance Records"
                  checked={perms.hrmEditAttendance}
                  onCheckedChange={(v) => setField("hrmEditAttendance", v)}
                />
                <PermissionCheckItem
                  label="Delete Attendance Records"
                  checked={perms.hrmDeleteAttendance}
                  onCheckedChange={(v) => setField("hrmDeleteAttendance", v)}
                />
                <PermissionCheckItem
                  label="Import Attendance Records"
                  checked={perms.hrmImportAttendance}
                  onCheckedChange={(v) => setField("hrmImportAttendance", v)}
                />
                <PermissionCheckItem
                  label="Monthly Attendance Report"
                  checked={perms.hrmMonthlyAttendanceReport}
                  onCheckedChange={(v) =>
                    setField("hrmMonthlyAttendanceReport", v)
                  }
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5">
              <div className="text-xs font-semibold text-foreground">
                Leave Request Management
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="Can View All Leave Requests"
                  checked={perms.hrmViewAllLeaveRequests}
                  onCheckedChange={(v) => setField("hrmViewAllLeaveRequests", v)}
                />
                <PermissionCheckItem
                  label="Create Employee Leave Requests"
                  checked={perms.hrmCreateEmployeeLeaveRequests}
                  onCheckedChange={(v) =>
                    setField("hrmCreateEmployeeLeaveRequests", v)
                  }
                />
                <PermissionCheckItem
                  label="Approve or Reject Leave Requests"
                  checked={perms.hrmApproveRejectLeaveRequests}
                  onCheckedChange={(v) =>
                    setField("hrmApproveRejectLeaveRequests", v)
                  }
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5">
              <div className="text-xs font-semibold text-foreground">
                User Management
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PermissionCheckItem
                  label="View, Create & Edit All Users"
                  checked={perms.hrmViewCreateEditUsers}
                  onCheckedChange={(v) => setField("hrmViewCreateEditUsers", v)}
                />
                <PermissionCheckItem
                  label="Team & Department Permissions"
                  checked={perms.hrmTeamDepartmentPermissions}
                  onCheckedChange={(v) =>
                    setField("hrmTeamDepartmentPermissions", v)
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Export Access */}
      {matchesSearch(
        "export access leads projects tasks invoices transactions signups"
      ) ? (
        <Card>
          <SectionHeader
            icon={Download}
            title="Export Access"
            description="Controls data export and own export logs access per module"
          />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <PermissionCheckItem
                label="Export Leads"
                checked={perms.exportLeads}
                onCheckedChange={(v) => setField("exportLeads", v)}
              />
              <PermissionCheckItem
                label="Export Projects"
                checked={perms.exportProjects}
                onCheckedChange={(v) => setField("exportProjects", v)}
              />
              <PermissionCheckItem
                label="Export Tasks"
                checked={perms.exportTasks}
                onCheckedChange={(v) => setField("exportTasks", v)}
              />
              <PermissionCheckItem
                label="Export Invoices"
                checked={perms.exportInvoices}
                onCheckedChange={(v) => setField("exportInvoices", v)}
              />
              <PermissionCheckItem
                label="Export Transactions"
                checked={perms.exportTransactions}
                onCheckedChange={(v) => setField("exportTransactions", v)}
              />
              <PermissionCheckItem
                label="Export Signups"
                checked={perms.exportSignups}
                onCheckedChange={(v) => setField("exportSignups", v)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Each permission controls both the Export button on the module&apos;s
              Index page and access to that user&apos;s own export logs for the
              module.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
