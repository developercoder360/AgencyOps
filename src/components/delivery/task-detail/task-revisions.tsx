"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar as CalendarPicker } from "@/components/ui/calendar"
import { ConfirmDeleteDialog } from "@/components/shared"
import { RichTextEditorSkeleton, RichTextViewer, EMPTY_DOC } from "@/components/ui/rich-text-editor"
import type { TaskRolePermissions } from "@/lib/permissions"
import type {
  Role,
  StaffUser,
  TaskFile,
  TaskRevision,
  TaskStatus,
  RevisionCategory,
  RevisionStatus,
  RevisionType,
  RevisionPriority,
} from "@/types"

const RichTextEditor = dynamic(
  () => import("@/components/ui/rich-text-editor").then((mod) => mod.RichTextEditor),
  {
    ssr: false,
    loading: () => <RichTextEditorSkeleton />,
  }
)

interface TaskRevisionsProps {
  taskId: string
  taskStatus: TaskStatus
  revisions: TaskRevision[]
  users: StaffUser[]
  taskAssigneeIds?: string[]
  currentUserRole?: Role
  currentUserId?: string
  currentUserName?: string
  permissions: TaskRolePermissions
  todayIso: string
  defaultDueDate?: string
  defaultAssigneeIds?: string[]
  nextRevisionNumber?: number
  nextRedrawNumber?: number
  onAddRevision: (data: {
    type: RevisionType
    title: string
    category?: RevisionCategory
    details?: Record<string, unknown>
    assigneeIds?: string[]
    priority?: RevisionPriority
    flaggedUserIds?: string[]
    dueDate?: string
    files?: TaskFile[]
  }) => TaskRevision | null | void
  onUpdateRevision: (
    revisionId: string,
    updates: Partial<Omit<TaskRevision, "id" | "number" | "createdAt">>
  ) => void
  onSetRevisionStatus: (revisionId: string, status: RevisionStatus) => void
  onRemoveRevision: (revisionId: string) => void
  onAddRevisionFiles: (revisionId: string, files: TaskFile[]) => void
  onMoveToReDraw?: () => void
}

const REVISION_CATEGORIES: RevisionCategory[] = [
  "Design",
  "Content",
  "Branding",
  "Bug",
  "Client Feedback",
  "Technical",
  "Other",
]

const addRevisionSchema = z.object({
  type: z.enum(["revision", "redraw"]),
  category: z.enum([
    "Design",
    "Content",
    "Branding",
    "Bug",
    "Client Feedback",
    "Technical",
    "Other",
  ]),
  details: z.record(z.string(), z.unknown()).optional(),
  priority: z.enum(["regular", "high", "urgent"]),
  dueDate: z.string().optional(),
})

type AddRevisionFormValues = z.infer<typeof addRevisionSchema>

