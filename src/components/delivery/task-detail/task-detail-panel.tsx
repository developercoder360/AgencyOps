"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  AlertTriangle,
  ClipboardList,
  Flag,
  FolderInput,
  PauseCircle,
} from "lucide-react"
import { ConfirmDeleteDialog } from "@/components/shared"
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
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { ALL_TASK_PERMISSIONS, CURRENT_USER } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type {
  AttachmentFile,
  TaskPriority,
  TaskStatus,
} from "@/types"
import { cn } from "cn"
import { TaskActivitySidebar } from "./task-activity-sidebar"
import { TaskAttachments } from "./task-attachments"
import { TaskDescriptionEditor } from "./task-description-editor"
import { TaskHeader } from "./task-header"
import { TaskPropertiesGrid } from "./task-properties-grid"
import { TaskRevisions } from "./task-revisions"
import { TaskWorkflowBar } from "./task-workflow-bar"
import {
  getEffectiveQaStatus,
  getNowLocalIsoWithTimezone,
  getTodayIsoFromNow,
  useClientNow,
} from "./types"

export interface TaskDetailPanelProps {
  taskId: string | null
  onClose: () => void
  onSelectTask?: (taskId: string) => void
  orderedTaskIds?: string[]
}

export function TaskDetailPanel({
  taskId,
  onClose,
  onSelectTask,
  orderedTaskIds: _orderedTaskIds = [],
}: TaskDetailPanelProps) {
  const permissions = ALL_TASK_PERMISSIONS
  const persona = CURRENT_USER

  const {
    isLoaded,
    tasks,
    projects,
    users,
    signups,
    leads,
    getTaskById,
    updateTask,
    deleteTask,
    duplicateTask,
    moveTaskToProject,
    addRevision,
    updateRevision,
    setRevisionStatus,
    removeRevision,
    addRevisionFiles,
    addTaskComment,
    editTaskComment,
    deleteTaskComment,
    toggleCommentResolved,
    addTaskEvidence,
    removeTaskEvidence,
    toggleTaskWatcher,
    recordQAReview,
    setTaskOnHold,
  } = useStore()

  const [closingTaskId, setClosingTaskId] = React.useState<string | null>(null)
  if (!taskId && closingTaskId !== null) {
    setClosingTaskId(null)
  }

  const open = Boolean(taskId) && taskId !== closingTaskId
  const task = taskId ? getTaskById(taskId) : undefined
  const nowMs = useClientNow()
  const todayIso = getTodayIsoFromNow(nowMs)

  // Container UI states
  const [isExpanded, setIsExpanded] = React.useState(false)
  const [mobileTab, setMobileTab] = React.useState<"details" | "activity">(
    "details"
  )
  const [editingTitle, setEditingTitle] = React.useState(false)
  const [titleDraft, setTitleDraft] = React.useState("")
  const [holdDialogOpen, setHoldDialogOpen] = React.useState(false)
  const [moveDialogOpen, setMoveDialogOpen] = React.useState(false)
  const [moveTargetProjectId, setMoveTargetProjectId] = React.useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)

  function handleClose() {
    setEditingTitle(false)
    if (taskId) setClosingTaskId(taskId)
    onClose()
  }



  const currentActorUser = React.useMemo(
    () => users.find((u) => u.name === persona.name) ?? users[0],
    [users, persona.name]
  )
  const actorId = currentActorUser?.id ?? "usr-admin"
  const actorName = persona.name

  const watchers = task?.watchers ?? []
  const isWatching = watchers.includes(actorId)

  // Handlers
  function saveTitle() {
    if (!task) return
    const trimmed = titleDraft.trim()
    setEditingTitle(false)
    if (!trimmed || trimmed === task.title) return
    updateTask(
      task.id,
      { title: trimmed },
      {
        type: "system",
        actorId,
        actorName,
        action: "renamed task",
        field: "Title",
        fromValue: task.title,
        toValue: trimmed,
      }
    )
    toast.success("Saved")
  }

  function handleStatusChange(next: TaskStatus) {
    if (!task || next === task.status) return
    updateTask(
      task.id,
      {
        status: next,
        onHoldReason: next === "On Hold" ? task.onHoldReason : undefined,
        completedAt:
          next === "Complete" ? getNowLocalIsoWithTimezone() : undefined,
      },
      {
        type: "system",
        actorId,
        actorName,
        action: "changed status",
        field: "Status",
        fromValue: task.status,
        toValue: next,
      }
    )
    toast.success("Saved")
  }

  function handleAssigneesChange(nextIds: string[]) {
    if (!task) return
    const addedIds = nextIds.filter((id) => !task.assigneeIds.includes(id))
    const removedIds = task.assigneeIds.filter((id) => !nextIds.includes(id))
    const names = (ids: string[]) =>
      ids
        .map((id) => users.find((u) => u.id === id)?.name ?? id)
        .join(", ")

    let action = "updated assignees"
    let detail: string | undefined
    if (addedIds.length > 0 && removedIds.length === 0) {
      action = "added assignee"
      detail = names(addedIds)
    } else if (removedIds.length > 0 && addedIds.length === 0) {
      action = "removed assignee"
      detail = names(removedIds)
    }

    updateTask(
      task.id,
      { assigneeIds: nextIds },
      {
        type: "system",
        actorId,
        actorName,
        action,
        field: "Assignees",
        detail,
      }
    )
    toast.success("Saved")
  }

  function handleMembersChange(nextIds: string[]) {
    if (!task) return
    const currentMemberIds = task.memberIds ?? []
    const addedIds = nextIds.filter((id) => !currentMemberIds.includes(id))
    const removedIds = currentMemberIds.filter((id) => !nextIds.includes(id))
    const names = (ids: string[]) =>
      ids
        .map((id) => users.find((u) => u.id === id)?.name ?? id)
        .join(", ")

    let action = "updated members"
    let detail: string | undefined
    if (addedIds.length > 0 && removedIds.length === 0) {
      action = "added member"
      detail = names(addedIds)
    } else if (removedIds.length > 0 && addedIds.length === 0) {
      action = "removed member"
      detail = names(removedIds)
    } else if (addedIds.length > 0 && removedIds.length > 0) {
      detail = `Added ${names(addedIds)}; removed ${names(removedIds)}`
    }

    updateTask(
      task.id,
      { memberIds: nextIds },
      {
        type: "system",
        actorId,
        actorName,
        action,
        field: "Members",
        detail,
      }
    )
    toast.success("Saved")
  }

  function handleDatesChange(startDate: string | undefined, dueDate: string) {
    if (!task) return
    const changedDue = dueDate !== task.dueDate
    const changedStart = startDate !== task.startDate
    if (!changedDue && !changedStart) return

    updateTask(
      task.id,
      { startDate, dueDate },
      {
        type: "system",
        actorId,
        actorName,
        action: changedDue ? "changed due date" : "changed start date",
        field: changedDue ? "Deadline" : "Start Date",
        fromValue: changedDue ? task.dueDate : task.startDate ?? task.createdAt,
        toValue: changedDue ? dueDate : startDate,
      }
    )
    toast.success("Saved")
  }

  function handleCompletedDateChange(completedAt: string | undefined) {
    if (!task) return
    const prevCompleted = task.completedAt
    if (
      completedAt === prevCompleted &&
      (completedAt ? task.status === "Complete" : task.status !== "Complete")
    ) {
      return
    }

    const isMarkingComplete = Boolean(completedAt)
    const nextStatus: TaskStatus = isMarkingComplete
      ? "Complete"
      : task.status === "Complete"
        ? "Progress"
        : task.status

    updateTask(
      task.id,
      {
        completedAt,
        status: nextStatus,
      },
      {
        type: "system",
        actorId,
        actorName,
        action: isMarkingComplete ? "set completed date" : "cleared completed date",
        field: "Completed Date",
        fromValue: prevCompleted ?? "—",
        toValue: completedAt ?? "—",
      }
    )
    toast.success("Saved")
  }

  function handlePriorityChange(priority: TaskPriority) {
    if (!task || priority === task.priority) return
    updateTask(
      task.id,
      { priority },
      {
        type: "system",
        actorId,
        actorName,
        action: "changed priority",
        field: "Priority",
        fromValue: task.priority,
        toValue: priority,
      }
    )
    toast.success("Saved")
  }

  function handleClientChange(nextClientId: string | null) {
    if (!task || task.clientId === nextClientId) return
    const prevClient = signups.find((s) => s.id === task.clientId)
    const newClient = nextClientId ? signups.find((s) => s.id === nextClientId) : null
    updateTask(
      task.id,
      { clientId: nextClientId },
      {
        type: "system",
        actorId,
        actorName,
        action: nextClientId ? "linked client" : "removed client link",
        field: "Client",
        fromValue: prevClient ? `${prevClient.name} (${prevClient.code})` : undefined,
        toValue: newClient ? `${newClient.name} (${newClient.code})` : undefined,
        detail: nextClientId
          ? `Linked client ${newClient?.name || nextClientId}`
          : "Removed client link",
      }
    )
    toast.success("Saved")
  }

  function handleLeadChange(nextLeadId: string | null) {
    if (!task || task.leadId === nextLeadId) return
    const prevLead = leads.find((l) => l.id === task.leadId)
    const newLead = nextLeadId ? leads.find((l) => l.id === nextLeadId) : null
    updateTask(
      task.id,
      { leadId: nextLeadId },
      {
        type: "system",
        actorId,
        actorName,
        action: nextLeadId ? "linked lead" : "removed lead link",
        field: "Lead",
        fromValue: prevLead ? `${prevLead.name} (${prevLead.code})` : undefined,
        toValue: newLead ? `${newLead.name} (${newLead.code})` : undefined,
        detail: nextLeadId
          ? `Linked lead ${newLead?.name || nextLeadId}`
          : "Removed lead link",
      }
    )
    toast.success("Saved")
  }

  function handleDescriptionSave(nextDescription: string) {
    if (!task) return
    updateTask(
      task.id,
      { description: nextDescription },
      {
        type: "system",
        actorId,
        actorName,
        action: "updated description",
        field: "Description",
      }
    )
    toast.success("Saved")
  }

  function handleDuplicate() {
    if (!task) return
    const copy = duplicateTask(task.id, actorName)
    if (copy) {
      toast.success(`Duplicated as ${copy.code}`)
      onSelectTask?.(copy.id)
    }
  }

  function handleOpenMoveProject() {
    if (!task) return
    setMoveTargetProjectId(task.projectId)
    setMoveDialogOpen(true)
  }

  function handleConfirmMoveProject(e: React.FormEvent) {
    e.preventDefault()
    if (!task || !moveTargetProjectId || moveTargetProjectId === task.projectId) {
      setMoveDialogOpen(false)
      return
    }
    moveTaskToProject(task.id, moveTargetProjectId, actorName)
    setMoveDialogOpen(false)
    toast.success("Saved")
  }

  function handleConfirmDelete() {
    if (!task) return
    const code = task.code
    deleteTask(task.id)
    setDeleteDialogOpen(false)
    onClose()
    toast.success(`Deleted ${code}`)
  }

  function handleToggleWatch() {
    if (!task) return
    const nowWatching = toggleTaskWatcher(task.id, actorId, actorName)
    toast.success(
      nowWatching
        ? `Following ${task.code}`
        : `Unfollowed ${task.code}`
    )
  }

  function handleSubmitOnHold(reason: string) {
    if (!task) return
    setTaskOnHold(task.id, reason, actorName)
    toast.warning(`${task.code} placed On Hold`)
  }

  function handleResumeFromHold() {
    if (!task) return
    updateTask(
      task.id,
      { status: "Progress", onHoldReason: undefined },
      {
        type: "system",
        actorId,
        actorName,
        action: "resumed task from On Hold",
        field: "Status",
        fromValue: "On Hold",
        toValue: "Progress",
      }
    )
    toast.success(`${task.code} resumed in Progress`)
  }

  function handleUnderQaReview() {
    if (!task) return
    const prevQaStatus = getEffectiveQaStatus(task)
    updateTask(
      task.id,
      { qaStatus: "Under QA Review" },
      {
        type: "system",
        actorId,
        actorName,
        action: "marked task Under QA Review",
        field: "QA Status",
        fromValue: prevQaStatus,
        toValue: "Under QA Review",
      }
    )
    toast.success(`${task.code} is now Under QA Review`)
  }

  function handleQaPass() {
    if (!task) return
    recordQAReview(task.id, {
      outcome: "Pass",
      reviewerName: actorName,
      evidenceNames: task.evidenceFiles.map((f) => f.name),
      redFlagUserIds: [],
    })
    toast.success(`${task.code} marked as QA Pass`)
  }

  function handleSubmitQaFail(payload: {
    description: string
    redFlagUserIds: string[]
  }) {
    if (!task) return
    recordQAReview(task.id, {
      outcome: "Fail",
      reviewerName: actorName,
      reason: payload.description,
      evidenceNames: [],
      redFlagUserIds: payload.redFlagUserIds,
    })
    toast.error(`${task.code} marked as QA Failed`)
  }

  const totalActivityCount = task
    ? task.comments.length + (task.activity?.length ?? 0)
    : 0

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            handleClose()
          }
        }}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          onEscapeKeyDown={(e) => {
            if (
              typeof document !== "undefined" &&
              (document.querySelector('[data-slot="dialog-content"]') ||
                document.querySelector('[role="dialog"]:not([data-slot="sheet-content"])'))
            ) {
              e.preventDefault()
            }
          }}
          onPointerDownOutside={(e) => {
            if (
              typeof document !== "undefined" &&
              (document.querySelector('[data-slot="dialog-content"]') ||
                document.querySelector('[role="dialog"]:not([data-slot="sheet-content"])'))
            ) {
              e.preventDefault()
            }
          }}
          className={cn(
            "flex flex-col gap-0 overflow-clip p-0 transition-all duration-200",
            // Mobile: full-screen viewport height (100dvh)
            "inset-0 h-dvh max-h-dvh w-full sm:w-full max-w-none sm:max-w-none border-0",
            // Desktop: wide right panel (960px, max 90vw, full 100dvh) OR expanded centered modal
            isExpanded
              ? "md:inset-auto md:top-1/2 md:left-1/2 md:h-[90dvh] md:max-h-[90dvh] md:w-[95vw] md:max-w-[1400px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:border md:border-border md:shadow-2xl"
              : "md:inset-y-0 md:top-0 md:right-0 md:bottom-0 md:left-auto md:h-dvh md:max-h-dvh md:w-[1160px] md:max-w-[94vw] md:border-l md:border-border"
          )}
        >
          {/* Screen-reader accessible title & description for Radix Dialog semantics */}
          <SheetTitle className="sr-only">
            {task ? `${task.code}: ${task.title}` : "Task details"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {task
              ? `Task details, revisions, attachments, workflow actions, and activity for ${task.code}.`
              : "Loading task details."}
          </SheetDescription>

          {/* Loading State */}
          {!isLoaded ? (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <Skeleton className="h-5 w-60" />
                <Skeleton className="h-6 w-24" />
              </div>
              <div className="grid flex-1 grid-cols-1 md:grid-cols-[1fr_340px]">
                <div className="space-y-5 p-5">
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-36 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                </div>
                <div className="hidden border-l border-border p-4 md:block">
                  <Skeleton className="h-6 w-32" />
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                </div>
              </div>
            </div>
          ) : !task ? (
            /* Not Found State */
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ClipboardList className="size-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  Task not found
                </h2>
                <p className="max-w-sm text-xs text-muted-foreground">
                  We couldn&apos;t find a task with ID{" "}
                  <span className="font-mono font-medium text-foreground">
                    {taskId}
                  </span>
                  . It may have been deleted or belong to another browser session.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Close panel
              </Button>
            </div>
          ) : (
            /* Loaded Task Detail View */
            <div className="flex h-full min-h-0 flex-col">
              <TaskHeader
                task={task}
                permissions={permissions}
                isWatching={isWatching}
                watcherCount={watchers.length}
                isExpanded={isExpanded}
                onToggleWatch={handleToggleWatch}
                onDuplicate={handleDuplicate}
                onOpenMoveProject={handleOpenMoveProject}
                onRequestDelete={() => setDeleteDialogOpen(true)}
                onToggleExpand={() => setIsExpanded((v) => !v)}
                onClose={handleClose}
              />

              {/* Mobile/Tablet Tabs (<900px): Details | Activity */}
              <div
                role="tablist"
                aria-label="Task view sections"
                className="flex shrink-0 border-b border-border bg-muted/30 min-[900px]:hidden"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "details"}
                  onClick={() => setMobileTab("details")}
                  className={cn(
                    "flex-1 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors",
                    mobileTab === "details"
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground"
                  )}
                >
                  Details
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "activity"}
                  onClick={() => setMobileTab("activity")}
                  className={cn(
                    "flex-1 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors",
                    mobileTab === "activity"
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground"
                  )}
                >
                  Activity ({totalActivityCount})
                </button>
              </div>

              {/* Main 2-column Body */}
              <div className="flex min-h-0 flex-1 overflow-clip">
                {/* LEFT COLUMN: Details + Sticky Workflow Bar */}
                <div
                  className={cn(
                    "min-h-0 min-w-0 flex-1 flex-col",
                    mobileTab === "details" ? "flex" : "hidden min-[900px]:flex"
                  )}
                >
                  <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                    {/* QA Failed Alert Box (Description + Red-Flagged Users combined) */}
                    {getEffectiveQaStatus(task) === "QA Failed"
                      ? (() => {
                          const latestQaFail = task.qaHistory?.find(
                            (q) => q.outcome === "Fail"
                          )
                          const flaggedIds =
                            latestQaFail?.redFlagUserIds?.length
                              ? latestQaFail.redFlagUserIds
                              : task.redFlaggedUserIds
                          if (!latestQaFail && flaggedIds.length === 0) {
                            return null
                          }
                          return (
                            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
                              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold">
                                    QA Failed
                                    {latestQaFail?.reviewerName
                                      ? ` · Reviewed by ${latestQaFail.reviewerName}`
                                      : ""}
                                  </span>
                                  {latestQaFail?.timestamp ? (
                                    <span className="font-mono text-[11px] opacity-80">
                                      {latestQaFail.timestamp}
                                    </span>
                                  ) : null}
                                </div>
                                {latestQaFail?.reason ? (
                                  <p className="leading-relaxed">
                                    {latestQaFail.reason}
                                  </p>
                                ) : null}
                                {flaggedIds.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <Flag className="size-3 shrink-0" />
                                    <span className="font-semibold">
                                      Red-Flagged:
                                    </span>
                                    {flaggedIds.map((uid) => {
                                      const u = users.find(
                                        (user) => user.id === uid
                                      )
                                      return (
                                        <Badge
                                          key={uid}
                                          variant="destructive"
                                          className="h-5 px-1.5 text-[10px]"
                                        >
                                          {u?.name ?? uid}
                                        </Badge>
                                      )
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          )
                        })()
                      : null}

                    {/* On Hold Banner */}
                    {task.status === "On Hold" && task.onHoldReason ? (
                      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                        <PauseCircle className="mt-0.5 size-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold">Task On Hold</div>
                          <p className="mt-0.5 leading-relaxed">
                            {task.onHoldReason}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {/* Title */}
                    <div>
                      {editingTitle ? (
                        <Input
                          autoFocus
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          onBlur={saveTitle}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              saveTitle()
                            } else if (e.key === "Escape") {
                              e.stopPropagation()
                              setEditingTitle(false)
                            }
                          }}
                          aria-label="Edit task title"
                          className="h-auto py-1 text-[22px] font-semibold leading-tight"
                        />
                      ) : permissions.canEditDetails ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTitleDraft(task.title)
                            setEditingTitle(true)
                          }}
                          aria-label="Click to edit task title"
                          className="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1 text-left text-[22px] font-semibold leading-tight text-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {task.title}
                        </button>
                      ) : (
                        <h1 className="text-[22px] font-semibold leading-tight text-foreground">
                          {task.title}
                        </h1>
                      )}
                    </div>

                    {/* Properties Grid */}
                    <TaskPropertiesGrid
                      task={task}
                      users={users}
                      signups={signups}
                      leads={leads}
                      permissions={permissions}
                      todayIso={todayIso}
                      onStatusChange={handleStatusChange}
                      onRequestOnHold={() => setHoldDialogOpen(true)}
                      onAssigneesChange={handleAssigneesChange}
                      onMembersChange={handleMembersChange}
                      onDatesChange={handleDatesChange}
                      onCompletedDateChange={handleCompletedDateChange}
                      onPriorityChange={handlePriorityChange}
                      onTaskTypeChange={(nextType, autoHodId, autoTeamLeadId) => {
                        const excluded = new Set(
                          [autoHodId, autoTeamLeadId].filter(Boolean) as string[]
                        )
                        updateTask(
                          task.id,
                          {
                            taskType: nextType,
                            hodId: autoHodId,
                            teamLeadId: autoTeamLeadId,
                            memberIds: (task.memberIds ?? []).filter(
                              (id) => !excluded.has(id)
                            ),
                            assigneeIds: task.assigneeIds.filter(
                              (id) => !excluded.has(id)
                            ),
                          },
                          {
                            type: "system",
                            actorId,
                            actorName,
                            action: "updated task type",
                            detail: nextType,
                          }
                        )
                        toast.success(`Task type set to ${nextType}`)
                      }}
                      onHodChange={(nextHodId) => {
                        updateTask(
                          task.id,
                          {
                            hodId: nextHodId,
                            memberIds: (task.memberIds ?? []).filter(
                              (id) => id !== nextHodId
                            ),
                            assigneeIds: task.assigneeIds.filter(
                              (id) => id !== nextHodId
                            ),
                          },
                          {
                            type: "system",
                            actorId,
                            actorName,
                            action: "updated HOD",
                            detail:
                              users.find((u) => u.id === nextHodId)?.name ||
                              nextHodId,
                          }
                        )
                        toast.success("Head of Department updated")
                      }}
                      onTeamLeadChange={(nextTeamLeadId) => {
                        updateTask(
                          task.id,
                          {
                            teamLeadId: nextTeamLeadId,
                            memberIds: nextTeamLeadId
                              ? (task.memberIds ?? []).filter(
                                  (id) => id !== nextTeamLeadId
                                )
                              : task.memberIds,
                            assigneeIds: nextTeamLeadId
                              ? task.assigneeIds.filter(
                                  (id) => id !== nextTeamLeadId
                                )
                              : task.assigneeIds,
                          },
                          {
                            type: "system",
                            actorId,
                            actorName,
                            action: "updated Team Lead",
                            detail: nextTeamLeadId
                              ? users.find((u) => u.id === nextTeamLeadId)
                                  ?.name || nextTeamLeadId
                              : "Cleared",
                          }
                        )
                        toast.success(
                          nextTeamLeadId
                            ? "Team Lead updated"
                            : "Team Lead cleared"
                        )
                      }}
                      onClientChange={handleClientChange}
                      onLeadChange={handleLeadChange}
                      onNavigateClose={onClose}
                    />

                    {/* Description */}
                    <TaskDescriptionEditor
                      key={task.id}
                      value={task.description}
                      canEdit={permissions.canEditDetails}
                      onSave={handleDescriptionSave}
                    />

                    {/* Revisions */}
                    <TaskRevisions
                      taskId={task.id}
                      taskStatus={task.status}
                      revisions={task.revisions || []}
                      users={users}
                      taskAssigneeIds={task.assigneeIds}
                      currentUserRole="Super Admin"
                      currentUserId="usr-admin"
                      currentUserName={actorName}
                      permissions={permissions}
                      todayIso={todayIso}
                      defaultDueDate={task.dueDate}
                      defaultAssigneeIds={
                        task.assigneeIds.length > 0
                          ? task.assigneeIds
                          : users[0]?.id
                          ? [users[0].id]
                          : ["usr-admin"]
                      }
                      nextRevisionNumber={task.nextRevisionNumber}
                      nextRedrawNumber={task.nextRedrawNumber}
                      onAddRevision={(data) => {
                        return addRevision(task.id, data, actorName)
                      }}
                      onUpdateRevision={(revisionId, updates) => {
                        updateRevision(task.id, revisionId, updates, actorName)
                        toast.success("Saved")
                      }}
                      onSetRevisionStatus={(revisionId, status) => {
                        setRevisionStatus(task.id, revisionId, status, actorName)
                        toast.success("Saved")
                      }}
                      onRemoveRevision={(revisionId) => {
                        removeRevision(task.id, revisionId, actorName)
                      }}
                      onAddRevisionFiles={(revisionId, files) => {
                        addRevisionFiles(task.id, revisionId, files, actorName)
                        toast.success("Reference file attached")
                      }}
                      onMoveToReDraw={() => {
                        updateTask(
                          task.id,
                          { status: "Re-Draw" },
                          {
                            type: "system",
                            actorId: "usr-actor",
                            actorName,
                            action: "moved task to Re-Draw",
                            fromValue: task.status,
                            toValue: "Re-Draw",
                            detail: "Triggered by revision added to completed/QA task",
                          }
                        )
                      }}
                    />

                    {/* Attachments / Evidence */}
                    <TaskAttachments
                      currentTaskId={task.id}
                      allTasks={tasks}
                      files={task.evidenceFiles}
                      canUpload={permissions.canUploadEvidence}
                      canDelete={permissions.canEditDetails}
                      onUploadFiles={(uploaded) => {
                        for (const f of uploaded) {
                          addTaskEvidence(
                            task.id,
                            {
                              name: f.name,
                              size: f.size,
                              type: f.type,
                              uploadedBy: actorName,
                              previewUrl: f.previewUrl,
                            },
                            actorName
                          )
                        }
                        toast.success(
                          uploaded.length === 1
                            ? `Attached ${uploaded[0].name}`
                            : `Attached ${uploaded.length} files`
                        )
                      }}
                      onRenameFile={(fileId, nextName) => {
                        updateTask(task.id, {
                          evidenceFiles: task.evidenceFiles.map((f) =>
                            f.id === fileId ? { ...f, name: nextName } : f
                          ),
                        })
                        toast.success(`Renamed to "${nextName}"`)
                      }}
                      onShareFileToTasks={(file, targetTaskIds) => {
                        let sharedCount = 0
                        for (const targetId of targetTaskIds) {
                          const targetTask = tasks.find((t) => t.id === targetId)
                          if (!targetTask) continue
                          const alreadyAttached = (
                            targetTask.evidenceFiles ?? []
                          ).some((ef) => ef.name === file.name)
                          if (!alreadyAttached) {
                            addTaskEvidence(
                              targetTask.id,
                              {
                                name: file.name,
                                size: file.size,
                                type: file.type,
                                uploadedBy: actorName,
                                previewUrl: file.previewUrl,
                                clientVisible: file.clientVisible,
                              },
                              actorName
                            )
                          }
                          sharedCount++
                        }
                        toast.success(
                          `Shared "${file.name}" to ${sharedCount} ${sharedCount === 1 ? "task" : "tasks"}`
                        )
                      }}
                      onToggleVisibility={(fileId, clientVisible) => {
                        updateTask(task.id, {
                          evidenceFiles: task.evidenceFiles.map((f) =>
                            f.id === fileId ? { ...f, clientVisible } : f
                          ),
                        })
                        toast.success(
                          clientVisible
                            ? "File is now client visible"
                            : "File is now internal only"
                        )
                      }}
                      onRemoveFile={(fileId) => {
                        removeTaskEvidence(task.id, fileId, actorName)
                        toast.success("Attachment removed")
                      }}
                    />
                  </div>

                  {/* Sticky Workflow Actions Bar */}
                  <TaskWorkflowBar
                    task={task}
                    users={users}
                    permissions={permissions}
                    holdDialogOpen={holdDialogOpen}
                    onHoldDialogOpenChange={setHoldDialogOpen}
                    onSubmitOnHold={handleSubmitOnHold}
                    onResumeFromHold={handleResumeFromHold}
                    onUnderQaReview={handleUnderQaReview}
                    onQaPass={handleQaPass}
                    onSubmitQaFail={handleSubmitQaFail}
                  />
                </div>

                {/* RIGHT COLUMN: Activity & Comments (320px desktop) */}
                <div
                  className={cn(
                    "min-h-0 flex-col border-border bg-muted/30 min-[900px]:w-[400px] min-[900px]:shrink-0 min-[900px]:border-l",
                    mobileTab === "activity"
                      ? "flex w-full"
                      : "hidden min-[900px]:flex"
                  )}
                >
                  <TaskActivitySidebar
                    task={task}
                    users={users}
                    currentActorName={actorName}
                    currentRole="Super Admin"
                    permissions={permissions}
                    nowMs={nowMs}
                    onAddComment={({
                      content,
                      richContent,
                      mentions,
                      attachments,
                      isQaRelated,
                    }: {
                      content: string
                      richContent?: Record<string, unknown>
                      mentions: string[]
                      attachments: AttachmentFile[]
                      isQaRelated: boolean
                    }) => {
                      addTaskComment(task.id, content, actorId, {
                        authorName: actorName,
                        richContent,
                        mentions,
                        attachments,
                        isQaRelated,
                      })
                      toast.success("Comment posted")
                    }}
                    onEditComment={(commentId, content, richContent) => {
                      editTaskComment(task.id, commentId, content, richContent)
                      toast.success("Comment updated")
                    }}
                    onDeleteComment={(commentId) => {
                      deleteTaskComment(task.id, commentId)
                      toast.success("Comment deleted")
                    }}
                    onToggleResolved={(commentId) => {
                      toggleCommentResolved(task.id, commentId, actorName)
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Move to Project Dialog */}
      <Dialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderInput className="size-4 text-primary" />
              Move {task?.code} to Another Project
            </DialogTitle>
            <DialogDescription>
              Reassign this deliverable task and update its brand context.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmMoveProject} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Destination Project</Label>
              <Select
                value={moveTargetProjectId}
                onValueChange={setMoveTargetProjectId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.code} — {p.name} ({p.brandName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMoveDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Move Task</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <ConfirmDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title={`Delete Task "${task?.title}" (${task?.code})?`}
        description="Are you sure you want to delete this task deliverable? All revisions, QA history, and comments will be removed."
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}
