"use client"

import * as React from "react"
import { cn } from "cn"
import { Dialog as SheetPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { DrawerContentSkeleton } from "@/components/shared/page-skeletons"
import { XIcon } from "lucide-react"

const SheetOpenContext = React.createContext<boolean | undefined>(undefined)

const FreezeOnExit = React.memo(
  function FreezeOnExit({ children }: { frozen: boolean; children: React.ReactNode }) {
    return <>{children}</>
  },
  (_prev, next) => next.frozen
)

function Sheet({
  open,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Root>) {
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
    <SheetOpenContext.Provider value={open}>
      <SheetPrimitive.Root
        data-slot="sheet"
        open={open}
        onOpenChange={onOpenChange}
        {...props}
      />
    </SheetOpenContext.Provider>
  )
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/25 dark:bg-black/45 supports-backdrop-filter:backdrop-blur-[6px] data-[state=open]:animate-apple-overlay-in data-[state=closed]:animate-apple-overlay-out data-[state=closed]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  skipSkeleton = false,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  skipSkeleton?: boolean
}) {
  const open = React.useContext(SheetOpenContext)
  const isClosing = open === false
  const [settled, setSettled] = React.useState(skipSkeleton)
  const isOpening = !skipSkeleton && !settled

  React.useEffect(() => {
    if (skipSkeleton || isClosing || settled) return
    const timer = window.setTimeout(() => setSettled(true), 180)
    return () => window.clearTimeout(timer)
  }, [skipSkeleton, isClosing, settled])

  const sideClasses =
    side === "right"
      ? "inset-y-0 top-0 right-0 bottom-0 h-dvh max-h-dvh w-full sm:w-3/4 border-l sm:max-w-sm data-[state=open]:animate-apple-sheet-in-right data-[state=closed]:animate-apple-sheet-out-right"
      : side === "left"
        ? "inset-y-0 top-0 left-0 bottom-0 h-dvh max-h-dvh w-3/4 border-r sm:max-w-sm data-[state=open]:animate-apple-sheet-in-left data-[state=closed]:animate-apple-sheet-out-left"
        : side === "top"
          ? "inset-x-0 top-0 h-auto max-h-dvh border-b data-[state=open]:animate-apple-sheet-in-top data-[state=closed]:animate-apple-sheet-out-top"
          : "inset-x-0 bottom-0 h-auto max-h-dvh border-t data-[state=open]:animate-apple-sheet-in-bottom data-[state=closed]:animate-apple-sheet-out-bottom"

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-popover bg-clip-padding text-sm text-popover-foreground shadow-2xl ring-1 ring-foreground/5 data-[state=closed]:pointer-events-none",
          sideClasses,
          className
        )}
        {...props}
      >
        {isOpening ? (
          <>
            <SheetPrimitive.Title className="sr-only">
              Loading
            </SheetPrimitive.Title>
            <SheetPrimitive.Description className="sr-only">
              Loading drawer content
            </SheetPrimitive.Description>
            <DrawerContentSkeleton />
          </>
        ) : skipSkeleton ? (
          <FreezeOnExit frozen={isClosing}>{children}</FreezeOnExit>
        ) : (
          <div className="contents apple-reveal-children">
            <FreezeOnExit frozen={isClosing}>{children}</FreezeOnExit>
          </div>
        )}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-3 right-3"
              size="icon-sm"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4 pr-12", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex flex-row flex-wrap items-center justify-end gap-2 p-4",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
