"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import {
  Activity,
  Check,
  CheckCircle2,
  Circle,
  History,
  MessageSquare,
  Paperclip,
  Pencil,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  EMPTY_DOC,
  RichTextEditorSkeleton,
  RichTextViewer,
  docToPlainText,
} from "@/components/ui/rich-text-editor"

const RichTextEditor = dynamic(
  () =>
    import("@/components/ui/rich-text-editor").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <RichTextEditorSkeleton /> }
)
import type { TaskRolePermissions } from "@/lib/permissions"
import type {
  AttachmentFile,
  Role,
  StaffUser,
  Task,
  TaskActivityEvent,
  TaskComment,
} from "@/types"
import { cn } from "cn"
import { formatRelativeTimestamp, parseTimestampMs } from "./types"

type ActivityFilter = "all" | "comments" | "status"

interface TimelineItem {
  id: string
  kind: "comment" | "system" | "qa"
  timestamp: string
  sortMs: number
  comment?: TaskComment
  event?: TaskActivityEvent
}

interface TaskActivitySidebarProps {
  task: Task
  users: StaffUser[]
  currentActorName: string
  currentRole: Role
  permissions: TaskRolePermissions
  nowMs: number | null
  onAddComment: (payload: {
    content: string
    richContent?: Record<string, unknown>
    mentions: string[]
    attachments: AttachmentFile[]
    isQaRelated: boolean
  }) => void
  onEditComment: (
    commentId: string,
    content: string,
    richContent?: Record<string, unknown>
  ) => void
  onDeleteComment: (commentId: string) => void
  onToggleResolved: (commentId: string) => void
}

function extractMentionIdsFromDoc(doc: Record<string, unknown>): string[] {
  const ids = new Set<string>()
  function walk(node: unknown) {
    if (!node || typeof node !== "object") return
    const obj = node as Record<string, unknown>
    if (obj.type === "mention" && obj.attrs && typeof obj.attrs === "object") {
      const id = (obj.attrs as Record<string, unknown>).id
      if (typeof id === "string" && id) ids.add(id)
    }
    if (Array.isArray(obj.content)) {
      for (const child of obj.content) walk(child)
    }
  }
  walk(doc)
  return Array.from(ids)
}

function renderCommentWithMentions(content: string): React.ReactNode {
  const regex = /(@[A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+)?)/g
  const parts = content.split(regex)
  return parts.map((part, i) => {
    if (part.startsWith("@") && part.length > 1) {
      return (
        <span
          key={i}
          className="rounded bg-primary/15 px-1 py-0.5 font-medium text-primary"
        >
          {part}
        </span>
      )
    }
    return <React.Fragment key={i}>{part}</React.Fragment>
  })
}

