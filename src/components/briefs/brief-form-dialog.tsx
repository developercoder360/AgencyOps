"use client"

import * as React from "react"
import { toast } from "sonner"
import { Check, FileCheck2 } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "cn"
import { useStore } from "@/lib/store"
import type { BriefRecord, BriefType } from "@/types"
import { BRIEF_TYPE_CONFIGS, BRIEF_TYPES_LIST, LOGO_EXAMPLE_GROUPS } from "./brief-schema"

interface BriefFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultType?: BriefType
  onCreated?: (brief: BriefRecord) => void
}

export function BriefFormDialog({
  open,
  onOpenChange,
  defaultType = "website",
  onCreated,
}: BriefFormDialogProps) {
  const { brands, createBrief } = useStore()
  const [briefType, setBriefType] = React.useState<BriefType>(defaultType)
  const [brandId, setBrandId] = React.useState<string>("")
  const [clientType, setClientType] = React.useState<"direct" | "reseller">("direct")
  const [partyName, setPartyName] = React.useState("")
  const [values, setValues] = React.useState<Record<string, string | string[]>>({})

  const effectiveBrandId = brandId || brands[0]?.id || ""
  const config = BRIEF_TYPE_CONFIGS[briefType]

  const updateField = (key: string, val: string | string[]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
  }

  const toggleCheckboxOption = (key: string, opt: string) => {
    setValues((prev) => {
      const current = Array.isArray(prev[key]) ? (prev[key] as string[]) : []
      const next = current.includes(opt)
        ? current.filter((item) => item !== opt)
        : [...current, opt]
      return { ...prev, [key]: next }
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!effectiveBrandId && clientType === "direct") {
      toast.error("Please select a brand.")
      return
    }
    if (clientType === "reseller" && !partyName.trim()) {
      toast.error("Please enter a reseller / party name.")
      return
    }

    for (const section of config.sections) {
      for (const field of section.fields) {
        if (field.required) {
          const val = values[field.key]
          if (!val || (typeof val === "string" && !val.trim())) {
            toast.error(`${field.label} is required.`)
            return
          }
        }
      }
    }

    const brand = brands.find((b) => b.id === effectiveBrandId)
    const str = (k: string) => {
      const v = values[k]
      return typeof v === "string" ? v.trim() : ""
    }

    const clientName =
      str("clientname") ||
      str("contact_person") ||
      str("primary_contact_name") ||
      str("client_name") ||
      str("client_signature") ||
      "Client"

    const companyName =
      str("nameBus") ||
      str("company") ||
      str("company_name") ||
      str("company_business_name") ||
      str("website_url") ||
      clientName

    const email =
      str("email") ||
      str("primary_email") ||
      str("email_address") ||
      str("business_email_address") ||
      "billing@client.com"

    const phone =
      str("phone") ||
      str("primary_phone") ||
      str("phone_number") ||
      str("business_phone_number") ||
      undefined

    const created = createBrief({
      type: briefType,
      brandId: brand?.id ?? brands[0]?.id ?? "brd-1",
      brandName:
        clientType === "reseller"
          ? partyName.trim()
          : brand?.name ?? "Agency Brand",
      clientType,
      partyName: clientType === "reseller" ? partyName.trim() : undefined,
      clientName,
      companyName,
      email,
      phone,
      payload: values,
    })

    toast.success(`${config.label} (${created.code}) submitted`)
    setValues({})
    setPartyName("")
    onOpenChange(false)
    onCreated?.(created)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <FileCheck2 className="size-5 text-primary" />
            <DialogTitle>Submit New Client Brief</DialogTitle>
          </div>
          <DialogDescription>
            Choose a brief category and complete the structured intake details.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* Brief Type Selector Pills */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Brief Type
              </Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {BRIEF_TYPES_LIST.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      setBriefType(item.type)
                      setValues({})
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer text-center",
                      briefType === item.type
                        ? "border-primary bg-primary/10 text-primary shadow-xs font-semibold"
                        : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {item.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand / Client Type */}
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Client Channel</Label>
                <Select
                  value={clientType}
                  onValueChange={(v) => setClientType(v as "direct" | "reseller")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Direct Brand Client</SelectItem>
                    <SelectItem value="reseller">Reseller / Party</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {clientType === "direct" ? (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">
                    Brand <span className="text-destructive">*</span>
                  </Label>
                  <Select value={effectiveBrandId} onValueChange={setBrandId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">
                    Reseller / Party Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    placeholder="e.g. NorthStar Partner Agency"
                  />
                </div>
              )}
            </div>

            {/* Dynamic Form Sections */}
            {config.sections.map((section) => (
              <div key={section.title} className="space-y-3">
                <div className="border-b border-border pb-1.5">
                  <h3 className="text-sm font-semibold text-foreground">
                    {section.title}
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {section.fields.map((field) => {
                    const val = values[field.key]
                    return (
                      <div
                        key={field.key}
                        className={cn(
                          "space-y-1.5",
                          field.colSpan === 2 && "sm:col-span-2"
                        )}
                      >
                        <Label htmlFor={`brief-${field.key}`} className="text-xs">
                          {field.label}
                          {field.required ? (
                            <span className="ml-1 text-destructive">*</span>
                          ) : null}
                        </Label>

                        {field.type === "textarea" ? (
                          <Textarea
                            id={`brief-${field.key}`}
                            rows={3}
                            value={typeof val === "string" ? val : ""}
                            onChange={(e) => updateField(field.key, e.target.value)}
                            placeholder={field.placeholder}
                          />
                        ) : field.type === "select" ? (
                          <Select
                            value={typeof val === "string" ? val : ""}
                            onValueChange={(next) => updateField(field.key, next)}
                          >
                            <SelectTrigger id={`brief-${field.key}`}>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent>
                              {(field.options ?? []).map((opt) => (
                                <SelectItem key={opt} value={opt}>
                                  {opt}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : field.type === "logo-examples" ? (
                          <div className="space-y-4 pt-1">
                            {LOGO_EXAMPLE_GROUPS.map((group) => {
                              const selectedArr = Array.isArray(val) ? val : []
                              return (
                                <div key={group.key} className="space-y-2">
                                  <div className="text-xs font-semibold text-muted-foreground">
                                    {group.label}
                                  </div>
                                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                                    {group.items.map((item) => {
                                      const isSelected = selectedArr.includes(item.src)
                                      return (
                                        <button
                                          key={item.id}
                                          type="button"
                                          onClick={() =>
                                            toggleCheckboxOption(field.key, item.src)
                                          }
                                          className={cn(
                                            "group relative aspect-square overflow-hidden rounded-lg border bg-white p-1 transition-all cursor-pointer",
                                            isSelected
                                              ? "border-primary ring-2 ring-primary/40 shadow-sm"
                                              : "border-border hover:border-primary/50"
                                          )}
                                          title={`${group.label} — ${item.id}`}
                                        >
                                          <img
                                            src={item.src}
                                            alt={`${group.label} logo example ${item.id}`}
                                            className="h-full w-full object-contain"
                                          />
                                          {isSelected ? (
                                            <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                                              <Check className="size-3" />
                                            </span>
                                          ) : null}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ) : field.type === "checkbox-group" ? (
                          <div className="flex flex-wrap gap-3 pt-1">
                            {(field.options ?? []).map((opt) => {
                              const arr = Array.isArray(val) ? val : []
                              const checked = arr.includes(opt)
                              return (
                                <label
                                  key={opt}
                                  className="flex items-center gap-2 text-xs text-foreground cursor-pointer"
                                >
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={() =>
                                      toggleCheckboxOption(field.key, opt)
                                    }
                                  />
                                  <span>{opt}</span>
                                </label>
                              )
                            })}
                          </div>
                        ) : (
                          <Input
                            id={`brief-${field.key}`}
                            type={field.type}
                            value={typeof val === "string" ? val : ""}
                            onChange={(e) => updateField(field.key, e.target.value)}
                            placeholder={field.placeholder}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="border-t border-border bg-muted/20 px-6 py-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Submit {config.shortLabel} Brief</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
