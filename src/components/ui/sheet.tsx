"use client"

import * as React from "react"
import { cn } from "cn"
import { Dialog as SheetPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { DrawerContentSkeleton } from "@/components/shared/page-skeletons"
import { XIcon } from "lucide-react"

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
    <SheetPrimitive.Root
      data-slot="sheet"
      open={open}
      onOpenChange={onOpenChange}
      {...props}
    />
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
        "fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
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
  const [isOpening, setIsOpening] = React.useState(!skipSkeleton)

  React.useEffect(() => {
    if (skipSkeleton) {
      setIsOpening(false)
      return
    }
    setIsOpening(true)
    const timer = window.setTimeout(() => setIsOpening(false), 180)
    return () => window.clearTimeout(timer)
  }, [skipSkeleton])
  const sideClasses =
    side === "right"
      ? "inset-y-0 top-0 right-0 bottom-0 h-dvh max-h-dvh w-full sm:w-3/4 border-l sm:max-w-sm data-open:slide-in-from-right-10 data-closed:slide-out-to-right-10"
      : side === "left"
        ? "inset-y-0 top-0 left-0 bottom-0 h-dvh max-h-dvh w-3/4 border-r sm:max-w-sm data-open:slide-in-from-left-10 data-closed:slide-out-to-left-10"
        : side === "top"
          ? "inset-x-0 top-0 h-auto max-h-dvh border-b data-open:slide-in-from-top-10 data-closed:slide-out-to-top-10"
          : "inset-x-0 bottom-0 h-auto max-h-dvh border-t data-open:slide-in-from-bottom-10 data-closed:slide-out-to-bottom-10"

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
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
            <DrawerContentSkeleton />
          </>
        ) : (
          children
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
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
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