export function TaskActivitySidebar({
  task,
  users,
  currentActorName,
  currentRole,
  permissions,
  nowMs,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onToggleResolved,
}: TaskActivitySidebarProps) {
  const [filter, setFilter] = React.useState<ActivityFilter>("all")
  const [draftDoc, setDraftDoc] =
    React.useState<Record<string, unknown>>(EMPTY_DOC)
  const [pendingAttachments, setPendingAttachments] = React.useState<
    AttachmentFile[]
  >([])
  const [editingCommentId, setEditingCommentId] = React.useState<string | null>(
    null
  )
  const [editDoc, setEditDoc] =
    React.useState<Record<string, unknown>>(EMPTY_DOC)

  const feedScrollRef = React.useRef<HTMLDivElement | null>(null)
  const composerFormRef = React.useRef<HTMLFormElement | null>(null)
  const isNearBottomRef = React.useRef(true)

  // Build unified chronological timeline (oldest → newest at bottom)
  const allItems = React.useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = []
    for (const ev of task.activity ?? []) {
      items.push({
        id: ev.id,
        kind: ev.type === "qa" ? "qa" : "system",
        timestamp: ev.timestamp,
        sortMs: parseTimestampMs(ev.timestamp),
        event: ev,
      })
    }
    for (const c of task.comments) {
      items.push({
        id: c.id,
        kind: "comment",
        timestamp: c.createdAt,
        sortMs: parseTimestampMs(c.createdAt),
        comment: c,
      })
    }
    return items.sort((a, b) => a.sortMs - b.sortMs)
  }, [task.activity, task.comments])

  const visibleItems = React.useMemo(() => {
    if (filter === "comments") return allItems.filter((i) => i.kind === "comment")
    if (filter === "status")
      return allItems.filter((i) => i.kind === "system" || i.kind === "qa")
    return allItems
  }, [allItems, filter])

  const commentCount = React.useMemo(
    () => allItems.filter((i) => i.kind === "comment").length,
    [allItems]
  )
  const statusHistoryCount = React.useMemo(
    () => allItems.filter((i) => i.kind === "system" || i.kind === "qa").length,
    [allItems]
  )

  const prevFeedRef = React.useRef({
    taskId: task.id,
    count: allItems.length,
  })
  React.useEffect(() => {
    const prev = prevFeedRef.current
    const appendedOnSameTask =
      prev.taskId === task.id && allItems.length > prev.count
    prevFeedRef.current = { taskId: task.id, count: allItems.length }

    if (!appendedOnSameTask) return
    const container = feedScrollRef.current
    if (!container || container.clientHeight === 0) return
    if (!isNearBottomRef.current) return
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" })
  }, [task.id, allItems.length])

  function handleFeedScroll() {
    const container = feedScrollRef.current
    if (!container) return
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight
    isNearBottomRef.current = distanceFromBottom <= 80
  }

  function toggleTaskFileAttachment(fileId: string) {
    const file = (task.evidenceFiles ?? []).find((f) => f.id === fileId)
    if (!file) return
    setPendingAttachments((prev) =>
      prev.some((a) => a.id === file.id)
        ? prev.filter((a) => a.id !== file.id)
        : [...prev, file]
    )
  }

  const hasDraftText = docToPlainText(draftDoc).trim().length > 0

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    const plain = docToPlainText(draftDoc).trim()
    if (!plain && pendingAttachments.length === 0) return
    const mentions = extractMentionIdsFromDoc(draftDoc)
    onAddComment({
      content: plain || `Attached ${pendingAttachments.map((a) => a.name).join(", ")}`,
      richContent: plain ? draftDoc : undefined,
      mentions,
      attachments: pendingAttachments,
      isQaRelated:
        currentRole === "QA Reviewer" ||
        task.status === "QA Review" ||
        task.status === "Re-Draw",
    })
    setDraftDoc(EMPTY_DOC)
    setPendingAttachments([])
  }

  function startEditComment(c: TaskComment) {
    setEditingCommentId(c.id)
    setEditDoc(
      c.richContent ?? {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: c.content }] },
        ],
      }
    )
  }

  function commitEditComment(commentId: string) {
    const plain = docToPlainText(editDoc).trim()
    if (plain) {
      onEditComment(commentId, plain, editDoc)
    }
    setEditingCommentId(null)
  }

  function getInitials(name: string): string {
    const found = users.find((u) => u.name === name)
    if (found) return found.avatarInitials
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()
  }

  function getAvatarColor(name: string): string {
    const found = users.find((u) => u.name === name)
    return found?.avatarColor ?? "bg-primary"
  }

  return (
    <aside
      aria-label="Task activity and comments"
      className="flex h-full min-h-0 flex-col bg-muted/30"
    >
      {/* Header & filter tabs */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2.5">
        <span className="text-xs font-semibold text-foreground">Activity</span>
        <div
          role="tablist"
          aria-label="Activity filter"
          className="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5 text-[11px]"
        >
          {(
            [
              { id: "all", label: "All", count: allItems.length },
              { id: "comments", label: "Comments", count: commentCount },
              { id: "status", label: "Status History", count: statusHistoryCount },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === tab.id
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[10px] opacity-75">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Timeline feed (own scroll) */}
      <div
        ref={feedScrollRef}
        onScroll={handleFeedScroll}
        className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
      >
        {visibleItems.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 text-center">
            {filter === "comments" ? (
              <MessageSquare className="size-6 text-muted-foreground/50" />
            ) : (
              <History className="size-6 text-muted-foreground/50" />
            )}
            <p className="text-xs text-muted-foreground">
              {filter === "comments"
                ? "No comments yet. Start the conversation below."
                : filter === "status"
                  ? "No status history recorded yet."
                  : "No activity recorded yet."}
            </p>
            {filter === "comments" && permissions.canComment ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  composerFormRef.current
                    ?.querySelector<HTMLElement>('[contenteditable="true"]')
                    ?.focus({ preventScroll: true })
                }
              >
                Write first comment
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => {
              if (item.kind === "comment" && item.comment) {
                const c = item.comment
                const isOwn =
                  c.authorName === currentActorName ||
                  currentRole === "Super Admin"
                const isEditing = editingCommentId === c.id

                return (
                  <div
                    key={c.id}
                    className={cn(
                      "rounded-lg border p-2.5 text-xs transition-colors",
                      c.resolved
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-border bg-card"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white",
                            getAvatarColor(c.authorName)
                          )}
                        >
                          {getInitials(c.authorName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-semibold text-foreground">
                              {c.authorName}
                            </span>
                            {c.isQaRelated ? (
                              <Badge
                                variant={c.resolved ? "secondary" : "outline"}
                                className="h-4 px-1 text-[9px]"
                              >
                                QA
                              </Badge>
                            ) : null}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {formatRelativeTimestamp(c.createdAt, nowMs)}
                            {c.editedAt ? " (edited)" : ""}
                          </div>
                        </div>
                      </div>

                      {/* Comment actions */}
                      <div className="flex shrink-0 items-center gap-0.5">
                        {c.isQaRelated && permissions.canResolveQaComment ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => onToggleResolved(c.id)}
                            aria-label={
                              c.resolved
                                ? "Reopen QA comment"
                                : "Mark QA comment resolved"
                            }
                            title={
                              c.resolved
                                ? "Resolved (click to reopen)"
                                : "Mark as resolved"
                            }
                          >
                            {c.resolved ? (
                              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="size-3.5 text-muted-foreground" />
                            )}
                          </Button>
                        ) : null}
                        {isOwn && permissions.canComment ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => startEditComment(c)}
                              aria-label="Edit comment"
                            >
                              <Pencil className="size-3 text-muted-foreground" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => onDeleteComment(c.id)}
                              aria-label="Delete comment"
                            >
                              <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="mt-2.5 space-y-2">
                        <RichTextEditor
                          value={editDoc}
                          format="json"
                          variant="compact"
                          onChange={(out) =>
                            setEditDoc(out as Record<string, unknown>)
                          }
                          onSubmit={() => commitEditComment(c.id)}
                          placeholder="Update comment..."
                          ariaLabel="Edit comment"
                          editorClassName="min-h-[60px] max-h-[160px] text-xs"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground">
                            Ctrl+Enter to save
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => setEditingCommentId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              onClick={() => commitEditComment(c.id)}
                              className="gap-1"
                            >
                              <Check className="size-3" />
                              Save
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : c.richContent ? (
                      <div
                        className={cn(
                          "mt-2",
                          c.resolved && "opacity-60 line-through"
                        )}
                      >
                        <RichTextViewer
                          value={c.richContent}
                          className="text-xs"
                        />
                      </div>
                    ) : (
                      <p
                        className={cn(
                          "mt-2 whitespace-pre-wrap leading-relaxed text-foreground/90",
                          c.resolved && "text-muted-foreground line-through"
                        )}
                      >
                        {renderCommentWithMentions(c.content)}
                      </p>
                    )}

                    {c.attachments && c.attachments.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {c.attachments.map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                          >
                            <Paperclip className="size-2.5" />
                            <span className="max-w-[140px] truncate">
                              {att.name}
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              }

              // System or QA event
              const ev = item.event!
              const isQa = ev.type === "qa"
              return (
                <div
                  key={ev.id}
                  className="flex items-start gap-2 px-1 text-[11px] leading-snug text-muted-foreground"
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                      isQa
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "border-border bg-background text-muted-foreground"
                    )}
                  >
                    {isQa ? (
                      <ShieldAlert className="size-3" />
                    ) : (
                      <Activity className="size-3" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div>
                      <span className="font-medium text-foreground">
                        {ev.actorName}
                      </span>{" "}
                      <span>{ev.action}</span>
                      {ev.fromValue && ev.toValue ? (
                        <span className="ml-1 inline-flex flex-wrap items-center gap-1">
                          <span className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                            {ev.fromValue}
                          </span>
                          <span>→</span>
                          <span className="rounded bg-primary/10 px-1 py-0.5 text-[10px] font-medium text-primary">
                            {ev.toValue}
                          </span>
                        </span>
                      ) : ev.toValue ? (
                        <span className="ml-1 rounded bg-muted px-1 py-0.5 text-[10px] font-medium text-foreground">
                          {ev.toValue}
                        </span>
                      ) : null}
                    </div>
                    {ev.detail ? (
                      <p className="mt-0.5 rounded border border-border/60 bg-background/70 px-2 py-1 text-[11px] text-foreground/80">
                        {ev.detail}
                      </p>
                    ) : null}
                    <div className="mt-0.5 text-[10px] text-muted-foreground/80">
                      {formatRelativeTimestamp(ev.timestamp, nowMs)}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Pinned Comment Composer */}
      <form
        ref={composerFormRef}
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-border bg-card p-3"
      >
          {pendingAttachments.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {pendingAttachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px]"
                >
                  <Paperclip className="size-3 text-primary" />
                  <span className="max-w-[140px] truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) =>
                        prev.filter((a) => a.id !== att.id)
                      )
                    }
                    aria-label={`Remove attachment ${att.name}`}
                    className="hover:text-destructive"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <RichTextEditor
            value={draftDoc}
            format="json"
            variant="comment"
            onChange={(out) => setDraftDoc(out as Record<string, unknown>)}
            onSubmit={() => handleSubmit()}
            showSendButton
            canSubmit={hasDraftText || pendingAttachments.length > 0}
            mentionItems={users.map((u) => ({
              id: u.id,
              name: u.name,
              avatarInitials: u.avatarInitials,
              avatarColor: u.avatarColor,
            }))}
            attachableFiles={(task.evidenceFiles ?? []).map((f) => ({
              id: f.id,
              name: f.name,
              size: f.size,
              subtitle: f.uploadedBy,
            }))}
            attachedFileIds={pendingAttachments.map((a) => a.id)}
            onToggleAttachFile={(file) => toggleTaskFileAttachment(file.id)}
            placeholder="Write a comment… (Ctrl+Enter to send)"
            ariaLabel="Add comment"
            minHeight="104px"
            maxHeight="200px"
            editorClassName="text-xs"
          />
        </form>
    </aside>
  )
}