export function TaskRevisions({
  revisions = [],
  currentUserName = "Current User",
  permissions,
  todayIso,
  defaultDueDate,
  nextRevisionNumber,
  nextRedrawNumber,
  onAddRevision,
  onUpdateRevision,
  onRemoveRevision,
}: TaskRevisionsProps) {
  // Accordion expanded state (single expanded row)
  const [expandedId, setExpandedId] = React.useState<string | null>(null)
  const [collapsed, setCollapsed] = React.useState(false)

  // Create / Edit Revision Modal state
  const [addModalOpen, setAddModalOpen] = React.useState(false)
  const [editingRevision, setEditingRevision] = React.useState<TaskRevision | null>(null)
  const [modalFiles, setModalFiles] = React.useState<TaskFile[]>([])
  const [isDragging, setIsDragging] = React.useState(false)
  const [datePopoverOpen, setDatePopoverOpen] = React.useState(false)

  // Trigger button ref to restore focus cleanly with preventScroll
  const addBtnRef = React.useRef<HTMLButtonElement | null>(null)
  const modalFileInputRef = React.useRef<HTMLInputElement | null>(null)

  // Delete confirm dialog state
  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null)

  // Sort revisions newest first (descending by number within each type, or global order)
  const sortedRevisions = React.useMemo(() => {
    return [...(revisions || [])].sort((a, b) => {
      // Sort newest created first, fallback to number
      const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (!Number.isNaN(timeDiff) && timeDiff !== 0) return timeDiff
      return (b.number || 0) - (a.number || 0)
    })
  }, [revisions])

  const totalCount = sortedRevisions.length

  // Next numbers per type
  const nextRevNum = React.useMemo(() => {
    if (typeof nextRevisionNumber === "number" && nextRevisionNumber > 0) {
      return nextRevisionNumber
    }
    const max = (revisions || [])
      .filter((r) => r.type !== "redraw")
      .reduce((m, r) => Math.max(m, r.number || 0), 0)
    return max + 1
  }, [revisions, nextRevisionNumber])

  const nextRdNum = React.useMemo(() => {
    if (typeof nextRedrawNumber === "number" && nextRedrawNumber > 0) {
      return nextRedrawNumber
    }
    const max = (revisions || [])
      .filter((r) => r.type === "redraw")
      .reduce((m, r) => Math.max(m, r.number || 0), 0)
    return max + 1
  }, [revisions, nextRedrawNumber])

  const form = useForm<AddRevisionFormValues>({
    resolver: zodResolver(addRevisionSchema),
    defaultValues: {
      type: "revision",
      category: "Design",
      details: EMPTY_DOC,
      priority: "regular",
      dueDate: defaultDueDate || todayIso,
    },
  })

  const selectedType = form.watch("type")

  // Clean up any stray Radix body styles when modal closes
  React.useEffect(() => {
    if (!addModalOpen) {
      requestAnimationFrame(() => {
        document.body.removeAttribute("data-scroll-locked")
        if (document.body.style.pointerEvents === "none") {
          document.body.style.pointerEvents = ""
        }
      })
    }
  }, [addModalOpen])

  function handleOpenModal() {
    setEditingRevision(null)
    form.reset({
      type: "revision",
      category: "Design",
      details: EMPTY_DOC,
      priority: "regular",
      dueDate: defaultDueDate || todayIso,
    })
    setModalFiles([])
    setDatePopoverOpen(false)
    setIsDragging(false)
    setAddModalOpen(true)
  }

  function handleOpenEditModal(rev: TaskRevision) {
    if (rev.resolved) return
    setEditingRevision(rev)
    form.reset({
      type: rev.type,
      category: rev.category || "Design",
      details: rev.details || EMPTY_DOC,
      priority: rev.priority || "regular",
      dueDate: rev.dueDate || "",
    })
    setModalFiles(rev.files || [])
    setDatePopoverOpen(false)
    setIsDragging(false)
    setAddModalOpen(true)
  }

  function handleFilesAdded(fileList: FileList | File[]) {
    const uploadedList: TaskFile[] = []
    const nowIso = new Date().toISOString()

    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i]
      const sizeKb = Math.round(f.size / 1024)
      const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`

      uploadedList.push({
        id: `att-${crypto.randomUUID().slice(0, 8)}`,
        name: f.name,
        previewUrl: URL.createObjectURL(f),
        size: sizeStr,
        type: f.type || "application/octet-stream",
        uploadedAt: nowIso,
        uploadedBy: "Current User",
      })
    }

    setModalFiles((prev) => [...prev, ...uploadedList])
  }

  function onSubmit(values: AddRevisionFormValues) {
    if (editingRevision) {
      const num = editingRevision.number
      const updatedTitle = `${values.category} ${
        values.type === "redraw" ? `Re-Draw #${num}` : `Revision #${num}`
      }`
      onUpdateRevision(editingRevision.id, {
        type: values.type,
        title: updatedTitle,
        category: values.category,
        details: values.details || EMPTY_DOC,
        priority: values.priority || "regular",
        dueDate: values.dueDate || undefined,
        files: modalFiles,
      })
      toast.success(
        values.type === "redraw" ? "Re-Draw updated" : "Revision updated"
      )
      setAddModalOpen(false)
      setEditingRevision(null)
      return
    }

    const fallbackTitle = `${values.category} ${values.type === "redraw" ? `Re-Draw #${nextRdNum}` : `Revision #${nextRevNum}`}`
    const created = onAddRevision({
      type: values.type,
      title: fallbackTitle,
      category: values.category,
      details: values.details || EMPTY_DOC,
      priority: values.priority || "regular",
      dueDate: values.dueDate || undefined,
      files: modalFiles,
    })

    toast.success(values.type === "redraw" ? "Re-Draw created" : "Revision created")
    setAddModalOpen(false)

    // Expand the new revision and keep it visible
    if (created && created.id) {
      setExpandedId(created.id)
      requestAnimationFrame(() => {
        const rowEl = document.getElementById(`rev-row-${created.id}`)
        rowEl?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      })
    }
  }

  function handleToggleResolved(rev: TaskRevision) {
    if (rev.resolved) {
      onUpdateRevision(rev.id, {
        resolved: false,
        resolvedByName: undefined,
        resolvedAt: undefined,
      })
      toast.success("Revision unmarked as resolved")
    } else {
      onUpdateRevision(rev.id, {
        resolved: true,
        resolvedByName: currentUserName,
        resolvedAt: new Date().toISOString(),
      })
      toast.success("Revision marked as resolved")
    }
  }

  const deleteTargetRevision = sortedRevisions.find((r) => r.id === deleteTargetId)

  return (
    <section aria-label="Revisions" className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-3.5 text-muted-foreground" />
          )}
          <div className="flex items-center gap-1.5 font-semibold text-foreground text-[13px]">
            <RotateCcw className="size-3.5 text-primary" />
            <span>Revisions</span>
          </div>
          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
            {totalCount}
          </span>
        </button>

        {permissions.canAddRevision ? (
          <Button
            ref={addBtnRef}
            type="button"
            size="xs"
            variant="outline"
            onClick={handleOpenModal}
            className="gap-1 text-xs"
          >
            <Plus className="size-3.5" />
            <span>Create revision</span>
          </Button>
        ) : null}
      </div>

      {!collapsed && (
        <>
      {/* Revision Rows List */}
      {totalCount === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
          <RotateCcw className="size-7 text-muted-foreground/40" />
          <p className="mt-1 text-xs text-muted-foreground">
            No revisions yet. Add one when rework is requested.
          </p>
          {permissions.canAddRevision ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleOpenModal}
              className="mt-2.5 gap-1 text-xs"
            >
              <Plus className="size-3.5" />
              <span>Create first revision</span>
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-2">
          {sortedRevisions.map((rev) => {
            const isExpanded = expandedId === rev.id
            const isRedraw = rev.type === "redraw"
            const revPrefix = isRedraw ? "RD" : "R"
            const isOverdue =
              rev.dueDate &&
              rev.dueDate < todayIso &&
              rev.status !== "approved"

            return (
              <div
                key={rev.id}
                id={`rev-row-${rev.id}`}
                className={cn(
                  "overflow-hidden rounded-lg border transition-all",
                  isExpanded
                    ? "border-primary/50 bg-card shadow-2xs"
                    : "border-border bg-card/60 hover:border-border hover:bg-card"
                )}
              >
                {/* Collapsed Header / Click-to-Expand Row */}
                <div className="flex min-h-[44px] w-full items-center justify-between gap-2 p-2.5 transition-colors hover:bg-muted/30">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : rev.id)}
                    aria-expanded={isExpanded}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
                  >
                    {/* Chevron */}
                    {isExpanded ? (
                      <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                    )}

                    {/* Type badge + Number */}
                    <span
                      className={cn(
                        "flex shrink-0 items-center justify-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold border",
                        isRedraw
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                          : "bg-muted text-foreground border-border"
                      )}
                    >
                      {revPrefix}{rev.number}
                    </span>

                    {/* Category / Label */}
                    <span
                      className={cn(
                        "truncate text-xs font-semibold flex-1 min-w-0",
                        rev.resolved
                          ? "text-muted-foreground line-through"
                          : "text-foreground"
                      )}
                    >
                      {rev.category || rev.title}
                    </span>
                  </button>

                  {/* Metadata & Resolve Action */}
                  <div className="flex shrink-0 items-center gap-2.5 text-xs">
                    {/* Resolved by badge */}
                    {rev.resolved ? (
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="size-3 shrink-0" />
                        <span>Resolved by {rev.resolvedByName || "Unknown"}</span>
                      </span>
                    ) : null}

                    {/* Priority Flag Icon */}
                    <span
                      title={`Priority: ${rev.priority || "regular"}`}
                      className="inline-flex items-center"
                    >
                      <Flag
                        className={cn(
                          "size-3 shrink-0",
                          rev.priority === "urgent"
                            ? "text-rose-600 dark:text-rose-400 fill-rose-600/30"
                            : rev.priority === "high"
                            ? "text-amber-600 dark:text-amber-400 fill-amber-600/30"
                            : "text-muted-foreground/40"
                        )}
                      />
                    </span>

                    {/* Files count */}
                    {rev.files && rev.files.length > 0 ? (
                      <span
                        title={`${rev.files.length} reference file(s)`}
                        className="hidden sm:flex items-center gap-0.5 text-[11px] text-muted-foreground"
                      >
                        <Paperclip className="size-3" />
                        <span>{rev.files.length}</span>
                      </span>
                    ) : null}

                    {/* Due Date */}
                    {rev.dueDate ? (
                      <span
                        title={`Due ${rev.dueDate}`}
                        className={cn(
                          "hidden sm:flex items-center gap-1 text-[11px] tabular-nums",
                          isOverdue
                            ? "font-semibold text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground"
                        )}
                      >
                        <Calendar className="size-3" />
                        <span>{rev.dueDate.slice(5)}</span>
                      </span>
                    ) : null}

                    {/* Mark as resolved / Unmark button */}
                    <Button
                      type="button"
                      variant={rev.resolved ? "secondary" : "outline"}
                      size="xs"
                      onClick={() => handleToggleResolved(rev)}
                      className={cn(
                        "h-6 gap-1 px-2 text-[11px]",
                        rev.resolved
                          ? "text-muted-foreground hover:text-foreground"
                          : "border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                      )}
                    >
                      {rev.resolved ? (
                        <>
                          <RotateCcw className="size-3" />
                          <span>Unmark</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3" />
                          <span>Mark as resolved</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Expanded Read-Only View */}
                {isExpanded ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-3.5 border-t border-border/60 border-l-2 border-l-primary/40 bg-muted/10 p-3.5 pl-4 ml-2 mr-2 mb-2 rounded-r-md"
                  >
                    {/* Read-Only Metadata Summary */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Type
                        </div>
                        <div className="text-xs font-medium text-foreground">
                          {isRedraw ? "Re-Draw" : "Revision"}
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Category
                        </div>
                        <div className="text-xs font-medium text-foreground">
                          {rev.category || "—"}
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Priority
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-foreground">
                          <Flag
                            className={cn(
                              "size-3",
                              rev.priority === "urgent"
                                ? "text-rose-600 dark:text-rose-400 fill-rose-600/30"
                                : rev.priority === "high"
                                ? "text-amber-600 dark:text-amber-400 fill-amber-600/30"
                                : "text-muted-foreground/50"
                            )}
                          />
                          <span>{rev.priority || "regular"}</span>
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Deadline
                        </div>
                        <div
                          className={cn(
                            "text-xs font-medium tabular-nums",
                            isOverdue
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-foreground"
                          )}
                        >
                          {rev.dueDate || "—"}
                        </div>
                      </div>
                    </div>

                    {/* Details Rich Text Editor / Viewer */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        Change Details
                      </div>
                      {permissions.canEditRevision ? (
                        <div className="rounded-lg bg-background">
                          <RichTextEditor
                            value={rev.details}
                            format="json"
                            variant="full"
                            placeholder="Specific feedback or rework instructions..."
                            onChange={(doc) =>
                              onUpdateRevision(rev.id, {
                                details: doc as Record<string, unknown>,
                              })
                            }
                            mentionItems={users.map((u) => ({
                              id: u.id,
                              name: u.name,
                              avatarInitials: u.avatarInitials,
                              avatarColor: u.avatarColor,
                            }))}
                            minHeight="84px"
                          />
                        </div>
                      ) : (
                        <div className="rounded-lg border border-border/60 bg-background/70 p-2.5">
                          <RichTextViewer
                            value={rev.details}
                            emptyFallback="No details provided."
                          />
                        </div>
                      )}
                    </div>

                    {/* Reference Attachments (Read-only) */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        Reference Attachments ({rev.files?.length || 0})
                      </div>
                      {rev.files && rev.files.length > 0 ? (
                        <div className="grid grid-cols-1 gap-1 max-h-24 overflow-y-auto pr-1">
                          {rev.files.map((file) => (
                            <div
                              key={file.id}
                              className="flex items-center justify-between gap-1.5 rounded border border-border/60 bg-background/80 p-1.5 text-xs"
                            >
                              <div className="flex min-w-0 items-center gap-1.5">
                                <Paperclip className="size-3 shrink-0 text-muted-foreground" />
                                <span className="truncate text-[11px]">{file.name}</span>
                              </div>
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {file.size}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground/70 italic">
                          No reference files attached.
                        </p>
                      )}
                    </div>

                    {/* View Action Buttons: Resolved info + Edit & Delete */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2">
                      <div>
                        {rev.resolved ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-3.5 shrink-0" />
                            <span>Resolved by {rev.resolvedByName || "Unknown"}</span>
                          </span>
                        ) : null}
                      </div>
                      {!rev.resolved && (permissions.canEditRevision || permissions.canDeleteRevision) ? (
                        <div className="flex items-center gap-1.5">
                          {permissions.canEditRevision ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => handleOpenEditModal(rev)}
                              className="gap-1 text-xs"
                            >
                              <Pencil className="size-3" />
                              <span>Edit</span>
                            </Button>
                          ) : null}
                          {permissions.canDeleteRevision ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => setDeleteTargetId(rev.id)}
                              className="gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3" />
                              <span>Delete</span>
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
        </>
      )}

      {/* Delete Revision Confirm Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null)
        }}
        title={`Delete ${deleteTargetRevision?.type === "redraw" ? "Re-Draw" : "Revision"} ${
          deleteTargetRevision ? (deleteTargetRevision.type === "redraw" ? "RD" : "R") + deleteTargetRevision.number : ""
        }?`}
        description={`Are you sure you want to delete ${
          deleteTargetRevision?.type === "redraw" ? "re-draw" : "revision"
        } "${deleteTargetRevision?.title}"? This action cannot be undone.`}
        onConfirm={() => {
          if (deleteTargetId && !deleteTargetRevision?.resolved) {
            onRemoveRevision(deleteTargetId)
            setDeleteTargetId(null)
            toast.success("Revision removed")
          }
        }}
      />

      {/* Centered Add Revision Modal Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            addBtnRef.current?.focus({ preventScroll: true })
          }}
          className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col p-4 sm:p-6 overflow-hidden"
        >
          <DialogHeader className="pr-6 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                <RotateCcw className="size-4 text-primary" />
                <span>
                  {editingRevision
                    ? selectedType === "redraw"
                      ? "Edit Re-Draw"
                      : "Edit revision"
                    : selectedType === "redraw"
                      ? "Create Re-Draw"
                      : "Create revision"}
                </span>
              </DialogTitle>
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-muted-foreground ring-1 ring-border">
                {editingRevision
                  ? selectedType === "redraw"
                    ? `Re-Draw #${editingRevision.number}`
                    : `Revision #${editingRevision.number}`
                  : selectedType === "redraw"
                    ? `Re-Draw #${nextRdNum}`
                    : `Revision #${nextRevNum}`}
              </span>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Log rework or changes for this deliverable.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 py-1">
              {/* 1. Revision Type Segmented Control */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Type</Label>
                <div className="grid grid-cols-2 rounded-lg bg-muted p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => form.setValue("type", "revision")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors",
                      selectedType === "revision"
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Revision</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      form.setValue("type", "redraw")
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors",
                      selectedType === "redraw"
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Re-Draw</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">


                {/* 2. Category */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Category</Label>
                  <Controller
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger aria-label="Revision category" className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="z-[60]">
                          {REVISION_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                {/* Priority */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Priority</Label>
                  <Controller
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger aria-label="Priority" className="h-9 text-xs">
                          <div className="flex items-center gap-1.5">
                            
                            <SelectValue />
                          </div>
                        </SelectTrigger>
                        <SelectContent className="z-[60]">
                          <SelectItem value="regular">
                            <div className="flex items-center gap-1.5">
                              <Flag className="size-3.5 text-muted-foreground/50" />
                              <span>Regular</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="high">
                            <div className="flex items-center gap-1.5">
                              <Flag className="size-3.5 text-amber-600 dark:text-amber-400 fill-amber-600/30" />
                              <span>High</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="urgent">
                            <div className="flex items-center gap-1.5">
                              <Flag className="size-3.5 text-rose-600 dark:text-rose-400 fill-rose-600/30" />
                              <span>Urgent</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                {/* Due Date Picker */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Deadline</Label>
                  <Controller
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            aria-label="Due date"
                            className={cn(
                              "h-9 w-full justify-start text-left text-xs font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            <Calendar className="mr-2 size-3.5" />
                            {field.value ? field.value : <span>Pick due date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 z-[60]" align="start">
                          <CalendarPicker
                            mode="single"
                            selected={
                              field.value ? new Date(field.value + "T00:00:00") : undefined
                            }
                            onSelect={(date) => {
                              if (date) {
                                const year = date.getFullYear()
                                const month = String(date.getMonth() + 1).padStart(2, "0")
                                const day = String(date.getDate()).padStart(2, "0")
                                field.onChange(`${year}-${month}-${day}`)
                              } else {
                                field.onChange("")
                              }
                              setDatePopoverOpen(false)
                            }}
                            defaultMonth={
                              field.value ? new Date(field.value + "T00:00:00") : new Date()
                            }
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  />
                </div>

              </div>
              
              

              {/* 3. Details (Rich text editor) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Details</Label>
                <Controller
                  control={form.control}
                  name="details"
                  render={({ field }) => (
                    <RichTextEditor
                      value={field.value}
                      format="json"
                      variant="full"
                      placeholder="Describe what needs to change..."
                      onChange={field.onChange}
                      onSubmit={() => form.handleSubmit(onSubmit)()}
                      mentionItems={users.map((u) => ({
                        id: u.id,
                        name: u.name,
                        avatarInitials: u.avatarInitials,
                        avatarColor: u.avatarColor,
                      }))}
                      minHeight="110px"
                    />
                  )}
                />
                <p className="text-[10px] text-muted-foreground">
                  Press Ctrl+Enter / Cmd+Enter in Details to submit.
                </p>
              </div>

              {/* 5. Reference Files Drag & Drop Zone */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Reference Files</Label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(true)
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(false)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(false)
                    if (e.dataTransfer.files) {
                      handleFilesAdded(e.dataTransfer.files)
                    }
                  }}
                  onClick={() => modalFileInputRef.current?.click()}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-3.5 text-center cursor-pointer transition-colors",
                    isDragging
                      ? "border-primary bg-primary/5"
                      : "border-border/80 hover:border-primary/50 hover:bg-muted/30"
                  )}
                >
                  <Upload className="size-5 text-muted-foreground/60 mb-1" />
                  <p className="text-xs font-medium text-foreground">
                    Drop files here or click to browse
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Upload screenshots, mockups, or PDF specs
                  </p>
                  <input
                    ref={modalFileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        handleFilesAdded(e.target.files)
                      }
                      e.target.value = ""
                    }}
                  />
                </div>

                {/* Attached Files List */}
                {modalFiles.length > 0 ? (
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1 pt-1">
                    {modalFiles.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/40 px-2.5 py-1 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Paperclip className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate font-medium">{f.name}</span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            ({f.size})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setModalFiles((prev) => prev.filter((item) => item.id !== f.id))
                          }}
                          className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Remove file ${f.name}`}
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Footer */}
            <DialogFooter className="gap-2 sm:gap-0 border-t border-border/50 pt-3 mt-3 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" className="gap-1.5">
                {editingRevision ? (
                  <>
                    <Pencil className="size-3.5" />
                    <span>Save changes</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5" />
                    <span>{selectedType === "redraw" ? "Create Re-Draw" : "Create revision"}</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
