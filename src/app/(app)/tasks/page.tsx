"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  Check,
  Clock,
  Eye,
  Flag,
  Kanban,
  List,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  X,
} from "lucide-react"
import {
  DataTable,
  DataTableColumnHeader,
  type FacetedFilterConfig,
} from "@/components/data-table"
import {
  getEffectiveQaStatus,
  getEntityInitials,
  getTodayIsoFromNow,
  PRIORITY_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TaskDetailPanel,
  useClientNow,
  useTaskDeepLink,
} from "@/components/delivery/task-detail"
import { TaskGroupedList } from "@/components/delivery/task-grouped-list"
import {
  AvatarGroup,
  ConfirmDeleteDialog,
  PageHeader,
  StatusBadge,
} from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ALL_TASK_PERMISSIONS } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type { Task, TaskPriority, TaskQaStatus, TaskStatus } from "@/types"
import { cn } from "cn"

type TasksViewMode = "board" | "list" | "table"

const QA_STATUS_META: Record<
  TaskQaStatus,
  { classes: string; dotClass: string }
> = {
  "QA Pass": {
    classes:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    dotClass: "bg-emerald-500",
  },
  "QA Failed": {
    classes:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
    dotClass: "bg-rose-500",
  },
  "Under QA Review": {
    classes:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
    dotClass: "bg-violet-500",
  },
  "Not Reviewed": {
    classes:
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-500/15 dark:text-slate-400 dark:border-slate-500/30",
    dotClass: "bg-slate-400",
  },
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function formatDateTimeParts(
  value?: string | null,
  fallbackTime?: string
): { date: string; time?: string } | null {
  if (!value) return null
  const datePart = value.slice(0, 10)
  const parts = datePart.split("-")
  let formattedDate = datePart
  if (parts.length === 3) {
    const monthIdx = parseInt(parts[1], 10) - 1
    const day = parseInt(parts[2], 10)
    if (monthIdx >= 0 && monthIdx < 12 && !Number.isNaN(day)) {
      formattedDate = `${MONTH_NAMES[monthIdx]} ${day}, ${parts[0]}`
    }
  }

  let formattedTime: string | undefined = fallbackTime
  const timeMatch = value.match(/[T ](\d{2}):(\d{2})/)
  if (timeMatch) {
    const hours24 = parseInt(timeMatch[1], 10)
    const minutes = timeMatch[2]
    if (!Number.isNaN(hours24)) {
      const period = hours24 >= 12 ? "PM" : "AM"
      const hours12 = hours24 % 12 || 12
      formattedTime = `${hours12}:${minutes} ${period}`
    }
  }

  return { date: formattedDate, time: formattedTime }
}

function getTaskStartDateTime(task: Task): string | null {
  const base = task.startDate || task.createdAt
  if (!base) return null
  if (/[T ]\d{2}:\d{2}/.test(base)) return base
  const createdAct = (task.activity ?? []).find((a) =>
    a.action?.toLowerCase().includes("created")
  )
  if (createdAct?.timestamp && /[T ]\d{2}:\d{2}/.test(createdAct.timestamp)) {
    const timePart = createdAct.timestamp.slice(10)
    return `${base.slice(0, 10)}${timePart}`
  }
  return base
}

function getTaskCompletedDate(task: Task): string | null {
  if (task.completedAt) return task.completedAt
  const passQa = task.qaHistory?.find((q) => q.outcome === "Pass")
  if (passQa?.timestamp) return passQa.timestamp
  const completeActivity = (task.activity ?? []).find(
    (a) =>
      a.field?.toLowerCase() === "status" &&
      (a.toValue === "Complete" || a.toValue?.toLowerCase() === "complete")
  )
  if (completeActivity?.timestamp) return completeActivity.timestamp
  if (task.status === "Complete") {
    return task.dueDate || task.createdAt
  }
  return null
}

const VIEW_STORAGE_KEY = "agencyops:tasks:view"
const VALID_VIEWS = new Set<TasksViewMode>(["board", "list", "table"])

function subscribeView(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener("agencyops-tasks-view-change", cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener("agencyops-tasks-view-change", cb)
  }
}

function getClientViewSnapshot(): TasksViewMode {
  try {
    const raw = window.localStorage.getItem(VIEW_STORAGE_KEY) as TasksViewMode | null
    if (raw && VALID_VIEWS.has(raw)) return raw
  } catch {
    // ignore storage errors
  }
  return "board"
}

function getServerViewSnapshot(): TasksViewMode {
  return "board"
}

const createTaskSchema = z.object({
  title: z.string().min(3, "Task title required"),
  projectId: z.string().min(1, "Select a project"),
  priority: z.enum(["Regular", "High", "Urgent"]),
  assigneeId: z.string().min(1, "Assign a team member"),
  dueDate: z.string().min(8),
  clientId: z.string().optional().nullable(),
  leadId: z.string().optional().nullable(),
  description: z.string().optional(),
})

function TasksPageContent() {
  const permissions = ALL_TASK_PERMISSIONS

  const { tasks, projects, brands, users, signups, leads, createTask, deleteTask } = useStore()
  const { activeTaskId, openTask, closeTask } = useTaskDeepLink()

  const viewMode = React.useSyncExternalStore(
    subscribeView,
    getClientViewSnapshot,
    getServerViewSnapshot
  )

  const setViewMode = React.useCallback((next: TasksViewMode) => {
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next)
      window.dispatchEvent(new Event("agencyops-tasks-view-change"))
    } catch {
      // ignore storage errors
    }
  }, [])

  const [brandFilter, setBrandFilter] = React.useState("all")
  const [tableQaStatuses, setTableQaStatuses] = React.useState<TaskQaStatus[]>([])
  const [tablePriorities, setTablePriorities] = React.useState<TaskPriority[]>([])
  const [tableBrandIds, setTableBrandIds] = React.useState<string[]>([])
  const [tableUserIds, setTableUserIds] = React.useState<string[]>([])
  const [tableProjectIds, setTableProjectIds] = React.useState<string[]>([])
  const [hasRevisionOnly, setHasRevisionOnly] = React.useState(false)
  const [noTeamMembersOnly, setNoTeamMembersOnly] = React.useState(false)
  const [userFilterQuery, setUserFilterQuery] = React.useState("")
  const [projectFilterQuery, setProjectFilterQuery] = React.useState("")
  const [brandFilterQuery, setBrandFilterQuery] = React.useState("")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<Task | null>(null)

  const activeExtraFilterCount =
    tableQaStatuses.length +
    tablePriorities.length +
    tableBrandIds.length +
    tableUserIds.length +
    tableProjectIds.length +
    (hasRevisionOnly ? 1 : 0) +
    (noTeamMembersOnly ? 1 : 0)

  const resetExtraTableFilters = React.useCallback(() => {
    setTableQaStatuses([])
    setTablePriorities([])
    setTableBrandIds([])
    setTableUserIds([])
    setTableProjectIds([])
    setHasRevisionOnly(false)
    setNoTeamMembersOnly(false)
    setUserFilterQuery("")
    setProjectFilterQuery("")
    setBrandFilterQuery("")
  }, [])

  const matchedFilterUsers = React.useMemo(() => {
    const q = userFilterQuery.trim().toLowerCase()
    if (!q) return []
    return users
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [users, userFilterQuery])

  const matchedFilterProjects = React.useMemo(() => {
    const q = projectFilterQuery.trim().toLowerCase()
    if (!q) return []
    return projects
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [projects, projectFilterQuery])

  const matchedFilterBrands = React.useMemo(() => {
    const q = brandFilterQuery.trim().toLowerCase()
    if (!q) return []
    return brands
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.logoText.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [brands, brandFilterQuery])

  const tableTasks = React.useMemo(() => {
    return tasks.filter((t) => {
      if (
        tableQaStatuses.length > 0 &&
        !tableQaStatuses.includes(getEffectiveQaStatus(t))
      ) {
        return false
      }
      if (tablePriorities.length > 0 && !tablePriorities.includes(t.priority)) {
        return false
      }
      if (tableBrandIds.length > 0 && !tableBrandIds.includes(t.brandId)) {
        return false
      }
      if (tableUserIds.length > 0) {
        const memberIdSet = new Set([
          ...t.assigneeIds,
          ...(t.memberIds ?? []),
        ])
        if (!tableUserIds.some((id) => memberIdSet.has(id))) {
          return false
        }
      }
      if (
        tableProjectIds.length > 0 &&
        !tableProjectIds.includes(t.projectId)
      ) {
        return false
      }
      if (hasRevisionOnly && (t.revisions?.length ?? 0) === 0) {
        return false
      }
      if (noTeamMembersOnly) {
        const memberCount = new Set([
          ...t.assigneeIds,
          ...(t.memberIds ?? []),
        ]).size
        if (memberCount > 0) return false
      }
      return true
    })
  }, [
    tasks,
    tableQaStatuses,
    tablePriorities,
    tableBrandIds,
    tableUserIds,
    tableProjectIds,
    hasRevisionOnly,
    noTeamMembersOnly,
  ])

  const nowMs = useClientNow()
  const todayIso = getTodayIsoFromNow(nowMs)

  const promptDelete = React.useCallback((task: Task) => {
    setDeleteTarget(task)
  }, [])

  function handleConfirmDelete() {
    if (!deleteTarget) return
    deleteTask(deleteTarget.id)
    toast.success(`Removed task ${deleteTarget.code}`)
    if (activeTaskId === deleteTarget.id) {
      closeTask()
    }
    setDeleteTarget(null)
  }

  const createForm = useForm<z.infer<typeof createTaskSchema>>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      projectId: projects[0]?.id ?? "",
      priority: "High",
      assigneeId: users[0]?.id ?? "usr-admin",
      dueDate: "2026-11-20",
      clientId: "",
      leadId: "",
      description: "",
    },
  })

  const filteredTasks = React.useMemo(
    () =>
      brandFilter === "all"
        ? tasks
        : tasks.filter((t) => t.brandId === brandFilter),
    [tasks, brandFilter]
  )

  // Ordered IDs for Alt+J/K navigation matching the active view grouping
  const orderedTaskIds = React.useMemo(() => {
    if (viewMode === "table") {
      return tasks.map((t) => t.id)
    }
    const ordered: string[] = []
    for (const status of TASK_STATUSES) {
      for (const t of filteredTasks) {
        if (t.status === status) ordered.push(t.id)
      }
    }
    return ordered
  }, [viewMode, tasks, filteredTasks])

  function onCreateTask(values: z.infer<typeof createTaskSchema>) {
    const project =
      projects.find((p) => p.id === values.projectId) ?? projects[0]
    if (!project) {
      toast.error("Please create a project first.")
      return
    }

    const code = `TSK-${String(tasks.length + 161).padStart(4, "0")}`
    const created = createTask({
      code,
      title: values.title,
      description:
        values.description || `Deliverable for ${project.name}.`,
      projectId: project.id,
      projectName: project.name,
      brandId: project.brandId,
      brandName: project.brandName,
      status: "Open",
      priority: values.priority,
      assigneeIds: [values.assigneeId],
      reviewerId: "usr-admin",
      dueDate: values.dueDate,
      clientId: values.clientId || null,
      leadId: values.leadId || null,
      revisions: [],
      comments: [],
      evidenceFiles: [],
      qaHistory: [],
      redFlaggedUserIds: [],
    })
    toast.success(`Created task ${created.code}`)
    createForm.reset()
    setCreateOpen(false)
    openTask(created.id)
  }

  function handleQuickAddTask(status: TaskStatus, title: string) {
    const preferredProject =
      (brandFilter !== "all"
        ? projects.find((p) => p.brandId === brandFilter)
        : undefined) ?? projects[0]
    if (!preferredProject) {
      toast.error("Create a project first before quick-adding tasks.")
      return
    }
    const defaultAssigneeId =
      users.find((u) => u.role === "Designer/Developer")?.id ??
      users[0]?.id ??
      "usr-admin"
    const dueDate = new Date(Date.now() + 5 * 86400000)
      .toISOString()
      .slice(0, 10)
    const code = `TSK-${String(tasks.length + 161).padStart(4, "0")}`
    const created = createTask({
      code,
      title,
      description: "",
      projectId: preferredProject.id,
      projectName: preferredProject.name,
      brandId: preferredProject.brandId,
      brandName: preferredProject.brandName,
      status,
      priority: "Regular",
      assigneeIds: [defaultAssigneeId],
      reviewerId: "usr-admin",
      dueDate,
      clientId: null,
      leadId: null,
    })
    toast.success(`Created ${created.code} in ${status}`)
  }

  const columns = React.useMemo<ColumnDef<Task>[]>(
    () => [
      {
        accessorKey: "code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Code" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Task" />
        ),
        cell: ({ row }) => {
          const revs = row.original.revisions || []
          const openRevisions = revs.filter(
            (r) => r.status !== "approved" && r.status !== "rejected"
          ).length
          const redrawCount = revs.filter((r) => r.type === "redraw").length
          const commentCount = row.original.comments?.length ?? 0

          return (
            <div className="max-w-[280px] space-y-1">
              <div className="truncate font-medium text-foreground">
                {row.original.title}
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground tabular-nums">
                <span
                  title={`${revs.length} revisions (${openRevisions} open)${redrawCount > 0 ? ` · ${redrawCount} Re-Draw` : ""}`}
                  className={cn(
                    "inline-flex items-center gap-1",
                    openRevisions > 0 &&
                      "font-medium text-amber-600 dark:text-amber-400"
                  )}
                >
                  <RotateCcw className="size-3 shrink-0" />
                  <span>
                    {openRevisions > 0
                      ? `${openRevisions}/${revs.length}`
                      : revs.length}
                  </span>
                  {redrawCount > 0 ? (
                    <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                      · {redrawCount} RD
                    </span>
                  ) : null}
                </span>
                <span
                  title={`${commentCount} comments`}
                  className="inline-flex items-center gap-1"
                >
                  <MessageSquare className="size-3 shrink-0" />
                  <span>{commentCount}</span>
                </span>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: "projectName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Project" />
        ),
        cell: ({ row }) => {
          const brand = brands.find(
            (b) =>
              b.id === row.original.brandId ||
              b.name === row.original.brandName
          )
          return (
            <div className="flex max-w-[220px] items-center gap-2.5">
              {brand?.logoUrl ? (
                <Image
                  src={brand.logoUrl}
                  alt={row.original.brandName}
                  width={24}
                  height={24}
                  unoptimized
                  className="size-6 shrink-0 rounded-md border border-border object-cover"
                />
              ) : (
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                  style={{ backgroundColor: brand?.primaryColor || "#2563EB" }}
                  title={row.original.brandName}
                >
                  {brand?.logoText ||
                    getEntityInitials(row.original.brandName, 2)}
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-foreground">
                  {row.original.projectName}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {row.original.brandName}
                </div>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "qaStatus",
        accessorFn: (row) => getEffectiveQaStatus(row),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="QA Status" />
        ),
        cell: ({ row }) => {
          const qaStatus = getEffectiveQaStatus(row.original)
          const meta = QA_STATUS_META[qaStatus]
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
                meta.classes
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", meta.dotClass)} />
              {qaStatus}
            </span>
          )
        },
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
            <Flag
              className={cn(
                "size-3.5",
                PRIORITY_META[row.original.priority].flagClass
              )}
            />
            {row.original.priority}
          </span>
        ),
      },
      {
        id: "members",
        accessorFn: (row) => {
          const memberIdSet = new Set([
            ...row.assigneeIds,
            ...(row.memberIds ?? []),
          ])
          const people = users.filter((u) => memberIdSet.has(u.id))
          return people.length > 0
            ? people.map((u) => u.name).join(", ")
            : "Unassigned"
        },
        getUniqueValues: (row) =>
          Array.from(new Set([...row.assigneeIds, ...(row.memberIds ?? [])])),
        header: "Members",
        enableGlobalFilter: false,
        filterFn: (row, _columnId, filterValue: string[]) => {
          if (!Array.isArray(filterValue) || filterValue.length === 0) {
            return true
          }
          const memberIdSet = new Set([
            ...row.original.assigneeIds,
            ...(row.original.memberIds ?? []),
          ])
          return filterValue.some((userId) => memberIdSet.has(userId))
        },
        cell: ({ row }) => {
          const memberIdSet = new Set([
            ...row.original.assigneeIds,
            ...(row.original.memberIds ?? []),
          ])
          const people = users.filter((u) => memberIdSet.has(u.id))
          return (
            <div className="flex items-center gap-2">
              {people.length > 0 ? (
                <AvatarGroup people={people} max={3} />
              ) : (
                <span className="text-xs text-muted-foreground">Unassigned</span>
              )}
              {row.original.redFlaggedUserIds.length > 0 ? (
                <Flag
                  className="size-3.5 text-rose-600 dark:text-rose-400"
                  aria-label="Has QA red flag"
                />
              ) : null}
            </div>
          )
        },
      },
      {
        id: "startDate",
        accessorFn: (row) => row.startDate || row.createdAt || "",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Start Date" />
        ),
        cell: ({ row }) => {
          const parts = formatDateTimeParts(
            getTaskStartDateTime(row.original),
            "9:00 AM"
          )
          if (!parts) {
            return <span className="text-xs text-muted-foreground">—</span>
          }
          return (
            <div className="whitespace-nowrap text-xs leading-tight tabular-nums">
              <div className="font-medium text-foreground">{parts.date}</div>
              {parts.time ? (
                <div className="text-[11px] text-muted-foreground">
                  {parts.time}
                </div>
              ) : null}
            </div>
          )
        },
      },
      {
        accessorKey: "dueDate",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Deadline" />
        ),
        cell: ({ row }) => {
          const overdue =
            row.original.status !== "Complete" &&
            row.original.dueDate < todayIso
          const parts = formatDateTimeParts(row.original.dueDate, "11:59 PM")
          if (!parts) {
            return <span className="text-xs text-muted-foreground">—</span>
          }
          return (
            <div className="whitespace-nowrap text-xs leading-tight tabular-nums">
              <div
                className={cn(
                  "font-medium",
                  overdue
                    ? "font-semibold text-rose-600 dark:text-rose-400"
                    : "text-foreground"
                )}
              >
                {parts.date}
              </div>
              {parts.time ? (
                <div className="text-[11px] text-muted-foreground">
                  {parts.time}
                </div>
              ) : null}
            </div>
          )
        },
      },
      {
        id: "completedOn",
        accessorFn: (row) => getTaskCompletedDate(row) ?? "",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Completed On" />
        ),
        cell: ({ row }) => {
          const parts = formatDateTimeParts(
            getTaskCompletedDate(row.original),
            "5:00 PM"
          )
          if (!parts) {
            return <span className="text-xs text-muted-foreground/60">—</span>
          }
          return (
            <div className="whitespace-nowrap text-xs leading-tight tabular-nums">
              <div className="font-medium text-emerald-600 dark:text-emerald-400">
                {parts.date}
              </div>
              {parts.time ? (
                <div className="text-[11px] text-muted-foreground">
                  {parts.time}
                </div>
              ) : null}
            </div>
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
              size="xs"
              className="gap-1"
              onClick={(e) => {
                e.stopPropagation()
                openTask(row.original.id)
              }}
            >
              <Eye className="size-3.5" />
              View
            </Button>
            {permissions.canDeleteOrMove ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={(e) => {
                  e.stopPropagation()
                  promptDelete(row.original)
                }}
                className="gap-1 text-destructive hover:bg-destructive/10"
                aria-label={`Delete ${row.original.code}`}
                title="Delete task"
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [brands, users, promptDelete, todayIso, openTask, permissions.canDeleteOrMove]
  )

  const facetedFilters = React.useMemo<FacetedFilterConfig[]>(
    () => [
      {
        columnId: "status",
        title: "Status",
        options: TASK_STATUSES.map((s) => ({ label: s, value: s })),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks & QA Board"
        description="Track deliverable tasks, revisions, On Hold blockers, and QA Pass/Fail reviews with red-flag tracking."
        badge={<Badge variant="secondary">{tasks.length} tasks</Badge>}
        actions={
          <>
            {viewMode !== "table" ? (
              <Select value={brandFilter} onValueChange={setBrandFilter}>
                <SelectTrigger
                  aria-label="Filter tasks by brand"
                  className="h-8 w-[160px] text-xs"
                >
                  <SelectValue placeholder="All Brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Brands</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}

            {/* View Switcher: Board / List / Table */}
            <div
              role="group"
              aria-label="Task view mode"
              className="flex items-center rounded-lg border border-border bg-background p-0.5"
            >
              <Button
                type="button"
                size="xs"
                variant={viewMode === "board" ? "default" : "ghost"}
                onClick={() => setViewMode("board")}
                aria-pressed={viewMode === "board"}
                className="gap-1"
              >
                <Kanban className="size-3.5" />
                Board
              </Button>
              <Button
                type="button"
                size="xs"
                variant={viewMode === "list" ? "default" : "ghost"}
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className="gap-1"
              >
                <List className="size-3.5" />
                List
              </Button>
              <Button
                type="button"
                size="xs"
                variant={viewMode === "table" ? "default" : "ghost"}
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className="gap-1"
              >
                <Table2 className="size-3.5" />
                Table
              </Button>
            </div>

            {permissions.canCreateTask ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  createForm.reset({
                    title: "",
                    projectId: projects[0]?.id ?? "",
                    priority: "High",
                    assigneeId: users[0]?.id ?? "usr-admin",
                    dueDate: "2026-11-20",
                    clientId: "",
                    leadId: "",
                    description: "",
                  })
                  setCreateOpen(true)
                }}
                className="gap-1.5"
              >
                <Plus className="size-4" />
                New Task
              </Button>
            ) : null}
          </>
        }
      />

      {viewMode === "board" ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1520px] grid-cols-6 gap-3.5">
            {TASK_STATUSES.map((colStatus) => {
              const colTasks = filteredTasks.filter(
                (t) => t.status === colStatus
              )
              return (
                <div
                  key={colStatus}
                  className="flex flex-col rounded-xl border border-border bg-muted/40 p-2.5"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                    <StatusBadge status={colStatus} />
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground ring-1 ring-border">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="pr-1">
                    <div className="space-y-2">
                      {colTasks.map((task) => {
                        const assignees = users.filter((u) =>
                          task.assigneeIds.includes(u.id)
                        )
                        const revs = task.revisions || []
                        const openRevisions = revs.filter(
                          (r) =>
                            r.status !== "approved" && r.status !== "rejected"
                        ).length
                        const redrawCount = revs.filter((r) => r.type === "redraw").length
                        const overdue =
                          task.status !== "Complete" && task.dueDate < todayIso
                        const pMeta = PRIORITY_META[task.priority]

                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => openTask(task.id)}
                            className="w-full space-y-2 rounded-lg border border-border bg-card p-2.5 text-left shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-mono text-[11px] font-semibold text-primary">
                                {task.code}
                              </span>
                              <span
                                title={`${task.priority} priority`}
                                className={cn(
                                  "inline-flex items-center gap-1 text-[10px] font-medium",
                                  pMeta.flagClass
                                )}
                              >
                                <Flag className="size-3" />
                                <span>{task.priority}</span>
                              </span>
                            </div>

                            <div className="line-clamp-2 text-xs font-semibold leading-snug text-foreground">
                              {task.title}
                            </div>

                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-[11px] text-muted-foreground">
                                {task.brandName}
                                {(() => {
                                  if (task.clientId) {
                                    const c = signups.find((s) => s.id === task.clientId)
                                    return c ? ` · ${c.name}` : ""
                                  }
                                  if (task.leadId) {
                                    const l = leads.find((x) => x.id === task.leadId)
                                    return l ? ` · ${l.name}` : ""
                                  }
                                  return ""
                                })()}
                              </span>
                              {task.redFlaggedUserIds.length > 0 ? (
                                <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                                  <Flag className="size-2.5" />
                                  Flag
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                              <AvatarGroup people={assignees} max={2} />
                              <div className="flex shrink-0 items-center gap-2 text-[11px] whitespace-nowrap text-muted-foreground">
                                <span
                                  title={`${revs.length} revisions (${openRevisions} open)${redrawCount > 0 ? ` · ${redrawCount} Re-Draw` : ""}`}
                                  className={cn(
                                    "inline-flex items-center gap-0.5 tabular-nums",
                                    openRevisions > 0
                                      ? "font-medium text-amber-600 dark:text-amber-400"
                                      : ""
                                  )}
                                >
                                  <RotateCcw className="size-3 shrink-0" />
                                  <span>{revs.length}</span>
                                  {redrawCount > 0 ? (
                                    <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                      · {redrawCount} RD
                                    </span>
                                  ) : null}
                                  {openRevisions > 0 ? (
                                    <span
                                      className="size-1.5 rounded-full bg-amber-500 shrink-0"
                                      title={`${openRevisions} open revisions`}
                                    />
                                  ) : null}
                                </span>
                                <span
                                  title="Comments"
                                  className="inline-flex items-center gap-0.5 tabular-nums"
                                >
                                  <MessageSquare className="size-3 shrink-0" />
                                  {task.comments.length}
                                </span>
                                <span
                                  title="Attachments"
                                  className="inline-flex items-center gap-0.5 tabular-nums"
                                >
                                  <Paperclip className="size-3 shrink-0" />
                                  {task.evidenceFiles.length}
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-0.5 tabular-nums",
                                    overdue &&
                                      "font-semibold text-rose-600 dark:text-rose-400"
                                  )}
                                >
                                  <Clock className="size-3 shrink-0" />
                                  {task.dueDate.slice(5)}
                                </span>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : viewMode === "list" ? (
        <TaskGroupedList
          tasks={filteredTasks}
          users={users}
          todayIso={todayIso}
          canQuickAdd={permissions.canCreateTask}
          hasProjects={projects.length > 0}
          onSelectTask={openTask}
          onQuickAddTask={handleQuickAddTask}
        />
      ) : (
        <DataTable
          columns={columns}
          data={tableTasks}
          searchPlaceholder="Search tasks..."
          facetedFilters={facetedFilters}
          dateField="dueDate"
          dateRangeLabel="Deadline range"
          filterExtra={
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-8 gap-1.5 border-dashed",
                    activeExtraFilterCount > 0 &&
                      "border-solid border-primary/50"
                  )}
                >
                  <SlidersHorizontal className="size-3.5" />
                  <span>Filters</span>
                  {activeExtraFilterCount > 0 ? (
                    <>
                      <span className="mx-0.5 h-3.5 w-px bg-border" />
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1.5 font-normal"
                      >
                        {activeExtraFilterCount}
                      </Badge>
                    </>
                  ) : null}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[340px] sm:w-[400px] p-0">
                <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
                  <span className="text-xs font-semibold text-foreground">
                    Filter Tasks
                  </span>
                  {activeExtraFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={resetExtraTableFilters}
                      className="text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Clear all ({activeExtraFilterCount})
                    </button>
                  ) : null}
                </div>

                <div className="max-h-[65vh] space-y-4 overflow-y-auto p-3">
                  {/* User search */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      User
                    </div>
                    {tableUserIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {tableUserIds.map((uid) => {
                          const u = users.find((x) => x.id === uid)
                          return (
                            <Badge
                              key={uid}
                              variant="secondary"
                              className="gap-1 pr-1 text-[11px] font-normal"
                            >
                              {u?.name || uid}
                              <button
                                type="button"
                                onClick={() =>
                                  setTableUserIds((prev) =>
                                    prev.filter((id) => id !== uid)
                                  )
                                }
                                className="rounded-xs p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                                aria-label={`Remove ${u?.name || uid}`}
                              >
                                <X className="size-2.5" />
                              </button>
                            </Badge>
                          )
                        })}
                      </div>
                    ) : null}
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={userFilterQuery}
                        onChange={(e) => setUserFilterQuery(e.target.value)}
                        placeholder="Search users by name or email..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    {userFilterQuery.trim() ? (
                      <div className="max-h-32 space-y-0.5 overflow-y-auto rounded-md border border-border p-1">
                        {matchedFilterUsers.length === 0 ? (
                          <div className="px-2 py-2 text-center text-xs text-muted-foreground">
                            No users found.
                          </div>
                        ) : (
                          matchedFilterUsers.map((u) => {
                            const checked = tableUserIds.includes(u.id)
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() =>
                                  setTableUserIds((prev) =>
                                    checked
                                      ? prev.filter((id) => id !== u.id)
                                      : [...prev, u.id]
                                  )
                                }
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1 text-left text-xs hover:bg-muted cursor-pointer"
                              >
                                <span className="truncate font-medium">
                                  {u.name}
                                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                                    {u.role}
                                  </span>
                                </span>
                                {checked ? (
                                  <Check className="size-3.5 shrink-0 text-primary" />
                                ) : null}
                              </button>
                            )
                          })
                        )}
                      </div>
                    ) : null}
                  </div>

                  {/* Project search */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Project
                    </div>
                    {tableProjectIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {tableProjectIds.map((pid) => {
                          const p = projects.find((x) => x.id === pid)
                          return (
                            <Badge
                              key={pid}
                              variant="secondary"
                              className="gap-1 pr-1 text-[11px] font-normal"
                            >
                              {p?.name || pid}
                              <button
                                type="button"
                                onClick={() =>
                                  setTableProjectIds((prev) =>
                                    prev.filter((id) => id !== pid)
                                  )
                                }
                                className="rounded-xs p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                                aria-label={`Remove ${p?.name || pid}`}
                              >
                                <X className="size-2.5" />
                              </button>
                            </Badge>
                          )
                        })}
                      </div>
                    ) : null}
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={projectFilterQuery}
                        onChange={(e) => setProjectFilterQuery(e.target.value)}
                        placeholder="Search projects by name or brand..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    {projectFilterQuery.trim() ? (
                      <div className="max-h-32 space-y-0.5 overflow-y-auto rounded-md border border-border p-1">
                        {matchedFilterProjects.length === 0 ? (
                          <div className="px-2 py-2 text-center text-xs text-muted-foreground">
                            No projects found.
                          </div>
                        ) : (
                          matchedFilterProjects.map((p) => {
                            const checked = tableProjectIds.includes(p.id)
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() =>
                                  setTableProjectIds((prev) =>
                                    checked
                                      ? prev.filter((id) => id !== p.id)
                                      : [...prev, p.id]
                                  )
                                }
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1 text-left text-xs hover:bg-muted cursor-pointer"
                              >
                                <span className="truncate font-medium">
                                  {p.name}
                                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                                    {p.brandName}
                                  </span>
                                </span>
                                {checked ? (
                                  <Check className="size-3.5 shrink-0 text-primary" />
                                ) : null}
                              </button>
                            )
                          })
                        )}
                      </div>
                    ) : null}
                  </div>

                  {/* Brand search */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Brand
                    </div>
                    {tableBrandIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {tableBrandIds.map((bid) => {
                          const b = brands.find((x) => x.id === bid)
                          return (
                            <Badge
                              key={bid}
                              variant="secondary"
                              className="gap-1.5 pr-1 text-[11px] font-normal"
                            >
                              <span
                                className="size-1.5 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: b?.primaryColor || "#2563EB",
                                }}
                              />
                              <span>{b?.name || bid}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTableBrandIds((prev) =>
                                    prev.filter((id) => id !== bid)
                                  )
                                }
                                className="rounded-xs p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                                aria-label={`Remove ${b?.name || bid}`}
                              >
                                <X className="size-2.5" />
                              </button>
                            </Badge>
                          )
                        })}
                      </div>
                    ) : null}
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={brandFilterQuery}
                        onChange={(e) => setBrandFilterQuery(e.target.value)}
                        placeholder="Search brands..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    {brandFilterQuery.trim() ? (
                      <div className="max-h-32 space-y-0.5 overflow-y-auto rounded-md border border-border p-1">
                        {matchedFilterBrands.length === 0 ? (
                          <div className="px-2 py-2 text-center text-xs text-muted-foreground">
                            No brands found.
                          </div>
                        ) : (
                          matchedFilterBrands.map((b) => {
                            const checked = tableBrandIds.includes(b.id)
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() =>
                                  setTableBrandIds((prev) =>
                                    checked
                                      ? prev.filter((id) => id !== b.id)
                                      : [...prev, b.id]
                                  )
                                }
                                className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1 text-left text-xs hover:bg-muted cursor-pointer"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    className="size-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: b.primaryColor }}
                                  />
                                  <span className="truncate font-medium">
                                    {b.name}
                                  </span>
                                </span>
                                {checked ? (
                                  <Check className="size-3.5 shrink-0 text-primary" />
                                ) : null}
                              </button>
                            )
                          })
                        )}
                      </div>
                    ) : null}
                  </div>

                  {/* QA Status */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      QA Status
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          "QA Pass",
                          "QA Failed",
                          "Under QA Review",
                          "Not Reviewed",
                        ] as TaskQaStatus[]
                      ).map((status) => {
                        const checked = tableQaStatuses.includes(status)
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() =>
                              setTableQaStatuses((prev) =>
                                checked
                                  ? prev.filter((s) => s !== status)
                                  : [...prev, status]
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors cursor-pointer",
                              checked
                                ? "border-primary/60 bg-primary/10 font-medium text-primary"
                                : "border-border bg-background text-foreground hover:bg-muted"
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                QA_STATUS_META[status].dotClass
                              )}
                            />
                            <span>{status}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Priority */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Priority
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TASK_PRIORITIES.map((p) => {
                        const checked = tablePriorities.includes(p)
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() =>
                              setTablePriorities((prev) =>
                                checked
                                  ? prev.filter((x) => x !== p)
                                  : [...prev, p]
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors cursor-pointer",
                              checked
                                ? "border-primary/60 bg-primary/10 font-medium text-primary"
                                : "border-border bg-background text-foreground hover:bg-muted"
                            )}
                          >
                            <Flag
                              className={cn(
                                "size-3",
                                PRIORITY_META[p].flagClass
                              )}
                            />
                            <span>{p}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Conditions */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Conditions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHasRevisionOnly((prev) => !prev)}
                        aria-pressed={hasRevisionOnly}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors cursor-pointer",
                          hasRevisionOnly
                            ? "border-primary/60 bg-primary/10 font-medium text-primary"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {hasRevisionOnly ? (
                          <Check className="size-3" />
                        ) : null}
                        <span>Has revision</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNoTeamMembersOnly((prev) => !prev)}
                        aria-pressed={noTeamMembersOnly}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors cursor-pointer",
                          noTeamMembersOnly
                            ? "border-primary/60 bg-primary/10 font-medium text-primary"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {noTeamMembersOnly ? (
                          <Check className="size-3" />
                        ) : null}
                        <span>Has no team members</span>
                      </button>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          }
          hasExtraFilters={activeExtraFilterCount > 0}
          onResetExtraFilters={resetExtraTableFilters}
          exportModule="Tasks"
          onRowClick={(task) => openTask(task.id)}
        />
      )}

      {/* Shared ClickUp-Style Task Detail Panel */}
      <TaskDetailPanel
        taskId={activeTaskId}
        onClose={closeTask}
        onSelectTask={openTask}
        orderedTaskIds={orderedTaskIds}
      />

      {/* Create Task Sheet */}
      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent side="right" className="overflow-y-auto sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-3">
            <SheetTitle>Create Deliverable Task</SheetTitle>
            <SheetDescription>
              Assign a scoped task to an engineering or design specialist.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={createForm.handleSubmit(onCreateTask)}
            className="space-y-4 p-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="tsk-title">Task Title</Label>
              <Input
                id="tsk-title"
                placeholder="Implement mobile navigation"
                {...createForm.register("title")}
              />
              {createForm.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Project</Label>
              {projects.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                  <Link href="/projects" className="text-primary underline">
                    Create a project first
                  </Link>
                </div>
              ) : (
                <Controller
                  control={createForm.control}
                  name="projectId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.code} — {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
              {createForm.formState.errors.projectId ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.projectId.message}
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Controller
                  control={createForm.control}
                  name="priority"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TASK_PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assignee</Label>
                <Controller
                  control={createForm.control}
                  name="assigneeId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tsk-due">Due Date</Label>
                <Input
                  id="tsk-due"
                  type="date"
                  {...createForm.register("dueDate")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Client</Label>
                <Controller
                  control={createForm.control}
                  name="clientId"
                  render={({ field }) => (
                    <Select
                      value={field.value || "none"}
                      onValueChange={(val) => {
                        const chosen = val === "none" ? "" : val
                        field.onChange(chosen)
                        if (chosen) {
                          const su = signups.find((s) => s.id === chosen)
                          if (su?.leadId && !createForm.getValues("leadId")) {
                            createForm.setValue("leadId", su.leadId)
                          }
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="No client linked" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No client</SelectItem>
                        {signups.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Lead</Label>
                <Controller
                  control={createForm.control}
                  name="leadId"
                  render={({ field }) => (
                    <Select
                      value={field.value || "none"}
                      onValueChange={(val) => field.onChange(val === "none" ? "" : val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="No lead linked" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No lead</SelectItem>
                        {leads.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.name} ({l.company || l.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tsk-desc">Description</Label>
              <Textarea
                id="tsk-desc"
                rows={3}
                {...createForm.register("description")}
              />
            </div>
            <SheetFooter className="px-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={projects.length === 0}>
                Create Task
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete Task "${deleteTarget?.title}" (${deleteTarget?.code})?`}
        description="Are you sure you want to delete this task deliverable? All revisions, QA history, and comments will be removed."
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default function TasksPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-[540px] w-full rounded-xl" />
        </div>
      }
    >
      <TasksPageContent />
    </React.Suspense>
  )
}
