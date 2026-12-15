"use client"

import { DatePicker } from "@/components/ui/date-picker"

import * as React from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  AlertCircle,
  CalendarDays,
  ChevronsUpDown,
  ExternalLink,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import {
  DataTable,
  DataTableColumnHeader,
  type FacetedFilterConfig,
} from "@/components/data-table"
import {
  getEntityInitials,
  getTodayIsoFromNow,
  useClientNow,
} from "@/components/delivery/task-detail"
import {
  AvatarGroup,
  ConfirmDeleteDialog,
  PageHeader,
  StatusBadge,
} from "@/components/shared"
import { ProgressBar } from "@/components/tremor"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { RichTextEditorSkeleton, isEmpty } from "@/components/rich-text"

const RichTextEditor = dynamic(
  () => import("@/components/rich-text").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <RichTextEditorSkeleton /> }
)
import { formatUsdEquivalent } from "@/lib/currency"
import { useStore } from "@/lib/store"
import { TEAM_AND_PROJECT_TYPES, type Project, type ProjectStatus, type Task } from "@/types"
import { cn } from "cn"

const PROJECT_STATUSES: ProjectStatus[] = [
  "Open",
  "Progress",
  "Re-Draw",
  "Complete",
  "Overdue",
]

const PROJECT_TYPES = [...TEAM_AND_PROJECT_TYPES]

const projectSchema = z.object({
  name: z.string().min(3, "Project name is required"),
  clientCompany: z.string().min(2, "Company name is required"),
  leadId: z.string().min(1, "Select a client"),
  projectTypes: z
    .array(z.string())
    .min(1, "Select at least one project type"),
  status: z.enum(["Open", "Progress", "Re-Draw", "Complete", "Overdue"]),
  startDate: z.string().min(8, "Start date is required"),
  deadline: z.string().min(8, "Deadline is required"),
  completedOn: z.string().optional(),
  description: z.string().optional(),
})

type ProjectFormValues = z.infer<typeof projectSchema>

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

function formatTimelineDate(value?: string | null): string {
  if (!value) return "—"
  const datePart = value.slice(0, 10)
  const parts = datePart.split("-")
  if (parts.length === 3) {
    const monthIdx = parseInt(parts[1], 10) - 1
    const day = parseInt(parts[2], 10)
    if (monthIdx >= 0 && monthIdx < 12 && !Number.isNaN(day)) {
      return `${MONTH_NAMES[monthIdx]} ${day}, ${parts[0]}`
    }
  }
  return datePart
}

interface TaskBreakdown {
  open: number
  complete: number
  progress: number
  overdue: number
  redraw: number
  revision: number
  totalTasks: number
  totalSegments: number
}

const EMPTY_BREAKDOWN: TaskBreakdown = {
  open: 0,
  complete: 0,
  progress: 0,
  overdue: 0,
  redraw: 0,
  revision: 0,
  totalTasks: 0,
  totalSegments: 0,
}

function computeTaskBreakdown(
  projectTasks: Task[],
  todayIso: string
): TaskBreakdown {
  let open = 0
  let complete = 0
  let progress = 0
  let overdue = 0
  let redraw = 0
  let revision = 0

  for (const t of projectTasks) {
    if (t.status === "Open") open += 1
    else if (t.status === "Complete") complete += 1
    else if (t.status === "Re-Draw") redraw += 1
    else progress += 1

    if (t.status !== "Complete" && t.dueDate < todayIso) {
      overdue += 1
    }

    if (
      t.status !== "Complete" &&
      t.revisions?.some(
        (r) =>
          r.type === "revision" &&
          r.status !== "approved" &&
          r.status !== "rejected"
      )
    ) {
      revision += 1
    }
  }

  return {
    open,
    complete,
    progress,
    overdue,
    redraw,
    revision,
    totalTasks: projectTasks.length,
    totalSegments: open + complete + progress + overdue + redraw + revision,
  }
}

