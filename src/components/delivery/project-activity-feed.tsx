"use client"

import * as React from "react"
import {
  Activity,
  CheckCircle2,
  Clock,
  FileText,
  History,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ActivityComment, Project, ProjectFile, Task } from "@/types"
import { cn } from "cn"
import {
  formatRelativeTimestamp,
  parseTimestampMs,
  useClientNow,
} from "./task-detail/types"

type ProjectActivityFilter = "all" | "tasks" | "qa" | "files" | "comments"

interface ProjectActivityItem {
  id: string
  category: Exclude<ProjectActivityFilter, "all">
  kind:
    | "task-event"
    | "task-status"
    | "qa-pass"
    | "qa-fail"
    | "revision"
    | "file"
    | "comment"
    | "project"
  title: string
  description: string
  actor?: string
  taskId?: string
  taskCode?: string
  badge?: string
  timestamp: string
  sortMs: number
}

interface ProjectActivityFeedProps {
  project: Project
  tasks: Task[]
  comments: ActivityComment[]
  files: ProjectFile[]
  onOpenTask?: (taskId: string) => void
}

export function ProjectActivityFeed({
  project,
  tasks,
  comments,
  files,
  onOpenTask,
}: ProjectActivityFeedProps) {
  const [filter, setFilter] = React.useState<ProjectActivityFilter>("all")
  const nowMs = useClientNow()

  const activities = React.useMemo<ProjectActivityItem[]>(() => {
    const items: ProjectActivityItem[] = []

    // Project kickoff / status baseline
    if (project.startDate) {
      items.push({
        id: `project-kickoff-${project.id}`,
        category: "tasks",
        kind: "project",
        title: `Project ${project.code} workspace active`,
        description: `Status: ${project.status} · Deadline ${project.deadline || "TBD"}`,
        timestamp: project.startDate,
        sortMs: parseTimestampMs(project.startDate),
      })
    }

    // Project-level files
    for (const file of files) {
      items.push({
        id: `proj-file-${file.id}`,
        category: "files",
        kind: "file",
        title: `File uploaded: ${file.name}`,
        description: `${file.size} · ${file.folder || "Project Files"}`,
        actor: file.uploadedBy,
        badge: file.folder || "Upload",
        timestamp: file.uploadedAt,
        sortMs: parseTimestampMs(file.uploadedAt),
      })
    }

    // Project-level comments (legacy / existing)
    for (const comment of comments) {
      items.push({
        id: `proj-comment-${comment.id}`,
        category: "comments",
        kind: "comment",
        title: "Project note",
        description: comment.content,
        actor: comment.authorName,
        timestamp: comment.createdAt,
        sortMs: parseTimestampMs(comment.createdAt),
      })
    }

    // All task-level activity across the project
    for (const task of tasks) {
      // Task activity events (status changes, assignments, updates, etc.)
      for (const ev of task.activity ?? []) {
        const isQa = ev.type === "qa"
        const detail =
          ev.fromValue && ev.toValue
            ? `${ev.action}: ${ev.fromValue} → ${ev.toValue}`
            : ev.toValue
              ? `${ev.action}: ${ev.toValue}`
              : ev.action

        items.push({
          id: `task-ev-${task.id}-${ev.id}`,
          category: isQa ? "qa" : "tasks",
          kind: isQa ? "qa-fail" : "task-event",
          title: detail,
          description: task.title,
          actor: ev.actorName,
          taskId: task.id,
          taskCode: task.code,
          timestamp: ev.timestamp,
          sortMs: parseTimestampMs(ev.timestamp),
        })
      }

      // If task has no activity entries yet, track its creation / current status
      if (!task.activity || task.activity.length === 0) {
        items.push({
          id: `task-created-${task.id}`,
          category: "tasks",
          kind: "task-status",
          title: `Task ${task.status === "Complete" ? "completed" : `in ${task.status}`}`,
          description: task.title,
          taskId: task.id,
          taskCode: task.code,
          badge: task.status,
          timestamp: task.completedAt || task.createdAt,
          sortMs: parseTimestampMs(task.completedAt || task.createdAt),
        })
      }

      // QA review events
      for (const qa of task.qaHistory ?? []) {
        items.push({
          id: `task-qa-${task.id}-${qa.id}`,
          category: "qa",
          kind: qa.outcome === "Pass" ? "qa-pass" : "qa-fail",
          title:
            qa.outcome === "Pass"
              ? "QA Review Passed"
              : `QA Review Failed${qa.category ? ` (${qa.category})` : ""}`,
          description: qa.reason || task.title,
          actor: qa.reviewerName,
          taskId: task.id,
          taskCode: task.code,
          badge: qa.outcome,
          timestamp: qa.timestamp,
          sortMs: parseTimestampMs(qa.timestamp),
        })
      }

      // Revisions & Re-Draws
      for (const rev of task.revisions ?? []) {
        items.push({
          id: `task-rev-${task.id}-${rev.id}`,
          category: "qa",
          kind: "revision",
          title: `${rev.type === "redraw" ? "Re-Draw" : "Revision"} #${rev.number}: ${rev.title}`,
          description: task.title,
          taskId: task.id,
          taskCode: task.code,
          badge: rev.status,
          timestamp: rev.createdAt,
          sortMs: parseTimestampMs(rev.createdAt),
        })
      }

      // Task comments
      for (const c of task.comments ?? []) {
        items.push({
          id: `task-comment-${task.id}-${c.id}`,
          category: "comments",
          kind: "comment",
          title: `Comment on ${task.code}`,
          description: c.content,
          actor: c.authorName,
          taskId: task.id,
          taskCode: task.code,
          timestamp: c.createdAt,
          sortMs: parseTimestampMs(c.createdAt),
        })
      }

      // Task evidence files
      for (const f of task.evidenceFiles ?? []) {
        items.push({
          id: `task-file-${task.id}-${f.id}`,
          category: "files",
          kind: "file",
          title: `Attachment added: ${f.name}`,
          description: `${f.size} · ${task.title}`,
          actor: f.uploadedBy,
          taskId: task.id,
          taskCode: task.code,
          timestamp: f.uploadedAt,
          sortMs: parseTimestampMs(f.uploadedAt),
        })
      }
    }

    // Most recent first
    return items.sort((a, b) => b.sortMs - a.sortMs)
  }, [project, tasks, comments, files])

  const counts = React.useMemo(() => {
    let tasksCount = 0
    let qaCount = 0
    let filesCount = 0
    let commentsCount = 0
    for (const item of activities) {
      if (item.category === "tasks") tasksCount++
      else if (item.category === "qa") qaCount++
      else if (item.category === "files") filesCount++
      else if (item.category === "comments") commentsCount++
    }
    return {
      all: activities.length,
      tasks: tasksCount,
      qa: qaCount,
      files: filesCount,
      comments: commentsCount,
    }
  }, [activities])

  const visibleItems = React.useMemo(() => {
    if (filter === "all") return activities
    return activities.filter((item) => item.category === filter)
  }, [activities, filter])

  function getIcon(kind: ProjectActivityItem["kind"]) {
    switch (kind) {
      case "qa-pass":
        return <CheckCircle2 className="size-3.5" />
      case "qa-fail":
        return <ShieldAlert className="size-3.5" />
      case "revision":
        return <RotateCcw className="size-3.5" />
      case "file":
        return <FileText className="size-3.5" />
      case "comment":
        return <MessageSquare className="size-3.5" />
      case "task-event":
      case "task-status":
        return <History className="size-3.5" />
      default:
        return <Activity className="size-3.5" />
    }
  }

  function getIconStyle(kind: ProjectActivityItem["kind"]) {
    switch (kind) {
      case "qa-pass":
        return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
      case "qa-fail":
        return "bg-rose-500/15 text-rose-600 dark:text-rose-400"
      case "revision":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400"
      case "file":
        return "bg-purple-500/15 text-purple-600 dark:text-purple-400"
      case "comment":
        return "bg-blue-500/15 text-blue-600 dark:text-blue-400"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-border/60 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">
            Project Activity
          </CardTitle>
          <Badge variant="outline" className="font-normal tabular-nums">
            {activities.length} events
          </Badge>
        </div>

        <div
          role="tablist"
          aria-label="Filter project activity"
          className="inline-flex flex-wrap items-center rounded-md border border-border bg-muted/40 p-0.5 text-[11px]"
        >
          {(
            [
              { id: "all", label: "All", count: counts.all },
              { id: "tasks", label: "Tasks", count: counts.tasks },
              { id: "qa", label: "QA & Revisions", count: counts.qa },
              { id: "files", label: "Files", count: counts.files },
              { id: "comments", label: "Comments", count: counts.comments },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded px-2 py-0.5 font-medium transition-colors cursor-pointer",
                filter === tab.id
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              <span className="ml-1 font-mono text-[10px] opacity-70">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {visibleItems.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center">
            <Clock className="mx-auto size-7 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No activity recorded yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Task updates, QA reviews, revisions, file uploads, and comments
              for {project.code} will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-border/70 bg-card p-3 transition-colors hover:bg-muted/30"
              >
                <div
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                    getIconStyle(item.kind)
                  )}
                >
                  {getIcon(item.kind)}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.actor ? (
                        <span className="text-xs font-semibold text-foreground">
                          {item.actor}
                        </span>
                      ) : null}
                      <span className="text-xs font-medium text-foreground/90">
                        {item.title}
                      </span>
                      {item.taskCode && item.taskId ? (
                        onOpenTask ? (
                          <button
                            type="button"
                            onClick={() => onOpenTask(item.taskId!)}
                            className="rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary transition-colors hover:bg-muted cursor-pointer"
                          >
                            {item.taskCode}
                          </button>
                        ) : (
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px]"
                          >
                            {item.taskCode}
                          </Badge>
                        )
                      ) : null}
                      {item.badge ? (
                        <Badge
                          variant="secondary"
                          className="text-[10px] capitalize"
                        >
                          {item.badge}
                        </Badge>
                      ) : null}
                    </div>

                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {formatRelativeTimestamp(item.timestamp, nowMs)}
                    </span>
                  </div>

                  {item.description ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
