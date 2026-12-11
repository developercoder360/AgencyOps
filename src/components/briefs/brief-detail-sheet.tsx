"use client"

import { Printer } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "cn"
import type { BriefRecord } from "@/types"
import { BRIEF_TYPE_CONFIGS } from "./brief-schema"

interface BriefDetailSheetProps {
  brief: BriefRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BriefDetailSheet({
  brief,
  open,
  onOpenChange,
}: BriefDetailSheetProps) {
  if (!brief) return null
  const config = BRIEF_TYPE_CONFIGS[brief.type]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[95vw] sm:max-w-2xl md:max-w-4xl overflow-y-auto p-6">
        <SheetHeader className="border-b border-border pb-4">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-primary">
                  {brief.code}
                </span>
                <Badge
                  variant="outline"
                  className={cn("text-[11px]", config.badgeClass)}
                >
                  {config.label}
                </Badge>
                <Badge variant="secondary" className="text-[11px]">
                  {brief.clientType === "reseller" ? "Reseller" : "Direct"}
                </Badge>
              </div>
              <SheetTitle className="mt-1.5 text-lg">
                {brief.companyName}
              </SheetTitle>
              <SheetDescription>
                {brief.clientName} • {brief.brandName} • Submitted {brief.createdAt}
              </SheetDescription>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="gap-1.5 shrink-0"
            >
              <Printer className="size-3.5" />
              Print / PDF
            </Button>
          </div>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {config.sections.map((section) => (
            <div key={section.title} className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1.5">
                {section.title}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {section.fields.map((field) => {
                  const raw = brief.payload[field.key]
                  if (field.type === "logo-examples") {
                    let images: string[] = []
                    if (Array.isArray(raw)) {
                      images = raw
                    } else if (typeof raw === "string" && raw.trim().startsWith("{")) {
                      try {
                        const parsed = JSON.parse(raw) as Record<string, string[]>
                        images = Object.values(parsed).flat().filter(Boolean)
                      } catch {
                        images = []
                      }
                    }
                    const normalizedSrcs = images.map((img) => {
                      const file = img.split("/").pop() || img
                      return img.startsWith("/images/")
                        ? img
                        : `/images/briefs/logo-examples/${file}`
                    })
                    return (
                      <div
                        key={field.key}
                        className="rounded-lg border border-border/60 bg-muted/20 p-3 sm:col-span-2"
                      >
                        <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          {field.label}
                        </div>
                        {normalizedSrcs.length > 0 ? (
                          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                            {normalizedSrcs.map((src, idx) => (
                              <div
                                key={`${src}-${idx}`}
                                className="aspect-square overflow-hidden rounded-md border border-border bg-white p-1"
                              >
                                <img
                                  src={src}
                                  alt={`Selected logo example ${idx + 1}`}
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1 text-sm text-foreground">
                            None selected
                          </div>
                        )}
                      </div>
                    )
                  }
                  const display = Array.isArray(raw)
                    ? raw.join(", ")
                    : typeof raw === "string" && raw.trim()
                      ? raw
                      : "Not provided"
                  return (
                    <div
                      key={field.key}
                      className={cn(
                        "rounded-lg border border-border/60 bg-muted/20 p-3",
                        field.colSpan === 2 && "sm:col-span-2"
                      )}
                    >
                      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {field.label}
                      </div>
                      <div className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                        {display}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
