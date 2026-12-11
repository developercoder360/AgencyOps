"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  PauseCircle,
  PlayCircle,
  SendHorizontal,
  ShieldAlert,
  ShieldCheck,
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { TaskRolePermissions } from "@/lib/permissions"
import type { StaffUser, Task } from "@/types"
import { getEffectiveQaStatus } from "./types"

const onHoldSchema = z.object({
  reason: z
    .string()
    .min(5, "Provide a brief reason for putting this task on hold"),
})

const qaFailSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Description is required"),
})

interface TaskWorkflowBarProps {
  task: Task
  users: StaffUser[]
  permissions: TaskRolePermissions
  holdDialogOpen: boolean
  onHoldDialogOpenChange: (open: boolean) => void
  onSubmitOnHold: (reason: string) => void
  onResumeFromHold: () => void
  onUnderQaReview: () => void
  onQaPass: () => void
  onSubmitQaFail: (payload: {
    description: string
    redFlagUserIds: string[]
  }) => void
}

export function TaskWorkflowBar({
  task,
  users,
  permissions,
  holdDialogOpen,
  onHoldDialogOpenChange,
  onSubmitOnHold,
  onResumeFromHold,
  onUnderQaReview,
  onQaPass,
  onSubmitQaFail,
}: TaskWorkflowBarProps) {
  const [underQaConfirmOpen, setUnderQaConfirmOpen] = React.useState(false)
  const [qaPassConfirmOpen, setQaPassConfirmOpen] = React.useState(false)
  const [qaFailOpen, setQaFailOpen] = React.useState(false)
  const [redFlagUsers, setRedFlagUsers] = React.useState<string[]>([])

  const holdForm = useForm<z.infer<typeof onHoldSchema>>({
    resolver: zodResolver(onHoldSchema),
    defaultValues: { reason: task.onHoldReason ?? "" },
  })

  const qaFailForm = useForm<z.infer<typeof qaFailSchema>>({
    resolver: zodResolver(qaFailSchema),
    defaultValues: {
      description: "",
    },
  })

  const qaStatus = getEffectiveQaStatus(task)
  const allRevisionsResolved =
    (task.revisions?.length ?? 0) === 0 ||
    task.revisions.every((r) => Boolean(r.resolved))

  // On Hold visibility
  const showPutOnHold =
    permissions.canPutOnHold &&
    task.status !== "On Hold" &&
    task.status !== "Complete"
  const showResumeHold = permissions.canPutOnHold && task.status === "On Hold"

  // QA workflow visibility (independent of task.status)
  const showUnderQaReview =
    permissions.canSendToQa && qaStatus === "Not Reviewed"
  const showPassQa =
    permissions.canQaReview &&
    (qaStatus === "Under QA Review" || qaStatus === "QA Failed") &&
    allRevisionsResolved
  const showFailedQa =
    permissions.canQaReview && qaStatus === "Under QA Review"
  const showQaActions = showPassQa || showFailedQa

  const hasAnyAction =
    showPutOnHold || showResumeHold || showUnderQaReview || showQaActions

  function openHold() {
    holdForm.reset({ reason: task.onHoldReason ?? "" })
    onHoldDialogOpenChange(true)
  }

  function openQaFail() {
    setRedFlagUsers([])
    qaFailForm.reset({
      description: "",
    })
    setQaFailOpen(true)
  }

  function handleHoldFormSubmit(values: z.infer<typeof onHoldSchema>) {
    onSubmitOnHold(values.reason)
    holdForm.reset({ reason: "" })
    onHoldDialogOpenChange(false)
  }

  function handleQaFailSubmit(values: z.infer<typeof qaFailSchema>) {
    onSubmitQaFail({
      description: values.description.trim(),
      redFlagUserIds: redFlagUsers,
    })
    setQaFailOpen(false)
  }

  const collaboratorIds = React.useMemo(
    () =>
      new Set([
        ...task.assigneeIds,
        ...(task.memberIds ?? []),
      ]),
    [task.assigneeIds, task.memberIds]
  )
  const taskCollaborators = users.filter((u) => collaboratorIds.has(u.id))

  return (
    <>
      {hasAnyAction ? (
        <div
          aria-label="Workflow actions"
          className="flex h-12 shrink-0 items-center justify-between gap-2 border-t border-border bg-card/95 px-4 backdrop-blur-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            {showPutOnHold ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openHold}
                className="gap-1.5 text-xs"
              >
                <PauseCircle className="size-3.5 text-amber-600 dark:text-amber-400" />
                On Hold
              </Button>
            ) : null}

            {showResumeHold ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResumeFromHold}
                className="gap-1.5 text-xs"
              >
                <PlayCircle className="size-3.5 text-primary" />
                Resume Task
              </Button>
            ) : null}

            {showUnderQaReview ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setUnderQaConfirmOpen(true)}
                className="gap-1.5 text-xs"
              >
                <SendHorizontal className="size-3.5 text-violet-600 dark:text-violet-400" />
                Under QA Review
              </Button>
            ) : null}
          </div>

          {showQaActions ? (
            <div className="flex flex-wrap items-center gap-2">
              {showFailedQa ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={openQaFail}
                  className="gap-1.5 text-xs"
                >
                  <ShieldAlert className="size-3.5" />
                  Failed QA
                </Button>
              ) : null}
              {showPassQa ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setQaPassConfirmOpen(true)}
                  className="gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <ShieldCheck className="size-3.5" />
                  Pass QA
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* On Hold Dialog */}
      <Dialog open={holdDialogOpen} onOpenChange={onHoldDialogOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PauseCircle className="size-4 text-amber-600 dark:text-amber-400" />
              Place Task On Hold
            </DialogTitle>
            <DialogDescription>
              Specify the blocker dependency for {task.code}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={holdForm.handleSubmit(handleHoldFormSubmit)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="td-hold-reason">Blocker Reason</Label>
              <Textarea
                id="td-hold-reason"
                rows={3}
                placeholder="e.g., Waiting on client copy sign-off and brand imagery..."
                {...holdForm.register("reason")}
              />
              {holdForm.formState.errors.reason ? (
                <p className="text-xs text-destructive">
                  {holdForm.formState.errors.reason.message}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onHoldDialogOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Confirm On Hold</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Under QA Review Confirm Dialog */}
      <Dialog open={underQaConfirmOpen} onOpenChange={setUnderQaConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SendHorizontal className="size-4 text-violet-600 dark:text-violet-400" />
              Move to Under QA Review?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to mark {task.code} as Under QA Review?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setUnderQaConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setUnderQaConfirmOpen(false)
                onUnderQaReview()
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pass QA Confirm Dialog */}
      <Dialog open={qaPassConfirmOpen} onOpenChange={setQaPassConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="size-4" />
              Confirm Pass QA?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to mark {task.code} as QA Pass?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQaPassConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              onClick={() => {
                setQaPassConfirmOpen(false)
                onQaPass()
              }}
            >
              Confirm Pass QA
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Failed QA Dialog */}
      <Dialog open={qaFailOpen} onOpenChange={setQaFailOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="size-4" />
              Failed QA ({task.code})
            </DialogTitle>
            <DialogDescription>
              Provide a description of what failed QA and optionally mark task
              collaborators with a red flag.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={qaFailForm.handleSubmit(handleQaFailSubmit)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="td-qa-fail-description">
                Description <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="td-qa-fail-description"
                rows={3}
                placeholder="Describe what failed QA verification..."
                {...qaFailForm.register("description")}
              />
              {qaFailForm.formState.errors.description ? (
                <p className="text-xs text-destructive">
                  {qaFailForm.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                Mark as Red Flag (Optional)
              </Label>
              <div className="space-y-1.5 rounded-lg border border-border p-3 max-h-44 overflow-y-auto">
                {taskCollaborators.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No collaborators on this task.
                  </p>
                ) : (
                  taskCollaborators.map((u) => {
                    const checked = redFlagUsers.includes(u.id)
                    return (
                      <label
                        key={u.id}
                        className="flex cursor-pointer items-center justify-between text-sm"
                      >
                        <span className="flex items-center gap-2">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() =>
                              setRedFlagUsers((prev) =>
                                prev.includes(u.id)
                                  ? prev.filter((id) => id !== u.id)
                                  : [...prev, u.id]
                              )
                            }
                          />
                          <span>{u.name}</span>
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {u.role}
                        </Badge>
                      </label>
                    )
                  })
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQaFailOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                Submit Failed QA
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
