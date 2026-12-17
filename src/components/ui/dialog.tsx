"use client"

import * as React from "react"
import { cn } from "cn"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { ModalContentSkeleton } from "@/components/shared/page-skeletons"
import { XIcon } from "lucide-react"

const DialogOpenContext = React.createContext<boolean | undefined>(undefined)

const FreezeOnExit = React.memo(
  function FreezeOnExit({ children }: { frozen: boolean; children: React.ReactNode }) {
    return <>{children}</>
  },
  (_prev, next) => next.frozen
)

function Dialog({
  open,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  React.useEffect(() => {
    if (!open || !onOpenChange) return
    const openedPath = window.location.pathname

    const closeIfPathChanged = () => {
      if (window.location.pathname !== openedPath) {
        onOpenChange(false)
      }
    }

    window.addEventListener("agencyops:route-change", closeIfPathChanged)
    window.addEventListener("popstate", closeIfPathChanged)

    return () => {
      window.removeEventListener("agencyops:route-change", closeIfPathChanged)
      window.removeEventListener("popstate", closeIfPathChanged)
    }
  }, [open, onOpenChange])

  return (
    <DialogOpenContext.Provider value={open}>
      <DialogPrimitive.Root
        data-slot="dialog"
        open={open}
        onOpenChange={onOpenChange}
        {...props}
      />
    </DialogOpenContext.Provider>
  )
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/25 dark:bg-black/45 supports-backdrop-filter:backdrop-blur-[6px] data-[state=open]:animate-apple-overlay-in data-[state=closed]:animate-apple-overlay-out data-[state=closed]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  skipSkeleton = false,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  skipSkeleton?: boolean
}) {
  const open = React.useContext(DialogOpenContext)
  const isClosing = open === false
  const [settled, setSettled] = React.useState(skipSkeleton)
  const isOpening = !skipSkeleton && !settled

  React.useEffect(() => {
    if (skipSkeleton || isClosing || settled) return
    const timer = window.setTimeout(() => setSettled(true), 180)
    return () => window.clearTimeout(timer)
  }, [skipSkeleton, isClosing, settled])

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground shadow-2xl ring-1 ring-foreground/10 outline-none will-change-transform sm:max-w-sm data-[state=open]:animate-apple-dialog-in data-[state=closed]:animate-apple-dialog-out data-[state=closed]:pointer-events-none",
          className
        )}
        {...props}
      >
        {isOpening ? (
          <>
            <DialogPrimitive.Title className="sr-only">
              Loading
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Loading dialog content
            </DialogPrimitive.Description>
            <ModalContentSkeleton />
          </>
        ) : skipSkeleton ? (
          <FreezeOnExit frozen={isClosing}>{children}</FreezeOnExit>
        ) : (
          <div className="contents apple-reveal-children">
            <FreezeOnExit frozen={isClosing}>{children}</FreezeOnExit>
          </div>
        )}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-2 right-2"
              size="icon-sm"
            >
              <XIcon
              />
              <span className="sr-only">Close</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
