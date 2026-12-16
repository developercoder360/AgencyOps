"use client"

import * as React from "react"
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Lock,
  MoreHorizontal,
  Pencil,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FilePreviewDialog, FileUploadDialog } from "@/components/files"
import { useAppState } from "@/components/providers/app-state-provider"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  downloadFilesAsMockZip,
  downloadSingleFile,
  formatFileSize,
  isImageFileItem,
} from "@/lib/files/format"
import { useStore } from "@/lib/store"
import type { FileItem } from "@/types/files"
import type { AttachmentFile, Task } from "@/types"
import { cn } from "cn"

function parseApproxBytes(sizeLabel: string): number {
  const m = sizeLabel.match(/([\d.]+)\s*(B|KB|MB|GB)/i)
  if (!m) return 0
  const val = parseFloat(m[1])
  if (Number.isNaN(val)) return 0
  const unit = m[2].toUpperCase()
  if (unit === "GB") return Math.round(val * 1024 * 1024 * 1024)
  if (unit === "MB") return Math.round(val * 1024 * 1024)
  if (unit === "KB") return Math.round(val * 1024)
  return Math.round(val)
}

interface TaskAttachmentsProps {
  currentTaskId: string
  allTasks: Task[]
  files: AttachmentFile[]
  canUpload: boolean
  canDelete: boolean
  onUploadFiles: (
    files: { name: string; size: string; type: string; previewUrl?: string }[]
  ) => void
  onRenameFile: (fileId: string, nextName: string) => void
  onShareFileToTasks: (file: AttachmentFile, targetTaskIds: string[]) => void
  onToggleVisibility: (fileId: string, clientVisible: boolean) => void
  onRemoveFile: (fileId: string) => void
}

function isImageFile(file: AttachmentFile): boolean {
  return (
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name)
  )
}

function FileTypeIcon({ file }: { file: AttachmentFile }) {
  if (isImageFile(file)) {
    return <FileImage className="size-5 text-primary" />
  }
  if (/\.pdf$/i.test(file.name) || file.type.includes("pdf")) {
    return <FileText className="size-5 text-rose-600 dark:text-rose-400" />
  }
  if (/\.(csv|xlsx?|xls)$/i.test(file.name)) {
    return (
      <FileSpreadsheet className="size-5 text-emerald-600 dark:text-emerald-400" />
    )
  }
  if (/\.(zip|rar|tar|gz)$/i.test(file.name)) {
    return <FileArchive className="size-5 text-amber-600 dark:text-amber-400" />
  }
  if (/\.(tsx?|jsx?|json|css|html)$/i.test(file.name)) {
    return <FileCode2 className="size-5 text-violet-600 dark:text-violet-400" />
  }
  return <FileText className="size-5 text-muted-foreground" />
}