const BREAKDOWN_STAGES: Array<{
  key: keyof Pick<
    TaskBreakdown,
    "open" | "complete" | "progress" | "overdue" | "redraw" | "revision"
  >
  label: string
  dotClass: string
  barClass: string
}> = [
  {
    key: "open",
    label: "Open",
    dotClass: "bg-slate-300",
    barClass: "bg-slate-300 dark:bg-slate-600",
  },
  {
    key: "complete",
    label: "Complete",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
  },
  {
    key: "progress",
    label: "Progress",
    dotClass: "bg-blue-500",
    barClass: "bg-blue-500",
  },
  {
    key: "overdue",
    label: "Overdue",
    dotClass: "bg-red-500",
    barClass: "bg-red-500",
  },
  {
    key: "redraw",
    label: "Re-Draw",
    dotClass: "bg-amber-400",
    barClass: "bg-amber-400",
  },
  {
    key: "revision",
    label: "Revision",
    dotClass: "bg-orange-500",
    barClass: "bg-orange-500",
  },
]

const BAR_SEGMENT_ORDER: Array<
  keyof Pick<
    TaskBreakdown,
    "complete" | "progress" | "overdue" | "redraw" | "revision" | "open"
  >
> = ["complete", "progress", "overdue", "redraw", "revision", "open"]

