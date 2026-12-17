"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowLeft,
  CheckCheck,
  CornerDownRight,
  Edit2,
  ExternalLink,
  MessageSquare,
  Paperclip,
  Reply,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { useAppState } from "@/components/providers/app-state-provider"
import { PageHeader } from "@/components/shared"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import {
  EMPTY_DOC,
  RichTextEditorSkeleton,
  docToPlainText,
} from "@/components/ui/rich-text-editor"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const RichTextEditor = dynamic(
  () =>
    import("@/components/ui/rich-text-editor").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <RichTextEditorSkeleton /> }
)
import { useStore } from "@/lib/store"
import type { ChatMessage, ChatMessageAttachment, ChatThread } from "@/types"
import { cn } from "cn"

const CURRENT_USER_ID = "usr-admin"

function renderMessageWithMentions(content: string): React.ReactNode {
  const regex = /(@[A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+)?)/g
  const parts = content.split(regex)
  return parts.map((part, idx) => {
    if (part.startsWith("@") && part.length > 1) {
      return (
        <span
          key={idx}
          className="rounded bg-primary/20 px-1 py-0.5 font-semibold underline decoration-primary/40"
        >
          {part}
        </span>
      )
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>
  })
}

export default function ChatsPage() {
  const { setUnreadMessagesCount } = useAppState()
  const {
    chatThreads,
    projects,
    users,
    sendMessage,
    editMessage,
    deleteMessage,
    markThreadRead,
  } = useStore()

  // Thread list state
  const [activeId, setActiveId] = React.useState<string>("")
  const [search, setSearch] = React.useState("")
  const [threadFilter, setThreadFilter] = React.useState<"all" | "unread">("all")
  const [mobileShowThread, setMobileShowThread] = React.useState(false)
  const [activeThreadUnreadIds, setActiveThreadUnreadIds] = React.useState<
    Set<string>
  >(() => new Set())

  // Composer state
  const [draftDoc, setDraftDoc] = React.useState<Record<string, unknown>>(EMPTY_DOC)
  const [replyingTo, setReplyingTo] = React.useState<{
    id: string
    author: string
    preview: string
  } | null>(null)

  // Edit / delete message state
  const [editingMsg, setEditingMsg] = React.useState<ChatMessage | null>(null)
  const [editDoc, setEditDoc] = React.useState<Record<string, unknown>>(EMPTY_DOC)
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = React.useState<
    string | null
  >(null)

  const feedEndRef = React.useRef<HTMLDivElement | null>(null)

  const filteredThreads = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return chatThreads
    return chatThreads.filter(
      (t) =>
        t.projectName.toLowerCase().includes(q) ||
        t.brandName.toLowerCase().includes(q) ||
        t.lastMessagePreview.toLowerCase().includes(q)
    )
  }, [chatThreads, search])

  const unreadThreads = React.useMemo(
    () => filteredThreads.filter((t) => t.unreadCount > 0),
    [filteredThreads]
  )

  const readThreads = React.useMemo(
    () => filteredThreads.filter((t) => t.unreadCount === 0),
    [filteredThreads]
  )

  const totalUnreadThreadsCount = React.useMemo(
    () => chatThreads.filter((t) => t.unreadCount > 0).length,
    [chatThreads]
  )

  const activeThread = React.useMemo(
    () => chatThreads.find((t) => t.id === activeId) ?? chatThreads[0],
    [chatThreads, activeId]
  )

  const activeProjectExists = React.useMemo(
    () => Boolean(projects.find((p) => p.id === activeThread?.projectId)),
    [projects, activeThread?.projectId]
  )

  const effectiveUnreadMsgIds = React.useMemo(() => {
    if (!activeThread) return new Set<string>()
    if (activeThread.unreadCount > 0) {
      return new Set(
        activeThread.messages
          .filter((m) => m.senderId !== CURRENT_USER_ID)
          .map((m) => m.id)
      )
    }
    return activeThreadUnreadIds
  }, [activeThread, activeThreadUnreadIds])

  const firstUnreadMsgIndex = React.useMemo(() => {
    if (!activeThread || effectiveUnreadMsgIds.size === 0) return -1
    return activeThread.messages.findIndex((m) =>
      effectiveUnreadMsgIds.has(m.id)
    )
  }, [activeThread, effectiveUnreadMsgIds])

  React.useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [activeThread?.id, activeThread?.messages.length])

  function selectThread(threadId: string) {
    const target = chatThreads.find((t) => t.id === threadId)
    if (target && target.unreadCount > 0) {
      setActiveThreadUnreadIds(
        new Set(
          target.messages
            .filter((m) => m.senderId !== CURRENT_USER_ID)
            .map((m) => m.id)
        )
      )
    } else {
      setActiveThreadUnreadIds(new Set())
    }
    setActiveId(threadId)
    setMobileShowThread(true)
    setReplyingTo(null)
    markThreadRead(threadId)
    const totalUnread = chatThreads
      .filter((t) => t.id !== threadId)
      .reduce((acc, t) => acc + t.unreadCount, 0)
    setUnreadMessagesCount(totalUnread)
  }

  function handleSendMessage(e?: React.FormEvent) {
    e?.preventDefault()
    if (!activeThread) return
    const plain = docToPlainText(draftDoc).trim()
    if (!plain) return

    sendMessage(activeThread.id, plain, CURRENT_USER_ID, undefined, {
      richContent: draftDoc,
      replyToId: replyingTo?.id,
      replyToAuthor: replyingTo?.author,
      replyToPreview: replyingTo?.preview,
    })

    setDraftDoc(EMPTY_DOC)
    setReplyingTo(null)
    setActiveThreadUnreadIds(new Set())
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingMsg || !activeThread) return
    const plain = docToPlainText(editDoc).trim()
    if (!plain) return
    editMessage(activeThread.id, editingMsg.id, plain, editDoc)
    setEditingMsg(null)
    toast.success("Message updated")
  }

  function renderThreadItem(thread: ChatThread) {
    const isSelected = thread.id === activeThread?.id
    const isUnread = thread.unreadCount > 0
    return (
      <button
        key={thread.id}
        type="button"
        onClick={() => selectThread(thread.id)}
        className={cn(
          "flex w-full min-w-0 flex-col gap-1.5 border-l-[3px] px-3.5 py-3 text-left transition-colors",
          isUnread
            ? "border-l-[#1F63C8] bg-sky-50/50 hover:bg-sky-50/90 dark:border-l-sky-400 dark:bg-sky-950/20 dark:hover:bg-sky-950/35"
            : "border-l-transparent hover:bg-muted/50",
          isSelected && "bg-accent/80 hover:bg-accent/80 dark:bg-accent/70"
        )}
      >
        <div className="flex w-full min-w-0 items-center justify-between gap-2">
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {isUnread ? (
              <span
                className="size-2 shrink-0 rounded-full bg-[#1F63C8] dark:bg-sky-400"
                aria-label="Unread"
              />
            ) : null}
            <span
              className={cn(
                "truncate text-sm text-foreground",
                isUnread ? "font-semibold" : "font-medium"
              )}
            >
              {thread.projectName}
            </span>
          </span>
          <span
            className={cn(
              "shrink-0 whitespace-nowrap text-[11px]",
              isUnread
                ? "font-medium text-[#1F63C8] dark:text-sky-400"
                : "text-muted-foreground"
            )}
          >
            {thread.lastMessageAt}
          </span>
        </div>
        <div className="flex w-full min-w-0 items-center justify-between gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-xs",
              isUnread
                ? "font-medium text-foreground/85"
                : "text-muted-foreground"
            )}
          >
            {thread.lastMessagePreview}
          </span>
          {isUnread ? (
            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#1F63C8] px-1.5 text-[10px] font-semibold text-white tabular-nums dark:bg-sky-500 dark:text-slate-950">
              {thread.unreadCount}
            </span>
          ) : null}
        </div>
        <div className="pt-0.5">
          <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
            {thread.brandName}
          </Badge>
        </div>
      </button>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Project Chats"
        description="Real-time internal project threads with replies, @mentions, and deliverable attachments."
        badge={<Badge variant="secondary">{chatThreads.length} threads</Badge>}
      />

      {chatThreads.length === 0 ? (
        <div className="flex h-96 flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MessageSquare className="size-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-foreground">
            No Project Chat Threads Yet
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            Start a new channel above or create a delivery project in{" "}
            <Link href="/projects" className="text-primary underline">
              Projects
            </Link>{" "}
            to initiate team messaging.
          </p>
        </div>
      ) : (
        <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-border bg-card lg:h-[calc(100vh-210px)] lg:grid-cols-12">
          {/* Left Pane: Conversation List */}
          <div
            className={cn(
              "flex min-h-0 flex-col border-r border-border lg:col-span-4",
              mobileShowThread ? "hidden lg:flex" : "flex"
            )}
          >
            <div className="space-y-2 border-b border-border p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search project threads..."
                  aria-label="Search project threads"
                  className="h-8 pl-8 text-sm"
                />
              </div>
              <div className="inline-flex w-full rounded-lg bg-muted/70 p-0.5">
                <button
                  type="button"
                  onClick={() => setThreadFilter("all")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                    threadFilter === "all"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>All</span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {chatThreads.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setThreadFilter("unread")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                    threadFilter === "unread"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>Unread</span>
                  {totalUnreadThreadsCount > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1F63C8] px-1 text-[10px] font-semibold text-white tabular-nums dark:bg-sky-500 dark:text-slate-950">
                      {totalUnreadThreadsCount}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {threadFilter === "unread" ? (
                unreadThreads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No unread project chats.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {unreadThreads.map((thread) => renderThreadItem(thread))}
                  </div>
                )
              ) : filteredThreads.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No matching project channels found.
                </div>
              ) : (
                <div>
                  {unreadThreads.length > 0 ? (
                    <div>
                      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-muted/40 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-xs">
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                          <span className="size-1.5 rounded-full bg-[#1F63C8] dark:bg-sky-400" />
                          Unread
                        </span>
                        <span className="tabular-nums text-[11px] font-medium text-muted-foreground">
                          {unreadThreads.length}
                        </span>
                      </div>
                      <div className="divide-y divide-border border-b border-border">
                        {unreadThreads.map((thread) => renderThreadItem(thread))}
                      </div>
                    </div>
                  ) : null}

                  {readThreads.length > 0 ? (
                    <div>
                      {unreadThreads.length > 0 ? (
                        <div className="sticky top-0 z-10 border-b border-border bg-muted/50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-xs">
                          All Chats
                        </div>
                      ) : null}
                      <div className="divide-y divide-border">
                        {readThreads.map((thread) => renderThreadItem(thread))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Active Message Thread (+ optional Info drawer) */}
          <div
            className={cn(
              "flex min-h-0 flex-col lg:col-span-8",
              mobileShowThread ? "flex" : "hidden lg:flex"
            )}
          >
            {activeThread ? (
              <div className="flex min-h-0 flex-1 overflow-hidden">
                {/* Main Thread Column */}
                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                  {/* Thread header */}
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setMobileShowThread(false)}
                        className="lg:hidden"
                        aria-label="Back to threads"
                      >
                        <ArrowLeft className="size-4" />
                      </Button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {activeProjectExists ? (
                            <Link
                              href={`/projects/${activeThread.projectId}`}
                              className="inline-flex min-w-0 items-center gap-1 truncate text-sm font-semibold text-foreground hover:text-primary"
                            >
                              <span className="truncate">
                                {activeThread.projectName}
                              </span>
                              <ExternalLink className="size-3 shrink-0 opacity-60" />
                            </Link>
                          ) : (
                            <h2 className="truncate text-sm font-semibold text-foreground">
                              {activeThread.projectName}
                            </h2>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {activeThread.brandName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="min-h-0 flex-1 overflow-y-auto p-4">
                    <div className="space-y-4">
                      {activeThread.messages.length === 0 ? (
                        <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
                          No messages in this project channel yet. Send the first update below.
                        </div>
                      ) : (
                        activeThread.messages.map((msg, msgIndex) => {
                          const isSelf = msg.senderId === CURRENT_USER_ID
                          const isUnreadMsg = effectiveUnreadMsgIds.has(msg.id)
                          const showUnreadDivider =
                            msgIndex === firstUnreadMsgIndex
                          const readers = users.filter((u) =>
                            msg.readByIds.includes(u.id)
                          )
                          const msgAttachments: ChatMessageAttachment[] = [
                            ...(msg.attachment
                              ? [{ id: `${msg.id}-att`, name: msg.attachment }]
                              : []),
                            ...(msg.attachments ?? []),
                          ]
                          const isConfirmingDelete =
                            confirmDeleteMsgId === msg.id

                          return (
                            <React.Fragment key={msg.id}>
                              {showUnreadDivider ? (
                                <div className="flex items-center gap-3 py-1.5">
                                  <div className="h-px flex-1 bg-border" />
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F63C8]/25 bg-card px-2.5 py-0.5 text-[11px] font-medium text-[#1F63C8] shadow-2xs dark:border-sky-400/30 dark:text-sky-300">
                                    <span className="size-1.5 rounded-full bg-[#1F63C8] dark:bg-sky-400" />
                                    New · Unread
                                  </span>
                                  <div className="h-px flex-1 bg-border" />
                                </div>
                              ) : null}
                              <div
                                className={cn(
                                  "group flex items-start gap-2.5",
                                  isSelf && "flex-row-reverse"
                                )}
                              >
                                <Avatar className="size-7 shrink-0">
                                  <AvatarFallback
                                    className={cn(
                                      "text-[10px] font-semibold",
                                      isSelf
                                        ? "bg-[#1F63C8] text-white dark:bg-sky-600"
                                        : isUnreadMsg
                                          ? "bg-sky-100 text-[#1F63C8] dark:bg-sky-500/20 dark:text-sky-300"
                                          : "bg-muted text-muted-foreground"
                                    )}
                                  >
                                    {msg.senderInitials}
                                  </AvatarFallback>
                                </Avatar>

                              <div
                                className={cn(
                                  "flex max-w-[78%] flex-col space-y-1",
                                  isSelf ? "items-end text-right" : "items-start"
                                )}
                              >
                                <div
                                  className={cn(
                                    "flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground",
                                    isSelf && "flex-row-reverse"
                                  )}
                                >
                                  <span className="font-semibold text-foreground">
                                    {msg.senderName}
                                  </span>
                                  <span>{msg.timestamp}</span>
                                  {isUnreadMsg ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-[#1F63C8] dark:bg-sky-500/20 dark:text-sky-300">
                                      <span className="size-1.5 rounded-full bg-[#1F63C8] dark:bg-sky-400" />
                                      Unread
                                    </span>
                                  ) : null}
                                  {msg.edited ? (
                                    <span className="italic">(edited)</span>
                                  ) : null}

                                  {/* Hover actions */}
                                  <div
                                    className={cn(
                                      "flex items-center gap-0.5 transition-opacity",
                                      isConfirmingDelete
                                        ? "opacity-100"
                                        : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                                    )}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingTo({
                                          id: msg.id,
                                          author: msg.senderName,
                                          preview: msg.content.slice(0, 80),
                                        })
                                      }}
                                      title="Reply"
                                      aria-label="Reply to message"
                                      className="rounded p-1 hover:bg-muted hover:text-foreground"
                                    >
                                      <Reply className="size-3" />
                                    </button>

                                    {isSelf ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingMsg(msg)
                                            setEditDoc(
                                              msg.richContent ?? {
                                                type: "doc",
                                                content: [
                                                  {
                                                    type: "paragraph",
                                                    content: [
                                                      {
                                                        type: "text",
                                                        text: msg.content,
                                                      },
                                                    ],
                                                  },
                                                ],
                                              }
                                            )
                                          }}
                                          title="Edit"
                                          aria-label="Edit message"
                                          className="rounded p-1 hover:bg-muted hover:text-foreground"
                                        >
                                          <Edit2 className="size-3" />
                                        </button>
                                        {isConfirmingDelete ? (
                                          <span className="inline-flex items-center gap-1 rounded border border-destructive/30 bg-destructive/10 px-1.5 py-0.5 text-[10px]">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                deleteMessage(
                                                  activeThread.id,
                                                  msg.id
                                                )
                                                setConfirmDeleteMsgId(null)
                                                toast.success("Message deleted")
                                              }}
                                              className="font-semibold text-destructive hover:underline"
                                            >
                                              Delete
                                            </button>
                                            <span>/</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setConfirmDeleteMsgId(null)
                                              }
                                              className="hover:text-foreground"
                                            >
                                              Cancel
                                            </button>
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setConfirmDeleteMsgId(msg.id)
                                            }
                                            title="Delete"
                                            aria-label="Delete message"
                                            className="rounded p-1 hover:bg-muted hover:text-destructive"
                                          >
                                            <Trash2 className="size-3" />
                                          </button>
                                        )}
                                      </>
                                    ) : null}
                                  </div>
                                </div>

                                {/* Quoted reply preview */}
                                {msg.replyToAuthor ? (
                                  <div
                                    className={cn(
                                      "flex max-w-full items-center gap-1.5 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground",
                                      isSelf && "flex-row-reverse"
                                    )}
                                  >
                                    <CornerDownRight className="size-3 shrink-0 text-primary" />
                                    <span className="shrink-0 font-medium text-foreground">
                                      {msg.replyToAuthor}:
                                    </span>
                                    <span className="truncate">
                                      {msg.replyToPreview}
                                    </span>
                                  </div>
                                ) : null}

                                {/* Message bubble */}
                                <div
                                  className={cn(
                                    "inline-block rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed",
                                    isSelf
                                      ? "bg-[#1F63C8] text-white shadow-2xs dark:bg-sky-600 dark:text-white"
                                      : isUnreadMsg
                                        ? "border border-sky-200/80 border-l-[3px] border-l-[#1F63C8] bg-sky-50/70 text-slate-900 shadow-2xs dark:border-sky-800/60 dark:border-l-sky-400 dark:bg-sky-950/30 dark:text-slate-100"
                                        : "border border-border/50 bg-muted/75 text-foreground"
                                  )}
                                >
                                  {msg.richContent ? (
                                    <RichTextEditor
                                      value={msg.richContent}
                                      readOnly
                                      className="border-0 bg-transparent shadow-none"
                                      editorClassName={cn(
                                        "min-h-0 max-h-none overflow-visible p-0 text-sm leading-relaxed",
                                        isSelf
                                          ? "text-white prose-invert"
                                          : isUnreadMsg
                                            ? "text-slate-900 dark:text-slate-100"
                                            : "text-foreground"
                                      )}
                                    />
                                  ) : (
                                    <span className="whitespace-pre-wrap">
                                      {renderMessageWithMentions(msg.content)}
                                    </span>
                                  )}
                                </div>

                                {/* Attachments */}
                                {msgAttachments.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {msgAttachments.map((att) => (
                                      <span
                                        key={att.id}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-foreground shadow-2xs"
                                      >
                                        <Paperclip className="size-3 text-primary" />
                                        <span className="max-w-[180px] truncate font-medium">
                                          {att.name}
                                        </span>
                                        {att.size ? (
                                          <span className="text-[10px] text-muted-foreground">
                                            {att.size}
                                          </span>
                                        ) : null}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}

                                {/* Read Receipts */}
                                {isSelf && readers.length > 0 ? (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
                                        <CheckCheck className="size-3.5 text-primary" />
                                        <span>Read by {readers.length}</span>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="left">
                                      Read by:{" "}
                                      {readers.map((r) => r.name).join(", ")}
                                    </TooltipContent>
                                  </Tooltip>
                                ) : null}
                              </div>
                            </div>
                            </React.Fragment>
                          )
                        })
                      )}
                      <div ref={feedEndRef} />
                    </div>
                  </div>

                  {/* Message Composer (Rich Text) */}
                  <form
                    onSubmit={handleSendMessage}
                    className="relative shrink-0 border-t border-border bg-card p-3"
                  >
                    {/* Replying to banner */}
                    {replyingTo ? (
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-xs">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <CornerDownRight className="size-3.5 shrink-0 text-primary" />
                          <span className="shrink-0 font-semibold">
                            Replying to {replyingTo.author}
                          </span>
                          <span className="truncate text-muted-foreground">
                            “{replyingTo.preview}”
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(null)}
                          aria-label="Cancel reply"
                          className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ) : null}

                    <RichTextEditor
                      value={draftDoc}
                      format="json"
                      variant="full"
                      onChange={(out) =>
                        setDraftDoc(out as Record<string, unknown>)
                      }
                      onSubmit={() => handleSendMessage()}
                      canSubmit={Boolean(docToPlainText(draftDoc).trim())}
                      placeholder={`Message ${activeThread.projectName}… (Ctrl+Enter to send)`}
                      ariaLabel="Message text"
                      minHeight="120px"
                      editorClassName="max-h-[220px] text-sm"
                    />
                  </form>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Edit Message Modal */}
      <Dialog
        open={Boolean(editingMsg)}
        onOpenChange={(open) => !open && setEditingMsg(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Message</DialogTitle>
            <DialogDescription>
              Update your message content in {activeThread?.projectName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <RichTextEditor
              value={editDoc}
              format="json"
              variant="full"
              onChange={(out) => setEditDoc(out as Record<string, unknown>)}
              onSubmit={() => handleSaveEdit({ preventDefault: () => {} } as React.FormEvent)}
              placeholder="Update message..."
              ariaLabel="Edit message"
              minHeight="120px"
              editorClassName="max-h-[240px] text-sm"
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingMsg(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
