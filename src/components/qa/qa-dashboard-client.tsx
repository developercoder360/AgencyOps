"use client"

import * as React from "react"
import { format, startOfMonth, subDays } from "date-fns"
import type { DateRange } from "react-day-picker"
import type { ColumnDef } from "@tanstack/react-table"
import {
  CalendarIcon,
  CheckCircle2,
  ClipboardList,
  Clock,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react"
import { cn } from "cn"
import { useStore } from "@/lib/store"
import type { Task, TaskQaStatus } from "@/types"
import {
  AvatarGroup,
  KpiCard,
  PageHeader,
  StatusBadge,
} from "@/components/shared"
import {
  AreaChart,
  BarChart,
  DonutChart,
  ProgressBar,
} from "@/components/tremor"
import { DataTable, DataTableColumnHeader } from "@/components/data-table"
import {
  TaskDetailPanel,
  useTaskDeepLink,
} from "@/components/delivery/task-detail"
import {
  formatSingleDate,
  getEffectiveQaStatus,
  useClientNow,
} from "@/components/delivery/task-detail/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type DatePresetId = "all" | "7d" | "30d" | "90d" | "month" | "custom"

const DATE_PRESETS: { id: Exclude<DatePresetId, "custom">; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "month", label: "This Month" },
]

function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function parseIsoDate(iso: string): Date | null {
  if (!iso || iso.length < 10) return null
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function getTaskReferenceIsoDate(task: Task): string {
  const latestQaTs = task.qaHistory?.[0]?.timestamp
  const raw =
    task.createdAt ||
    task.startDate ||
    latestQaTs ||
    task.dueDate ||
    ""
  return raw ? raw.slice(0, 10) : ""
}

function hasUnresolvedRevisions(task: Task): boolean {
  if (task.status === "Re-Draw") return true
  return (task.revisions ?? []).some(
    (rev) => !rev.resolved && rev.status !== "approved" && rev.status !== "rejected"
  )
}

function getUnresolvedRevisionCount(task: Task): number {
  return (task.revisions ?? []).filter(
    (rev) => !rev.resolved && rev.status !== "approved" && rev.status !== "rejected"
  ).length
}

interface EnrichedQaTask {
  task: Task
  qaStatus: TaskQaStatus
  taskTypeLabel: string
  departmentName: string
  unresolvedRevCount: number
  latestFailReason: string
}

interface DepartmentRow {
  id: string
  department: string
  totalTasks: number
  noQa: number
  underQaReview: number
  qaPassed: number
  qaFailed: number
  passRate: number | null
}

export function QaDashboardClient() {
  const { tasks, projects, departments, teams, users, isLoaded } = useStore()
  const { activeTaskId, openTask, closeTask } = useTaskDeepLink()
  const nowMs = useClientNow()

  const [presetId, setPresetId] = React.useState<DatePresetId>("all")
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(
    undefined
  )
  const [activeTab, setActiveTab] = React.useState<string>("no-qa")

  const projectById = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  )
  const userById = React.useMemo(
    () => new Map(users.map((u) => [u.id, u])),
    [users]
  )
  const deptById = React.useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  )
  const deptByLowerName = React.useMemo(
    () => new Map(departments.map((d) => [d.name.trim().toLowerCase(), d])),
    [departments]
  )

  const resolveTaskDepartment = React.useCallback(
    (task: Task): { id: string; name: string } => {
      const project = projectById.get(task.projectId)
      const typeCandidate = (task.taskType || project?.category || "")
        .trim()
        .toLowerCase()

      if (typeCandidate) {
        const matchedTeam = teams.find((team) =>
          (team.types ?? []).some(
            (t) => t.trim().toLowerCase() === typeCandidate
          )
        )
        if (matchedTeam) {
          const dept =
            deptById.get(matchedTeam.departmentId) ||
            deptByLowerName.get(matchedTeam.department.trim().toLowerCase())
          if (dept) return { id: dept.id, name: dept.name }
          if (matchedTeam.department) {
            return {
              id: matchedTeam.departmentId || matchedTeam.department,
              name: matchedTeam.department,
            }
          }
        }
      }

      const candidateUserIds = [
        task.hodId,
        task.teamLeadId,
        ...(task.assigneeIds ?? []),
      ].filter((id): id is string => Boolean(id))

      for (const uid of candidateUserIds) {
        const user = userById.get(uid)
        if (user?.department) {
          const dept = deptByLowerName.get(user.department.trim().toLowerCase())
          if (dept) return { id: dept.id, name: dept.name }
          return { id: user.department, name: user.department }
        }
      }

      return { id: "__unassigned__", name: "Unassigned" }
    },
    [projectById, teams, deptById, deptByLowerName, userById]
  )

  const handlePresetChange = (value: string) => {
    const next = value as DatePresetId
    setPresetId(next)
    if (next === "all") {
      setDateRange(undefined)
      return
    }
    const anchor = nowMs ? new Date(nowMs) : new Date()
    if (next === "7d") {
      setDateRange({ from: subDays(anchor, 6), to: anchor })
    } else if (next === "30d") {
      setDateRange({ from: subDays(anchor, 29), to: anchor })
    } else if (next === "90d") {
      setDateRange({ from: subDays(anchor, 89), to: anchor })
    } else if (next === "month") {
      setDateRange({ from: startOfMonth(anchor), to: anchor })
    }
  }

  const handleResetDateFilter = () => {
    setPresetId("all")
    setDateRange(undefined)
  }

  // Filter tasks by selected date range
  const filteredTasks = React.useMemo<EnrichedQaTask[]>(() => {
    const fromIso = dateRange?.from ? toIsoDate(dateRange.from) : null
    const toIso = dateRange?.to ? toIsoDate(dateRange.to) : null

    return tasks
      .filter((task) => {
        if (!fromIso && !toIso) return true
        const refIso = getTaskReferenceIsoDate(task)
        if (!refIso) return false
        if (fromIso && refIso < fromIso) return false
        if (toIso && refIso > toIso) return false
        return true
      })
      .map((task) => {
        const project = projectById.get(task.projectId)
        const qaStatus = getEffectiveQaStatus(task)
        const taskTypeLabel =
          task.taskType?.trim() || project?.category || "Uncategorized"
        const dept = resolveTaskDepartment(task)
        const latestFail = (task.qaHistory ?? []).find(
          (ev) => ev.outcome === "Fail"
        )
        const latestFailReason = latestFail
          ? [latestFail.category, latestFail.reason].filter(Boolean).join(" — ")
          : ""

        return {
          task,
          qaStatus,
          taskTypeLabel,
          departmentName: dept.name,
          unresolvedRevCount: getUnresolvedRevisionCount(task),
          latestFailReason,
        }
      })
  }, [tasks, dateRange, projectById, resolveTaskDepartment])

  // Categorized task lists for KPIs, charts, and tabs
  const noQaTasks = React.useMemo(
    () => filteredTasks.filter((item) => item.qaStatus === "Not Reviewed"),
    [filteredTasks]
  )
  const underQaTasks = React.useMemo(
    () => filteredTasks.filter((item) => item.qaStatus === "Under QA Review"),
    [filteredTasks]
  )
  const qaFailedTasks = React.useMemo(
    () => filteredTasks.filter((item) => item.qaStatus === "QA Failed"),
    [filteredTasks]
  )
  const qaPassTasks = React.useMemo(
    () => filteredTasks.filter((item) => item.qaStatus === "QA Pass"),
    [filteredTasks]
  )
  const unresolvedRevisionTasks = React.useMemo(
    () => filteredTasks.filter((item) => hasUnresolvedRevisions(item.task)),
    [filteredTasks]
  )

  const totalCount = filteredTasks.length
  const reviewedCount = qaPassTasks.length + qaFailedTasks.length
  const passRate =
    reviewedCount > 0 ? (qaPassTasks.length / reviewedCount) * 100 : null
  const failRate =
    reviewedCount > 0 ? (qaFailedTasks.length / reviewedCount) * 100 : 0

  // Chart 1: QA Submission & Outcome Trend
  const trendData = React.useMemo(() => {
    if (filteredTasks.length === 0) return []

    const dated = filteredTasks
      .map((item) => ({
        item,
        iso: getTaskReferenceIsoDate(item.task),
      }))
      .filter((x) => Boolean(x.iso))

    if (dated.length === 0) return []

    const sortedIsos = dated.map((d) => d.iso).sort()
    const minDate = parseIsoDate(sortedIsos[0])
    const maxDate = parseIsoDate(sortedIsos[sortedIsos.length - 1])
    const spanDays =
      minDate && maxDate
        ? Math.round(
            (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)
          )
        : 0

    const granularity: "day" | "week" | "month" =
      spanDays > 90 ? "month" : spanDays > 21 ? "week" : "day"

    const buckets = new Map<
      string,
      {
        sortKey: string
        label: string
        "Total Tasks": number
        "Under QA Review": number
        "QA Pass": number
        "QA Failed": number
      }
    >()

    for (const { item, iso } of dated) {
      const parsed = parseIsoDate(iso)
      if (!parsed) continue

      let sortKey: string
      let label: string

      if (granularity === "month") {
        sortKey = iso.slice(0, 7)
        label = format(parsed, "MMM yyyy")
      } else if (granularity === "week") {
        const dayOfWeek = parsed.getDay()
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
        const weekStart = new Date(parsed)
        weekStart.setDate(parsed.getDate() + mondayOffset)
        sortKey = toIsoDate(weekStart)
        label = format(weekStart, "MMM d")
      } else {
        sortKey = iso.slice(0, 10)
        label = format(parsed, "MMM d")
      }

      const existing = buckets.get(sortKey) ?? {
        sortKey,
        label,
        "Total Tasks": 0,
        "Under QA Review": 0,
        "QA Pass": 0,
        "QA Failed": 0,
      }

      existing["Total Tasks"] += 1
      if (item.qaStatus === "Under QA Review") existing["Under QA Review"] += 1
      if (item.qaStatus === "QA Pass") existing["QA Pass"] += 1
      if (item.qaStatus === "QA Failed") existing["QA Failed"] += 1

      buckets.set(sortKey, existing)
    }

    return Array.from(buckets.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ label, ...counts }) => ({
        period: label,
        "Total Tasks": counts["Total Tasks"],
        "Under QA Review": counts["Under QA Review"],
        "QA Pass": counts["QA Pass"],
        "QA Failed": counts["QA Failed"],
      }))
  }, [filteredTasks])

  // Chart 2: Outcome Distribution
  const outcomeDistributionData = React.useMemo(
    () => [
      { name: "QA Pass", value: qaPassTasks.length },
      { name: "QA Failed", value: qaFailedTasks.length },
      { name: "Under QA Review", value: underQaTasks.length },
      { name: "Not Reviewed", value: noQaTasks.length },
    ],
    [
      qaPassTasks.length,
      qaFailedTasks.length,
      underQaTasks.length,
      noQaTasks.length,
    ]
  )

  // Chart 3: QA Failed by Task Type
  const failedByTaskTypeData = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of qaFailedTasks) {
      counts.set(item.taskTypeLabel, (counts.get(item.taskTypeLabel) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([taskType, count]) => ({
        taskType,
        "QA Failed": count,
      }))
      .sort((a, b) => b["QA Failed"] - a["QA Failed"])
  }, [qaFailedTasks])

  // Tab 6: Department Breakdown
  const departmentRows = React.useMemo<DepartmentRow[]>(() => {
    const map = new Map<string, DepartmentRow>()

    for (const dept of departments) {
      map.set(dept.id, {
        id: dept.id,
        department: dept.name,
        totalTasks: 0,
        noQa: 0,
        underQaReview: 0,
        qaPassed: 0,
        qaFailed: 0,
        passRate: null,
      })
    }

    for (const item of filteredTasks) {
      const dept = resolveTaskDepartment(item.task)
      const row = map.get(dept.id) ?? {
        id: dept.id,
        department: dept.name,
        totalTasks: 0,
        noQa: 0,
        underQaReview: 0,
        qaPassed: 0,
        qaFailed: 0,
        passRate: null,
      }
      row.totalTasks += 1
      if (item.qaStatus === "Not Reviewed") row.noQa += 1
      else if (item.qaStatus === "Under QA Review") row.underQaReview += 1
      else if (item.qaStatus === "QA Pass") row.qaPassed += 1
      else if (item.qaStatus === "QA Failed") row.qaFailed += 1
      map.set(dept.id, row)
    }

    return Array.from(map.values())
      .map((row) => {
        const reviewed = row.qaPassed + row.qaFailed
        return {
          ...row,
          passRate: reviewed > 0 ? (row.qaPassed / reviewed) * 100 : null,
        }
      })
      .sort((a, b) => {
        if (a.id === "__unassigned__") return 1
        if (b.id === "__unassigned__") return -1
        return b.totalTasks - a.totalTasks || a.department.localeCompare(b.department)
      })
  }, [departments, filteredTasks, resolveTaskDepartment])

  // Shared task table columns builder
  const buildTaskColumns = React.useCallback(
    (variant: "default" | "failed" | "revisions"): ColumnDef<EnrichedQaTask>[] => {
      const cols: ColumnDef<EnrichedQaTask>[] = [
        {
          id: "title",
          accessorFn: (row) => `${row.task.code} ${row.task.title}`,
          meta: { label: "Task" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Task" />
          ),
          cell: ({ row }) => {
            const { task } = row.original
            return (
              <div className="min-w-[200px] max-w-[320px]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openTask(task.id)}
                    className="font-mono text-[11px] font-semibold text-primary hover:underline cursor-pointer text-left"
                  >
                    {task.code}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openTask(task.id)}
                  className="block w-full truncate font-medium text-foreground hover:text-primary hover:underline cursor-pointer text-left"
                >
                  {task.title}
                </button>
              </div>
            )
          },
        },
        {
          id: "projectName",
          accessorFn: (row) => row.task.projectName,
          meta: { label: "Project" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Project" />
          ),
          cell: ({ row }) => (
            <span className="block max-w-[180px] truncate text-sm text-foreground">
              {row.original.task.projectName || "—"}
            </span>
          ),
        },
        {
          id: "taskType",
          accessorFn: (row) => row.taskTypeLabel,
          meta: { label: "Task Type" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Task Type" />
          ),
          cell: ({ row }) => (
            <Badge variant="outline" className="font-normal">
              {row.original.taskTypeLabel}
            </Badge>
          ),
        },
        {
          id: "department",
          accessorFn: (row) => row.departmentName,
          meta: { label: "Department" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Department" />
          ),
          cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
              {row.original.departmentName}
            </span>
          ),
        },
        {
          id: "status",
          accessorFn: (row) => row.task.status,
          meta: { label: "Status" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Status" />
          ),
          cell: ({ row }) => <StatusBadge status={row.original.task.status} />,
        },
        {
          id: "qaStatus",
          accessorFn: (row) => row.qaStatus,
          meta: { label: "QA Status" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="QA Status" />
          ),
          cell: ({ row }) => <StatusBadge status={row.original.qaStatus} />,
        },
      ]

      if (variant === "failed") {
        cols.push({
          id: "failReason",
          accessorFn: (row) => row.latestFailReason,
          meta: { label: "Failure Reason" },
          header: "Failure Reason",
          cell: ({ row }) => (
            <span
              className="block max-w-[240px] truncate text-xs text-rose-600 dark:text-rose-400"
              title={row.original.latestFailReason || "No reason recorded"}
            >
              {row.original.latestFailReason || "—"}
            </span>
          ),
        })
      }

      if (variant === "revisions") {
        cols.push({
          id: "revisions",
          accessorFn: (row) => row.unresolvedRevCount,
          meta: { label: "Open Revisions" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Open Revisions" />
          ),
          cell: ({ row }) => {
            const count = row.original.unresolvedRevCount
            return (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300"
              >
                {count > 0
                  ? `${count} unresolved`
                  : "Re-Draw status"}
              </Badge>
            )
          },
        })
      }

      cols.push(
        {
          id: "priority",
          accessorFn: (row) => row.task.priority,
          meta: { label: "Priority" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Priority" />
          ),
          cell: ({ row }) => (
            <StatusBadge status={row.original.task.priority} />
          ),
        },
        {
          id: "assignees",
          accessorFn: (row) =>
            (row.task.assigneeIds ?? [])
              .map((id) => userById.get(id)?.name ?? "")
              .join(", "),
          meta: { label: "Assignees" },
          header: "Assignees",
          cell: ({ row }) => {
            const people = (row.original.task.assigneeIds ?? [])
              .map((id) => userById.get(id))
              .filter((u): u is NonNullable<typeof u> => Boolean(u))
              .map((u) => ({
                id: u.id,
                name: u.name,
                avatarInitials: u.avatarInitials,
                avatarColor: u.avatarColor,
                role: u.designation || u.role,
              }))
            if (people.length === 0) {
              return <span className="text-xs text-muted-foreground">—</span>
            }
            return <AvatarGroup people={people} max={3} size="sm" />
          },
        },
        {
          id: "dueDate",
          accessorFn: (row) => row.task.dueDate || "",
          meta: { label: "Deadline" },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Deadline" />
          ),
          cell: ({ row }) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatSingleDate(row.original.task.dueDate) || "—"}
            </span>
          ),
        }
      )

      return cols
    },
    [userById, openTask]
  )

  const defaultTaskColumns = React.useMemo(
    () => buildTaskColumns("default"),
    [buildTaskColumns]
  )
  const failedTaskColumns = React.useMemo(
    () => buildTaskColumns("failed"),
    [buildTaskColumns]
  )
  const revisionTaskColumns = React.useMemo(
    () => buildTaskColumns("revisions"),
    [buildTaskColumns]
  )

  if (!isLoaded) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 w-full lg:col-span-2" />
          <Skeleton className="h-80 w-full" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <PageHeader
        title="QA Dashboard"
        description="Track quality assurance submissions, pass rates, failure patterns, and department performance."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={presetId} onValueChange={handlePresetChange}>
              <SelectTrigger className="h-9 w-[150px] bg-background">
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                {DATE_PRESETS.map((preset) => (
                  <SelectItem key={preset.id} value={preset.id}>
                    {preset.label}
                  </SelectItem>
                ))}
                {presetId === "custom" ? (
                  <SelectItem value="custom">Custom Range</SelectItem>
                ) : null}
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-9 justify-start text-left font-normal bg-background",
                    !dateRange?.from && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 size-4 text-muted-foreground" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <span className="tabular-nums">
                        {format(dateRange.from, "MMM d, yyyy")} –{" "}
                        {format(dateRange.to, "MMM d, yyyy")}
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        {format(dateRange.from, "MMM d, yyyy")}
                      </span>
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="range"
                  numberOfMonths={2}
                  selected={dateRange}
                  onSelect={(range) => {
                    setDateRange(range)
                    setPresetId(range?.from ? "custom" : "all")
                  }}
                />
              </PopoverContent>
            </Popover>

            {dateRange?.from ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 text-muted-foreground hover:text-foreground"
                onClick={handleResetDateFilter}
              >
                <X className="mr-1 size-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        }
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Tasks"
          value={totalCount.toLocaleString("en-US")}
          subtitle={`${reviewedCount} reviewed · ${noQaTasks.length} not reviewed`}
          icon={<ClipboardList className="size-4" />}
        />

        <KpiCard
          title="Under QA Review"
          value={underQaTasks.length.toLocaleString("en-US")}
          subtitle={
            totalCount > 0
              ? `${((underQaTasks.length / totalCount) * 100).toFixed(1)}% of total tasks`
              : "No tasks in range"
          }
          icon={<Clock className="size-4 text-violet-600 dark:text-violet-400" />}
        />

        <KpiCard
          title="QA Pass Rate"
          value={passRate !== null ? `${passRate.toFixed(1)}%` : "0.0%"}
          subtitle={
            reviewedCount > 0
              ? `${qaPassTasks.length} passed of ${reviewedCount} reviewed`
              : "No completed QA reviews yet"
          }
          icon={
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          }
          footer={
            <ProgressBar
              value={passRate ?? 0}
              color={
                passRate !== null && passRate >= 80
                  ? "emerald"
                  : passRate !== null && passRate >= 60
                    ? "amber"
                    : "rose"
              }
              className="mt-1"
            />
          }
        />

        <KpiCard
          title="QA Failed"
          value={qaFailedTasks.length.toLocaleString("en-US")}
          subtitle={
            reviewedCount > 0
              ? `${failRate.toFixed(1)}% failure rate · ${unresolvedRevisionTasks.length} unresolved revisions`
              : `${unresolvedRevisionTasks.length} unresolved revisions`
          }
          icon={<XCircle className="size-4 text-rose-600 dark:text-rose-400" />}
        />
      </div>

      {/* 3 Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Chart 1: QA Submission & Outcome Trend */}
        <Card className="lg:col-span-12">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              QA Submission &amp; Outcome Trend
            </CardTitle>
            <CardDescription>
              Volume of total tasks, tasks under QA review, QA passes, and QA
              failures over time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trendData.length > 0 ? (
              <AreaChart
                data={trendData}
                index="period"
                categories={[
                  "Total Tasks",
                  "Under QA Review",
                  "QA Pass",
                  "QA Failed",
                ]}
                colors={["blue", "violet", "emerald", "rose"]}
                heightClassName="h-72"
                yAxisWidth={36}
              />
            ) : (
              <div className="flex h-72 flex-col items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
                <ShieldCheck className="mb-2 size-8 text-muted-foreground/50" />
                No task data available in the selected date range.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chart 2: Outcome Distribution */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Outcome Distribution</CardTitle>
            <CardDescription>
              Breakdown of tasks by current QA status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {totalCount > 0 ? (
              <DonutChart
                data={outcomeDistributionData}
                index="name"
                category="value"
                colors={["emerald", "rose", "violet", "slate"]}
                label={`${totalCount} Tasks`}
                heightClassName="h-60"
              />
            ) : (
              <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
                No tasks to display.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chart 3: QA Failed by Task Type */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">QA Failed by Task Type</CardTitle>
            <CardDescription>
              Count of QA-failed tasks grouped by task type.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {failedByTaskTypeData.length > 0 ? (
              <BarChart
                data={failedByTaskTypeData}
                index="taskType"
                categories={["QA Failed"]}
                colors={["rose"]}
                heightClassName="h-60"
                yAxisWidth={36}
              />
            ) : (
              <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
                <CheckCircle2 className="mb-2 size-8 text-emerald-500/60" />
                No QA failures recorded in the selected date range.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 6 Tabs of Tables */}
      <Card>
        <CardContent className="pt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="overflow-x-auto pb-2">
              <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/70 p-1">
                <TabsTrigger value="no-qa" className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
                  <span>No QA</span>
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {noQaTasks.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="under-qa" className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
                  <span>Under QA Review</span>
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {underQaTasks.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="qa-failed" className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
                  <span>QA Failed</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "h-5 px-1.5 text-[11px] tabular-nums",
                      qaFailedTasks.length > 0 &&
                        "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                    )}
                  >
                    {qaFailedTasks.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger value="qa-pass" className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
                  <span>QA Pass</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "h-5 px-1.5 text-[11px] tabular-nums",
                      qaPassTasks.length > 0 &&
                        "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                    )}
                  >
                    {qaPassTasks.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger
                  value="unresolved-revisions"
                  className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <span>Unresolved Revisions</span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "h-5 px-1.5 text-[11px] tabular-nums",
                      unresolvedRevisionTasks.length > 0 &&
                        "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                    )}
                  >
                    {unresolvedRevisionTasks.length}
                  </Badge>
                </TabsTrigger>

                <TabsTrigger
                  value="department-breakdown"
                  className="gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <span>Department Breakdown</span>
                  <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
                    {departmentRows.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: No QA */}
            <TabsContent value="no-qa" className="mt-4">
              <DataTable
                columns={defaultTaskColumns}
                data={noQaTasks}
                searchPlaceholder="Search tasks without QA review..."
                emptyTitle="No unreviewed tasks"
                emptyDescription="All tasks in this date range have entered or completed QA review."
              />
            </TabsContent>

            {/* Tab 2: Under QA Review */}
            <TabsContent value="under-qa" className="mt-4">
              <DataTable
                columns={defaultTaskColumns}
                data={underQaTasks}
                searchPlaceholder="Search tasks under QA review..."
                emptyTitle="No tasks under QA review"
                emptyDescription="There are currently no tasks waiting in the QA review queue."
              />
            </TabsContent>

            {/* Tab 3: QA Failed */}
            <TabsContent value="qa-failed" className="mt-4">
              <DataTable
                columns={failedTaskColumns}
                data={qaFailedTasks}
                searchPlaceholder="Search QA failed tasks..."
                emptyTitle="No QA failed tasks"
                emptyDescription="No tasks failed QA in the selected date range."
              />
            </TabsContent>

            {/* Tab 4: QA Pass */}
            <TabsContent value="qa-pass" className="mt-4">
              <DataTable
                columns={defaultTaskColumns}
                data={qaPassTasks}
                searchPlaceholder="Search QA passed tasks..."
                emptyTitle="No QA passed tasks"
                emptyDescription="No tasks have passed QA in the selected date range."
              />
            </TabsContent>

            {/* Tab 5: Unresolved Revisions */}
            <TabsContent value="unresolved-revisions" className="mt-4">
              <DataTable
                columns={revisionTaskColumns}
                data={unresolvedRevisionTasks}
                searchPlaceholder="Search tasks with unresolved revisions..."
                emptyTitle="No unresolved revisions"
                emptyDescription="There are no tasks in revision / Re-Draw status for this date range."
              />
            </TabsContent>

            {/* Tab 6: Department Breakdown */}
            <TabsContent value="department-breakdown" className="mt-4">
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="font-semibold">Department</TableHead>
                      <TableHead className="text-right font-semibold">
                        Total Tasks
                      </TableHead>
                      <TableHead className="text-right font-semibold">
                        No QA
                      </TableHead>
                      <TableHead className="text-right font-semibold">
                        Under QA Review
                      </TableHead>
                      <TableHead className="text-right font-semibold">
                        QA Passed
                      </TableHead>
                      <TableHead className="text-right font-semibold">
                        QA Failed
                      </TableHead>
                      <TableHead className="min-w-[160px] text-right font-semibold">
                        Pass Rate
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {departmentRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-24 text-center text-sm text-muted-foreground"
                        >
                          No departments found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        {departmentRows.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium text-foreground">
                              {row.department}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {row.totalTasks}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                              {row.noQa}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              <span
                                className={cn(
                                  row.underQaReview > 0
                                    ? "font-medium text-violet-600 dark:text-violet-400"
                                    : "text-muted-foreground"
                                )}
                              >
                                {row.underQaReview}
                              </span>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              <span
                                className={cn(
                                  row.qaPassed > 0
                                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                                    : "text-muted-foreground"
                                )}
                              >
                                {row.qaPassed}
                              </span>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              <span
                                className={cn(
                                  row.qaFailed > 0
                                    ? "font-medium text-rose-600 dark:text-rose-400"
                                    : "text-muted-foreground"
                                )}
                              >
                                {row.qaFailed}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              {row.passRate !== null ? (
                                <div className="flex items-center justify-end gap-2.5">
                                  <div className="hidden w-20 sm:block">
                                    <ProgressBar
                                      value={row.passRate}
                                      color={
                                        row.passRate >= 80
                                          ? "emerald"
                                          : row.passRate >= 60
                                            ? "amber"
                                            : "rose"
                                      }
                                    />
                                  </div>
                                  <span
                                    className={cn(
                                      "w-12 text-right text-xs font-semibold tabular-nums",
                                      row.passRate >= 80
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : row.passRate >= 60
                                          ? "text-amber-600 dark:text-amber-400"
                                          : "text-rose-600 dark:text-rose-400"
                                    )}
                                  >
                                    {row.passRate.toFixed(1)}%
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-muted/40 font-semibold hover:bg-muted/40">
                          <TableCell>Total</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {totalCount}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {noQaTasks.length}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-violet-600 dark:text-violet-400">
                            {underQaTasks.length}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                            {qaPassTasks.length}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-rose-600 dark:text-rose-400">
                            {qaFailedTasks.length}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {passRate !== null ? `${passRate.toFixed(1)}%` : "—"}
                          </TableCell>
                        </TableRow>
                      </>
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Task detail drawer when clicking any task row */}
      <TaskDetailPanel
        taskId={activeTaskId}
        open={Boolean(activeTaskId)}
        onOpenChange={(open) => {
          if (!open) closeTask()
        }}
      />
    </div>
  )
}