export function TaskAttachments({
  currentTaskId,
  allTasks,
  files,
  canUpload,
  canDelete,
  onUploadFiles,
  onRenameFile,
  onShareFileToTasks,
  onToggleVisibility,
  onRemoveFile,
}: TaskAttachmentsProps) {
  const { files: storeFiles, users, addFiles } = useStore()
  const { activeUserId } = useAppState()
  const [dragging, setDragging] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [previewFileId, setPreviewFileId] = React.useState<string | null>(null)
  const [renameTarget, setRenameTarget] = React.useState<AttachmentFile | null>(
    null
  )
  const [renameValue, setRenameValue] = React.useState("")
  const [shareTarget, setShareTarget] = React.useState<AttachmentFile | null>(
    null
  )
  const [shareQuery, setShareQuery] = React.useState("")
  const [shareSelectedIds, setShareSelectedIds] = React.useState<string[]>([])
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())

  React.useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev
      const validIds = new Set(files.map((f) => f.id))
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [files])

  function toggleSelect(fileId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(fileId)) next.delete(fileId)
      else next.add(fileId)
      return next
    })
  }

  function toggleSelectAll() {
    if (selectedIds.size === files.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(files.map((f) => f.id)))
    }
  }

  const fileItems = React.useMemo<FileItem[]>(() => {
    return files.map((att) => {
      const matched =
        storeFiles.find(
          (f) => f.scope === "task" && f.scopeId === currentTaskId && f.name === att.name
        ) ?? storeFiles.find((f) => f.name === att.name)

      const matchedUser = users.find((u) => u.name === att.uploadedBy)
      const resolvedUrl = att.previewUrl || matched?.url || ""
      const resolvedThumb = att.previewUrl || matched?.thumbnailUrl

      return {
        id: att.id,
        name: att.name,
        originalName: att.name,
        mimeType:
          att.type ||
          matched?.mimeType ||
          (/\.(pdf)$/i.test(att.name)
            ? "application/pdf"
            : /\.(png)$/i.test(att.name)
              ? "image/png"
              : /\.(jpe?g)$/i.test(att.name)
                ? "image/jpeg"
                : /\.(webp)$/i.test(att.name)
                  ? "image/webp"
                  : "application/octet-stream"),
        size: matched?.size ?? parseApproxBytes(att.size),
        scope: "task",
        scopeId: currentTaskId,
        taskId: currentTaskId,
        clientVisible: Boolean(att.clientVisible),
        url: resolvedUrl,
        thumbnailUrl: resolvedThumb,
        uploadedBy: matchedUser?.id ?? matched?.uploadedBy ?? att.uploadedBy,
        uploadedAt: att.uploadedAt,
      }
    })
  }, [files, storeFiles, users, currentTaskId])

  const previewFileItem = React.useMemo(
    () => (previewFileId ? fileItems.find((f) => f.id === previewFileId) ?? null : null),
    [previewFileId, fileItems]
  )

  const previewImageList = React.useMemo(
    () => fileItems.filter((f) => isImageFileItem(f)),
    [fileItems]
  )

  const currentTask = React.useMemo(
    () => allTasks.find((t) => t.id === currentTaskId) ?? null,
    [allTasks, currentTaskId]
  )

  const uploadDestinations = React.useMemo(
    () => [
      {
        key: `task:${currentTaskId}`,
        scope: "task" as const,
        scopeId: currentTaskId,
        label: currentTask
          ? `${currentTask.code} — ${currentTask.title}`
          : "Current Task",
        badge: "Task",
        taskId: currentTaskId,
        projectId: currentTask?.projectId,
      },
    ],
    [currentTaskId, currentTask]
  )

  const shareableTasks = React.useMemo(
    () => allTasks.filter((t) => t.id !== currentTaskId),
    [allTasks, currentTaskId]
  )

  const filteredShareTasks = React.useMemo(() => {
    const q = shareQuery.trim().toLowerCase()
    if (!q) return shareableTasks
    return shareableTasks.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q)
    )
  }, [shareableTasks, shareQuery])

  function processFileList(list: FileList | null) {
    if (!list || list.length === 0) return
    const arr = Array.from(list)
    const pending = arr.map(
      (file) =>
        new Promise<{
          name: string
          size: string
          type: string
          previewUrl?: string
        }>((resolve) => {
          const sizeStr =
            file.size >= 1024 * 1024
              ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.max(1, Math.round(file.size / 1024))} KB`
          if (file.type.startsWith("image/") && file.size < 1.5 * 1024 * 1024) {
            const reader = new FileReader()
            reader.onload = () => {
              resolve({
                name: file.name,
                size: sizeStr,
                type: file.type || "image/png",
                previewUrl:
                  typeof reader.result === "string" ? reader.result : undefined,
              })
            }
            reader.onerror = () => {
              resolve({
                name: file.name,
                size: sizeStr,
                type: file.type || "application/octet-stream",
                previewUrl: URL.createObjectURL(file),
              })
            }
            reader.readAsDataURL(file)
          } else {
            resolve({
              name: file.name,
              size: sizeStr,
              type: file.type || "application/octet-stream",
              previewUrl: URL.createObjectURL(file),
            })
          }
        })
    )
    Promise.all(pending).then((results) => {
      onUploadFiles(results)
    })
  }

  function handleDownloadFile(file: AttachmentFile) {
    const a = document.createElement("a")
    if (file.previewUrl) {
      a.href = file.previewUrl
      a.download = file.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      return
    }
    const blob = new Blob(
      [
        `Attachment: ${file.name}\nSize: ${file.size}\nType: ${file.type}\nUploaded by: ${file.uploadedBy}\nDate: ${file.uploadedAt}\n`,
      ],
      { type: "text/plain;charset=utf-8" }
    )
    const url = URL.createObjectURL(blob)
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function handleConfirmRename(e: React.FormEvent) {
    e.preventDefault()
    if (!renameTarget) return
    const trimmed = renameValue.trim()
    if (!trimmed) return
    onRenameFile(renameTarget.id, trimmed)
    setRenameTarget(null)
    setRenameValue("")
  }

  function handleConfirmShare(e: React.FormEvent) {
    e.preventDefault()
    if (!shareTarget || shareSelectedIds.length === 0) return
    onShareFileToTasks(shareTarget, shareSelectedIds)
    setShareTarget(null)
    setShareSelectedIds([])
    setShareQuery("")
  }

  return (
    <section aria-label="Attachments and evidence" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-2 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-3.5 text-muted-foreground" />
          )}
          <h3 className="text-[13px] font-semibold text-foreground">
            Attachments & Evidence
          </h3>
          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
            {files.length}
          </span>
        </button>
        <div className="flex items-center gap-1.5">
          {!collapsed && files.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={toggleSelectAll}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {selectedIds.size === files.length && files.length > 0
                ? "Deselect all"
                : "Select all"}
            </Button>
          ) : null}
          {canUpload ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setUploadDialogOpen(true)}
              className="gap-1 text-xs text-primary hover:text-primary"
            >
              <Upload className="size-3.5" />
              Upload
            </Button>
          ) : null}
        </div>
      </div>

      {!collapsed && (
        <>
          {/* File Grid or Empty State */}
          {files.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                processFileList(e.dataTransfer.files)
              }}
              onClick={() => canUpload && setUploadDialogOpen(true)}
              className={cn(
                "flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition-colors",
                dragging
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-muted/10 text-muted-foreground hover:bg-muted/20 hover:text-foreground"
              )}
            >
              <Upload className="size-3.5 shrink-0" />
              <span>No attachments yet. Drop files or click to upload.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {files.map((file, idx) => {
                const isImg = isImageFile(file)
                const isSelected = selectedIds.has(file.id)
                const thumbSrc =
                  file.previewUrl ||
                  fileItems[idx]?.thumbnailUrl ||
                  fileItems[idx]?.url ||
                  ""
                return (
                  <div
                    key={file.id}
                    className={cn(
                      "group relative flex flex-col rounded-lg border bg-card p-2 transition-colors hover:border-primary/40 hover:bg-muted/20",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border"
                    )}
                  >
                    <div
                      className={cn(
                        "absolute top-1.5 left-1.5 z-10 rounded bg-background/85 p-0.5 backdrop-blur-xs transition-opacity",
                        isSelected
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(file.id)}
                        aria-label={`Select ${file.name}`}
                      />
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Actions for ${file.name}`}
                          className="absolute top-1 right-1 z-10 size-6 bg-background/80 opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                        >
                          <MoreHorizontal className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          onSelect={() => setPreviewFileId(file.id)}
                        >
                          <Eye className="mr-2 size-3.5" />
                          Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => handleDownloadFile(file)}
                        >
                          <Download className="mr-2 size-3.5" />
                          Download
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => {
                            setRenameTarget(file)
                            setRenameValue(file.name)
                          }}
                        >
                          <Pencil className="mr-2 size-3.5" />
                          Rename
                        </DropdownMenuItem>
                        {shareableTasks.length > 0 ? (
                          <DropdownMenuItem
                            onSelect={() => {
                              setShareTarget(file)
                              setShareQuery("")
                              setShareSelectedIds([])
                            }}
                          >
                            <Share2 className="mr-2 size-3.5" />
                            Share to Task
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem
                          onSelect={() =>
                            onToggleVisibility(file.id, !file.clientVisible)
                          }
                        >
                          {file.clientVisible ? (
                            <Lock className="mr-2 size-3.5" />
                          ) : (
                            <Eye className="mr-2 size-3.5" />
                          )}
                          {file.clientVisible
                            ? "Make internal"
                            : "Make client visible"}
                        </DropdownMenuItem>
                        {canDelete ? (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => onRemoveFile(file.id)}
                            >
                              <Trash2 className="mr-2 size-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <button
                      type="button"
                      onClick={() => setPreviewFileId(file.id)}
                      aria-label={`Preview ${file.name}`}
                      className="flex flex-col items-center gap-1.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex h-[76px] w-full items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
                        {isImg && thumbSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbSrc}
                            alt={file.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <FileTypeIcon file={file} />
                        )}
                      </div>
                      <div className="w-full min-w-0">
                        <div
                          className="truncate text-xs font-medium text-foreground"
                          title={file.name}
                        >
                          {file.name}
                        </div>
                        <div className="flex items-center justify-center gap-1 text-[10px] tabular-nums text-muted-foreground">
                          <span>{file.size}</span>
                          {file.clientVisible ? (
                            <span
                              title="Client visible"
                              className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1 py-0.2 text-[9px] font-medium text-emerald-700 dark:text-emerald-300"
                            >
                              <Eye className="size-2.5" />
                              Client
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Multi-select Bulk Bar */}
          {selectedIds.size > 0 ? (
            <div
              role="region"
              aria-label="Selected task attachments"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-muted/40 px-3 py-2"
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-bold text-primary-foreground">
                  {selectedIds.size}
                </span>
                <span className="font-medium text-foreground">
                  file{selectedIds.size === 1 ? "" : "s"} selected
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setSelectedIds(new Set())}
                  className="h-6 gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                  Clear
                </Button>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    const selected = fileItems.filter((f) =>
                      selectedIds.has(f.id)
                    )
                    if (selected.length > 0) {
                      downloadFilesAsMockZip(selected, "task-attachments.zip")
                    }
                  }}
                  className="h-7 gap-1.5 text-xs"
                >
                  <Download className="size-3.5" />
                  Download ZIP
                </Button>
                {canDelete ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="xs"
                    onClick={() => {
                      const ids = Array.from(selectedIds)
                      for (const id of ids) {
                        onRemoveFile(id)
                      }
                      setSelectedIds(new Set())
                    }}
                    className="h-7 gap-1.5 text-xs"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Drag-and-drop upload zone when files exist */}
          {canUpload && files.length > 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                processFileList(e.dataTransfer.files)
              }}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition-colors",
                dragging
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-muted/15 text-muted-foreground"
              )}
            >
              <Upload className="size-3.5 shrink-0" />
              <span>
                Drop files here or{" "}
                <button
                  type="button"
                  onClick={() => setUploadDialogOpen(true)}
                  className="font-medium text-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  browse
                </button>
              </span>
            </div>
          ) : null}
        </>
      )}

      {/* Rename File Dialog */}
      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRenameTarget(null)
            setRenameValue("")
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename File</DialogTitle>
            <DialogDescription>
              Update the display name for this task attachment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRename} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="task-rename-file">File Name</Label>
              <Input
                id="task-rename-file"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="Enter file name..."
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenameTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!renameValue.trim()}>
                Save Name
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Share File to Task Dialog */}
      <Dialog
        open={Boolean(shareTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setShareTarget(null)
            setShareSelectedIds([])
            setShareQuery("")
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] overflow-hidden sm:max-w-lg">
          <DialogHeader className="min-w-0">
            <DialogTitle>Share File to Task</DialogTitle>
            <DialogDescription className="break-words">
              Search and select any project task to attach &ldquo;
              {shareTarget?.name}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleConfirmShare}
            className="min-w-0 space-y-4 overflow-hidden"
          >
            <div className="min-w-0 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={shareQuery}
                  onChange={(e) => setShareQuery(e.target.value)}
                  placeholder="Search tasks by code, title, or project..."
                  className="h-8 w-full pl-8 text-xs"
                  autoFocus
                />
              </div>

              <div className="h-64 space-y-1 overflow-x-hidden overflow-y-auto rounded-lg border border-border p-1.5">
                {filteredShareTasks.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    No matching tasks found.
                  </div>
                ) : (
                  filteredShareTasks.map((t) => {
                    const isSelected = shareSelectedIds.includes(t.id)
                    const isAlreadyAttached =
                      Boolean(shareTarget) &&
                      (t.evidenceFiles ?? []).some(
                        (ef) => ef.name === shareTarget?.name
                      )

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setShareSelectedIds((prev) =>
                            isSelected
                              ? prev.filter((id) => id !== t.id)
                              : [...prev, t.id]
                          )
                        }
                        className={cn(
                          "flex w-full min-w-0 items-center justify-between gap-2.5 overflow-hidden rounded-md px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted cursor-pointer",
                          isSelected && "bg-primary/10 text-primary"
                        )}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5 overflow-hidden">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-primary">
                              {t.code}
                            </span>
                            <span className="min-w-0 truncate font-medium text-foreground">
                              {t.title}
                            </span>
                          </div>
                          <div className="flex min-w-0 items-center gap-1.5 text-[10px] text-muted-foreground">
                            <span className="truncate">{t.projectName}</span>
                            <span className="shrink-0">·</span>
                            <span className="shrink-0">{t.status}</span>
                            {isAlreadyAttached ? (
                              <Badge
                                variant="secondary"
                                className="h-4 shrink-0 px-1 text-[9px]"
                              >
                                Already attached
                              </Badge>
                            ) : null}
                          </div>
                        </div>

                        <div
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded border",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border"
                          )}
                        >
                          {isSelected ? <Check className="size-3" /> : null}
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShareTarget(null)
                  setShareSelectedIds([])
                  setShareQuery("")
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={shareSelectedIds.length === 0}>
                {shareSelectedIds.length > 1
                  ? `Attach to ${shareSelectedIds.length} Tasks`
                  : "Attach to Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog (same as Project Files) */}
      <FileUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        destinations={uploadDestinations}
        defaultDestinationKey={`task:${currentTaskId}`}
        canManageVisibility
        currentUserId={activeUserId}
        hideDestination
        hideClientVisibility
        onUploadComplete={(items) => {
          addFiles(items)
          onUploadFiles(
            items.map((item) => ({
              name: item.name,
              size: formatFileSize(item.size),
              type: item.mimeType,
              previewUrl: item.url || item.thumbnailUrl,
            }))
          )
        }}
      />

      {/* File / Image / PDF Preview Dialog (same as Project Files) */}
      <FilePreviewDialog
        file={previewFileItem}
        open={Boolean(previewFileItem)}
        onOpenChange={(open) => !open && setPreviewFileId(null)}
        imageList={previewImageList}
        onSelectFile={(f) => setPreviewFileId(f.id)}
        users={users}
        canDownload
        canDelete={canDelete}
        canManageVisibility
        sourceLabel="Task attachment"
        onDownload={(f) => downloadSingleFile(f)}
        onRequestVisibilityToggle={(f, nextVisible) =>
          onToggleVisibility(f.id, nextVisible)
        }
        onRequestDelete={(f) => {
          onRemoveFile(f.id)
          setPreviewFileId(null)
        }}
      />
    </section>
  )
}