function ProjectStageProgressBar({
  breakdown,
}: {
  breakdown: TaskBreakdown
}) {
  const { totalTasks, totalSegments } = breakdown

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="flex h-2 w-28 cursor-pointer overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Project task stage breakdown"
            aria-valuenow={
              totalSegments > 0
                ? Math.round((breakdown.complete / totalSegments) * 100)
                : 0
            }
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {totalSegments > 0
              ? BAR_SEGMENT_ORDER.map((stageKey) => {
                  const count = breakdown[stageKey]
                  if (count <= 0) return null
                  const stage = BREAKDOWN_STAGES.find((s) => s.key === stageKey)
                  const widthPct = (count / totalSegments) * 100
                  return (
                    <div
                      key={stageKey}
                      className={cn("h-full transition-all", stage?.barClass)}
                      style={{ width: `${widthPct}%` }}
                    />
                  )
                })
              : null}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="start"
          sideOffset={6}
          className="w-56 flex-col items-stretch gap-0 rounded-lg border border-slate-700/80 bg-slate-900 p-3 text-xs text-slate-100 shadow-xl [&>svg]:bg-slate-900 [&>svg]:fill-slate-900"
        >
          <div className="border-b border-slate-700/80 pb-2 text-[13px] font-semibold text-white">
            Task Breakdown
          </div>
          <div className="space-y-1.5 py-2">
            {BREAKDOWN_STAGES.map((stage) => {
              const count = breakdown[stage.key]
              const pct =
                totalSegments > 0
                  ? Math.round((count / totalSegments) * 100)
                  : 0
              return (
                <div
                  key={stage.key}
                  className="flex items-center justify-between gap-4"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <span
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        stage.dotClass
                      )}
                    />
                    <span>{stage.label}:</span>
                  </span>
                  <span className="font-medium tabular-nums text-slate-100">
                    {count} ({pct}%)
                  </span>
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-between border-t border-slate-700/80 pt-2 font-semibold text-white">
            <span>Total Tasks:</span>
            <span className="tabular-nums">{totalTasks}</span>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function isDeadlineOverdue(project: Project, todayIso: string): boolean {
  return (
    project.status === "Overdue" ||
    (project.status !== "Complete" && project.deadline < todayIso)
  )
}

export default function ProjectsPage() {
  const {
    projects,
    tasks,
    brands,
    leads,
    users,
    createProject,
    updateProject,
    deleteProject,
    checkProjectDeletion,
  } = useStore()

  const nowMs = useClientNow()
  const todayIso = getTodayIsoFromNow(nowMs)

  const breakdownByProject = React.useMemo(() => {
    const grouped = new Map<string, Task[]>()
    for (const t of tasks) {
      const list = grouped.get(t.projectId)
      if (list) list.push(t)
      else grouped.set(t.projectId, [t])
    }
    const map = new Map<string, TaskBreakdown>()
    for (const p of projects) {
      map.set(p.id, computeTaskBreakdown(grouped.get(p.id) ?? [], todayIso))
    }
    return map
  }, [projects, tasks, todayIso])

  const [viewMode, setViewMode] = React.useState<"list" | "card">("list")
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [editingProject, setEditingProject] = React.useState<Project | null>(
    null
  )
  const [typesPopoverOpen, setTypesPopoverOpen] = React.useState(false)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<Project | null>(null)
  const [deleteWarning, setDeleteWarning] = React.useState<string | undefined>()

  const promptDelete = React.useCallback(
    (project: Project) => {
      const check = checkProjectDeletion(project.id)
      setDeleteWarning(check.warningMessage)
      setDeleteTarget(project)
    },
    [checkProjectDeletion]
  )

  function handleConfirmDelete() {
    if (!deleteTarget) return
    const res = deleteProject(deleteTarget.id)
    if (!res.allowed) {
      toast.error(res.reason || "Failed to delete project.")
    } else {
      toast.success(`Removed project ${deleteTarget.code}`)
    }
    setDeleteTarget(null)
  }

  const todayStr = React.useMemo(() => new Date().toISOString().slice(0, 10), [])

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      clientCompany: leads[0]?.company ?? "",
      leadId: leads[0]?.id ?? "",
      projectTypes: [PROJECT_TYPES[0]],
      status: "Open",
      startDate: todayStr,
      deadline: "2026-12-05",
      completedOn: "",
      description: "",
    },
  })

  const openCreate = React.useCallback(() => {
    setEditingProject(null)
    const defaultLead = leads[0]
    form.reset({
      name: "",
      clientCompany: defaultLead?.company ?? "",
      leadId: defaultLead?.id ?? "",
      projectTypes: [PROJECT_TYPES[0]],
      status: "Open",
      startDate: new Date().toISOString().slice(0, 10),
      deadline: "2026-12-05",
      completedOn: "",
      description: "",
    })
    setCreateOpen(true)
  }, [form, leads])

  const filteredForCards = React.useMemo(
    () =>
      statusFilter === "all"
        ? projects
        : projects.filter((p) => p.status === statusFilter),
    [projects, statusFilter]
  )

  const openEdit = React.useCallback(
    (prj: Project) => {
      setEditingProject(prj)
      const matchedLead =
        leads.find((l) => l.id === prj.leadId) ??
        leads.find((l) => l.name === prj.clientName)
      const existingTypes =
        prj.projectTypes && prj.projectTypes.length > 0
          ? prj.projectTypes
          : prj.category
            ? [prj.category]
            : [PROJECT_TYPES[0]]
      form.reset({
        name: prj.name,
        clientCompany: prj.clientCompany,
        leadId: matchedLead?.id ?? "",
        projectTypes: existingTypes,
        status: prj.status,
        startDate: prj.startDate,
        deadline: prj.deadline,
        completedOn: prj.completedOn ?? "",
        description: prj.description,
      })
      setCreateOpen(true)
    },
    [form, leads]
  )

  function onSubmitProject(values: ProjectFormValues) {
    const selectedLead = leads.find((l) => l.id === values.leadId)
    const clientName = selectedLead?.name ?? editingProject?.clientName ?? "Client"
    const resolvedBrand =
      (selectedLead
        ? brands.find((b) => b.id === selectedLead.brandId)
        : undefined) ??
      brands.find((b) => b.id === editingProject?.brandId) ??
      brands[0]
    const brandId = selectedLead?.brandId ?? resolvedBrand?.id ?? ""
    const brandName = selectedLead?.brandName ?? resolvedBrand?.name ?? "Primary Brand"
    const completedOn = values.completedOn?.trim() || undefined
    const primaryCategory =
      (values.projectTypes[0] as Project["category"]) ||
      editingProject?.category ||
      "Web Design"

    if (editingProject) {
      updateProject(editingProject.id, {
        name: values.name,
        clientName,
        clientCompany: values.clientCompany,
        leadId: values.leadId,
        brandId,
        brandName,
        category: primaryCategory,
        projectTypes: values.projectTypes,
        status: values.status,
        startDate: values.startDate,
        deadline: values.deadline,
        completedOn,
        progress:
          values.status === "Complete" || Boolean(completedOn)
            ? 100
            : editingProject.progress,
        description:
          values.description && !isEmpty(values.description)
            ? values.description
            : `Delivery for ${values.clientCompany}.`,
      })
      toast.success(`Updated project ${editingProject.code}`)
    } else {
      const code = `PRJ-${String(projects.length + 351).padStart(4, "0")}`

      const created = createProject({
        code,
        name: values.name,
        clientName,
        clientCompany: values.clientCompany,
        leadId: values.leadId,
        brandId,
        brandName,
        category: primaryCategory,
        projectTypes: values.projectTypes,
        status: values.status,
        priority: "Regular",
        budget: 0,
        currency: "USD",
        progress: values.status === "Complete" || Boolean(completedOn) ? 100 : 0,
        startDate: values.startDate,
        deadline: values.deadline,
        completedOn,
        managerId: users[0]?.id ?? "usr-admin",
        memberIds: users.slice(0, 3).map((u) => u.id),
        description:
          values.description && !isEmpty(values.description)
            ? values.description
            : `Delivery for ${values.clientCompany}.`,
        files: [],
        comments: [],
      })
      toast.success(`Created project ${created.code}`)
    }
    form.reset()
    setEditingProject(null)
    setCreateOpen(false)
  }

  const columns = React.useMemo<ColumnDef<Project>[]>(
    () => [
      {
        accessorKey: "code",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Code" />
        ),
        cell: ({ row }) => (
          <Link
            href={`/projects/${row.original.id}`}
            className="font-mono text-xs font-semibold text-primary hover:underline"
          >
            {row.original.code}
          </Link>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Project & Client" />
        ),
        cell: ({ row }) => {
          const brand = brands.find(
            (b) =>
              b.id === row.original.brandId || b.name === row.original.brandName
          )
          return (
            <div className="min-w-[220px] max-w-[300px]">
              <Link
                href={`/projects/${row.original.id}`}
                title={row.original.name}
                className="line-clamp-2 font-medium text-foreground hover:text-primary hover:underline"
              >
                {row.original.name}
              </Link>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                {brand?.logoUrl ? (
                  <Image
                    src={brand.logoUrl}
                    alt={row.original.brandName}
                    width={16}
                    height={16}
                    unoptimized
                    title={row.original.brandName}
                    className="size-4 shrink-0 rounded-sm border border-border object-cover"
                  />
                ) : (
                  <span
                    className="flex size-4 shrink-0 items-center justify-center rounded-sm text-[8px] font-bold text-white"
                    style={{
                      backgroundColor: brand?.primaryColor || "#2563EB",
                    }}
                    title={row.original.brandName}
                  >
                    {brand?.logoText ||
                      getEntityInitials(row.original.brandName, 2)}
                  </span>
                )}
                <span className="truncate">
                  {row.original.clientName} • {row.original.category}
                </span>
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
        id: "members",
        header: "Members",
        cell: ({ row }) => {
          const team = users.filter((u) =>
            row.original.memberIds.includes(u.id)
          )
          return team.length > 0 ? (
            <AvatarGroup people={team} max={3} />
          ) : (
            <span className="text-xs text-muted-foreground">Unassigned</span>
          )
        },
      },
      {
        accessorKey: "progress",
        header: "Progress",
        cell: ({ row }) => (
          <ProjectStageProgressBar
            breakdown={
              breakdownByProject.get(row.original.id) ?? EMPTY_BREAKDOWN
            }
          />
        ),
      },
      {
        accessorKey: "deadline",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Timeline" />
        ),
        cell: ({ row }) => {
          const overdue = isDeadlineOverdue(row.original, todayIso)
          const isComplete = row.original.status === "Complete"
          const endDate =
            isComplete && row.original.completedOn
              ? row.original.completedOn
              : row.original.deadline
          return (
            <div className="whitespace-nowrap text-xs leading-tight tabular-nums">
              <div className="text-[11px] text-muted-foreground">
                Start: {formatTimelineDate(row.original.startDate)}
              </div>
              <div
                className={cn(
                  "mt-0.5 inline-flex items-center gap-1 font-medium",
                  overdue
                    ? "font-semibold text-rose-600 dark:text-rose-400"
                    : isComplete
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-foreground"
                )}
              >
                {overdue ? <AlertCircle className="size-3 shrink-0" /> : null}
                <span>
                  {isComplete ? "Done" : "Due"}: {formatTimelineDate(endDate)}
                </span>
              </div>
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
            <Button asChild variant="ghost" size="xs" className="gap-1">
              <Link href={`/projects/${row.original.id}`}>
                Open
                <ExternalLink className="size-3" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => openEdit(row.original)}
              title="Edit project"
              aria-label="Edit project"
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => promptDelete(row.original)}
              title="Delete project"
              className="text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [brands, users, breakdownByProject, todayIso, openEdit, promptDelete]
  )

  const facetedFilters = React.useMemo<FacetedFilterConfig[]>(
    () => [
      {
        columnId: "status",
        title: "Status",
        options: PROJECT_STATUSES.map((s) => ({ label: s, value: s })),
      },
    ],
    []
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Projects"
        description="Client creative and technical deliverable workspaces with real-time tasks, revisions, files, and chats."
        badge={<Badge variant="secondary">{projects.length} active</Badge>}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border p-0.5">
              <Button
                type="button"
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon-xs"
                onClick={() => setViewMode("list")}
                aria-label="List view"
              >
                <List className="size-4" />
              </Button>
              <Button
                type="button"
                variant={viewMode === "card" ? "secondary" : "ghost"}
                size="icon-xs"
                onClick={() => setViewMode("card")}
                aria-label="Card view"
              >
                <LayoutGrid className="size-4" />
              </Button>
            </div>
            <Button
              type="button"
              onClick={openCreate}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              New Project
            </Button>
          </div>
        }
      />

      {viewMode === "list" ? (
        <DataTable
          columns={columns}
          data={projects}
          searchPlaceholder="Search projects by title, client, category..."
          facetedFilters={facetedFilters}
          dateField="deadline"
          exportModule="Projects"
        />
      ) : (
        <div className="space-y-4">
          {/* Card View Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant={statusFilter === "all" ? "default" : "outline"}
              onClick={() => setStatusFilter("all")}
            >
              All ({projects.length})
            </Button>
            {PROJECT_STATUSES.map((st) => {
              const count = projects.filter((p) => p.status === st).length
              return (
                <Button
                  key={st}
                  type="button"
                  size="xs"
                  variant={statusFilter === st ? "default" : "outline"}
                  onClick={() => setStatusFilter(st)}
                >
                  {st} ({count})
                </Button>
              )
            })}
          </div>

          {filteredForCards.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              No projects found. Click &quot;New Project&quot; to begin delivery.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredForCards.map((prj) => {
                const assignedUsers = users.filter((u) =>
                  prj.memberIds.includes(u.id)
                )
                const overdue = isDeadlineOverdue(prj, todayIso)
                return (
                  <Card
                    key={prj.id}
                    className="flex flex-col justify-between transition-colors hover:border-primary/50"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {prj.code}
                          </Badge>
                          <CardTitle className="mt-1.5 line-clamp-1 text-base">
                            <Link
                              href={`/projects/${prj.id}`}
                              className="hover:text-primary hover:underline"
                            >
                              {prj.name}
                            </Link>
                          </CardTitle>
                          <CardDescription className="line-clamp-1">
                            {prj.clientCompany} • {prj.category}
                          </CardDescription>
                        </div>
                        <StatusBadge status={prj.status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 pb-3 text-xs">
                      <div>
                        <div className="mb-1 flex justify-between text-muted-foreground">
                          <span>Progress</span>
                          <span className="font-medium text-foreground">
                            {prj.progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={prj.progress}
                          color={
                            prj.status === "Complete"
                              ? "emerald"
                              : prj.status === "Overdue"
                                ? "rose"
                                : "blue"
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatUsdEquivalent(prj.budget, prj.currency)}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-mono tabular-nums",
                            overdue
                              ? "font-semibold text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          )}
                        >
                          <CalendarDays className="size-3.5" />
                          {prj.deadline}
                        </span>
                      </div>
                    </CardContent>
                    <CardFooter className="flex items-center justify-between border-t border-border pt-3">
                      <AvatarGroup people={assignedUsers} max={3} />
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => openEdit(prj)}
                          title="Edit project"
                          aria-label="Edit project"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => promptDelete(prj)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                        <Button asChild variant="outline" size="xs">
                          <Link href={`/projects/${prj.id}`}>
                            Details
                            <ExternalLink className="ml-1 size-3" />
                          </Link>
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Project Sheet */}
      <Sheet
        open={createOpen}
        onOpenChange={(next) => {
          setCreateOpen(next)
          if (!next) setEditingProject(null)
        }}
      >
        <SheetContent side="right" className="overflow-y-auto sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-3">
            <SheetTitle>
              {editingProject ? "Edit Project" : "Create Project"}
            </SheetTitle>
            <SheetDescription>
              {editingProject
                ? `Update workspace details for ${editingProject.code}.`
                : "Kick off a new client deliverable workspace."}
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={form.handleSubmit(onSubmitProject)}
            className="space-y-4 p-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="prj-name">Project Name</Label>
              <Input
                id="prj-name"
                placeholder="Brand Replatforming"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="prj-company">Company Name</Label>
                <Input
                  id="prj-company"
                  placeholder="Acme Inc"
                  {...form.register("clientCompany")}
                />
                {form.formState.errors.clientCompany ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.clientCompany.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Client</Label>
                {leads.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                    <Link href="/leads" className="text-primary underline">
                      Add a client first
                    </Link>
                  </div>
                ) : (
                  <Controller
                    control={form.control}
                    name="leadId"
                    render={({ field }) => {
                      const selectedLead = leads.find((l) => l.id === field.value)
                      return (
                        <div className="space-y-1">
                          <Select
                            value={field.value}
                            onValueChange={(val) => {
                              field.onChange(val)
                              const lead = leads.find((l) => l.id === val)
                              if (lead?.company && !form.getValues("clientCompany")) {
                                form.setValue("clientCompany", lead.company)
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select client" />
                            </SelectTrigger>
                            <SelectContent>
                              {leads.map((l) => (
                                <SelectItem key={l.id} value={l.id}>
                                  {l.name} ({l.brandName})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {selectedLead ? (
                            <p className="text-[11px] text-muted-foreground">
                              Brand: <span className="font-medium text-foreground">{selectedLead.brandName}</span>
                            </p>
                          ) : null}
                        </div>
                      )
                    }}
                  />
                )}
                {form.formState.errors.leadId ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.leadId.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Project Type (1 or more required)</Label>
              <Controller
                control={form.control}
                name="projectTypes"
                render={({ field }) => {
                  function toggleType(typeName: string) {
                    const exists = field.value.includes(typeName)
                    const next = exists
                      ? field.value.filter((t) => t !== typeName)
                      : [...field.value, typeName]
                    field.onChange(next)
                  }

                  return (
                    <div className="space-y-2">
                      <Popover
                        open={typesPopoverOpen}
                        onOpenChange={setTypesPopoverOpen}
                      >
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={typesPopoverOpen}
                            className="w-full justify-between font-normal"
                          >
                            <span className="truncate">
                              {field.value.length === 0
                                ? "Select project type(s)..."
                                : `${field.value.length} selected`}
                            </span>
                            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="start" className="w-80 p-0">
                          <Command>
                            <CommandInput placeholder="Search project types..." />
                            <CommandList>
                              <CommandEmpty>No type found.</CommandEmpty>
                              <CommandGroup>
                                {PROJECT_TYPES.map((typeName) => {
                                  const checked = field.value.includes(typeName)
                                  return (
                                    <CommandItem
                                      key={typeName}
                                      value={typeName}
                                      onSelect={() => toggleType(typeName)}
                                    >
                                      <Checkbox
                                        checked={checked}
                                        className="pointer-events-none"
                                      />
                                      <span className="text-sm">{typeName}</span>
                                    </CommandItem>
                                  )
                                })}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                      {field.value.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {field.value.map((typeName) => (
                            <Badge
                              key={typeName}
                              variant="secondary"
                              className="gap-1 pr-1"
                            >
                              <span>{typeName}</span>
                              <button
                                type="button"
                                onClick={() => toggleType(typeName)}
                                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                title={`Remove ${typeName}`}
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
              {form.formState.errors.projectTypes ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.projectTypes.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROJECT_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prj-completed-on">Completed On</Label>
                <Controller
                  control={form.control}
                  name="completedOn"
                  render={({ field }) => (
                    <DatePicker
                      id="prj-completed-on"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      placeholder="Select completion date"
                    />
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="prj-start">Start Date</Label>
                <Controller
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <DatePicker
                      id="prj-start"
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prj-deadline">Deadline</Label>
                <Controller
                  control={form.control}
                  name="deadline"
                  render={({ field }) => (
                    <DatePicker
                      id="prj-deadline"
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prj-desc">Description</Label>
              <Controller
                control={form.control}
                name="description"
                render={({ field }) => (
                  <RichTextEditor
                    id="prj-desc"
                    value={field.value ?? ""}
                    onChange={(out) => field.onChange(String(out))}
                    format="html"
                    variant="full"
                    minHeight="120px"
                    maxHeight="240px"
                    placeholder="Project scope and deliverables..."
                    ariaLabel="Project description"
                  />
                )}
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
              <Button type="submit" disabled={leads.length === 0}>
                {editingProject ? "Save Changes" : "Create Project"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete Project "${deleteTarget?.name}" (${deleteTarget?.code})?`}
        description="Are you sure you want to delete this project workspace?"
        warningMessage={deleteWarning}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
