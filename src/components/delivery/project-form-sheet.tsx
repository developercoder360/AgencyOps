"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ChevronsUpDown, X } from "lucide-react"
import { RichTextEditorSkeleton, isEmpty } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useStore } from "@/lib/store"
import {
  TEAM_AND_PROJECT_TYPES,
  type Project,
  type ProjectStatus,
} from "@/types"

const RichTextEditor = dynamic(
  () => import("@/components/rich-text").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <RichTextEditorSkeleton /> }
)

const PROJECT_STATUSES: ProjectStatus[] = [
  "Open",
  "Progress",
  "Re-Draw",
  "Complete",
  "Overdue",
]

const PROJECT_TYPES = [...TEAM_AND_PROJECT_TYPES]

const projectSchema = z.object({
  name: z.string().min(3, "Project name is required"),
  clientCompany: z.string().min(2, "Company name is required"),
  leadId: z.string().min(1, "Select a client"),
  projectTypes: z
    .array(z.string())
    .min(1, "Select at least one project type"),
  status: z.enum(["Open", "Progress", "Re-Draw", "Complete", "Overdue"]),
  startDate: z.string().min(8, "Start date is required"),
  deadline: z.string().min(8, "Deadline is required"),
  completedOn: z.string().optional(),
  description: z.string().optional(),
})

type ProjectFormValues = z.infer<typeof projectSchema>

export interface ProjectFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingProject?: Project | null
}

export function ProjectFormSheet({
  open,
  onOpenChange,
  editingProject = null,
}: ProjectFormSheetProps) {
  const { projects, leads, brands, users, createProject, updateProject } =
    useStore()
  const [typesPopoverOpen, setTypesPopoverOpen] = React.useState(false)

  const todayStr = React.useMemo(() => new Date().toISOString().slice(0, 10), [])

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      clientCompany: leads[0]?.company ?? "",
      leadId: leads[0]?.id ?? "",
      projectTypes: [PROJECT_TYPES[0]],
      status: "Open",
      startDate: todayStr,
      deadline: "2026-12-05",
      completedOn: "",
      description: "",
    },
  })

  React.useEffect(() => {
    if (!open) return
    if (editingProject) {
      const matchedLead =
        leads.find((l) => l.id === editingProject.leadId) ??
        leads.find((l) => l.name === editingProject.clientName)
      const existingTypes =
        editingProject.projectTypes && editingProject.projectTypes.length > 0
          ? editingProject.projectTypes
          : editingProject.category
            ? [editingProject.category]
            : [PROJECT_TYPES[0]]
      form.reset({
        name: editingProject.name,
        clientCompany: editingProject.clientCompany,
        leadId: matchedLead?.id ?? "",
        projectTypes: existingTypes,
        status: editingProject.status,
        startDate: editingProject.startDate,
        deadline: editingProject.deadline,
        completedOn: editingProject.completedOn ?? "",
        description: editingProject.description,
      })
    } else {
      const defaultLead = leads[0]
      form.reset({
        name: "",
        clientCompany: defaultLead?.company ?? "",
        leadId: defaultLead?.id ?? "",
        projectTypes: [PROJECT_TYPES[0]],
        status: "Open",
        startDate: new Date().toISOString().slice(0, 10),
        deadline: "2026-12-05",
        completedOn: "",
        description: "",
      })
    }
  }, [open, editingProject, leads, form])

  function onSubmitProject(values: ProjectFormValues) {
    const selectedLead = leads.find((l) => l.id === values.leadId)
    const clientName =
      selectedLead?.name ?? editingProject?.clientName ?? "Client"
    const resolvedBrand =
      (selectedLead
        ? brands.find((b) => b.id === selectedLead.brandId)
        : undefined) ??
      brands.find((b) => b.id === editingProject?.brandId) ??
      brands[0]
    const brandId = selectedLead?.brandId ?? resolvedBrand?.id ?? ""
    const brandName =
      selectedLead?.brandName ?? resolvedBrand?.name ?? "Primary Brand"
    const completedOn = values.completedOn?.trim() || undefined
    const primaryCategory =
      (values.projectTypes[0] as Project["category"]) ||
      editingProject?.category ||
      "Web Design"

    if (editingProject) {
      updateProject(editingProject.id, {
        name: values.name,
        clientName,
        clientCompany: values.clientCompany,
        leadId: values.leadId,
        brandId,
        brandName,
        category: primaryCategory,
        projectTypes: values.projectTypes,
        status: values.status,
        startDate: values.startDate,
        deadline: values.deadline,
        completedOn,
        progress:
          values.status === "Complete" || Boolean(completedOn)
            ? 100
            : editingProject.progress,
        description:
          values.description && !isEmpty(values.description)
            ? values.description
            : `Delivery for ${values.clientCompany}.`,
      })
      toast.success(`Updated project ${editingProject.code}`)
    } else {
      const code = `PRJ-${String(projects.length + 351).padStart(4, "0")}`
      const created = createProject({
        code,
        name: values.name,
        clientName,
        clientCompany: values.clientCompany,
        leadId: values.leadId,
        brandId,
        brandName,
        category: primaryCategory,
        projectTypes: values.projectTypes,
        status: values.status,
        priority: "Regular",
        budget: 0,
        currency: "USD",
        progress:
          values.status === "Complete" || Boolean(completedOn) ? 100 : 0,
        startDate: values.startDate,
        deadline: values.deadline,
        completedOn,
        managerId: users[0]?.id ?? "usr-admin",
        memberIds: users.slice(0, 3).map((u) => u.id),
        description:
          values.description && !isEmpty(values.description)
            ? values.description
            : `Delivery for ${values.clientCompany}.`,
        files: [],
        comments: [],
      })
      toast.success(`Created project ${created.code}`)
    }
    form.reset()
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b border-border pb-3">
          <SheetTitle>
            {editingProject ? "Edit Project" : "Create Project"}
          </SheetTitle>
          <SheetDescription>
            {editingProject
              ? `Update workspace details for ${editingProject.code}.`
              : "Kick off a new client deliverable workspace."}
          </SheetDescription>
        </SheetHeader>
        <form
          onSubmit={form.handleSubmit(onSubmitProject)}
          className="space-y-4 p-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="prj-name">Project Name</Label>
            <Input
              id="prj-name"
              placeholder="Brand Replatforming"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prj-company">Company Name</Label>
              <Input
                id="prj-company"
                placeholder="Acme Inc"
                {...form.register("clientCompany")}
              />
              {form.formState.errors.clientCompany ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.clientCompany.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Client</Label>
              {leads.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                  <Link href="/leads" className="text-primary underline">
                    Add a client first
                  </Link>
                </div>
              ) : (
                <Controller
                  control={form.control}
                  name="leadId"
                  render={({ field }) => {
                    const selectedLead = leads.find((l) => l.id === field.value)
                    return (
                      <div className="space-y-1">
                        <Select
                          value={field.value}
                          onValueChange={(val) => {
                            field.onChange(val)
                            const lead = leads.find((l) => l.id === val)
                            if (
                              lead?.company &&
                              !form.getValues("clientCompany")
                            ) {
                              form.setValue("clientCompany", lead.company)
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select client" />
                          </SelectTrigger>
                          <SelectContent>
                            {leads.map((l) => (
                              <SelectItem key={l.id} value={l.id}>
                                {l.name} ({l.brandName})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedLead ? (
                          <p className="text-[11px] text-muted-foreground">
                            Brand:{" "}
                            <span className="font-medium text-foreground">
                              {selectedLead.brandName}
                            </span>
                          </p>
                        ) : null}
                      </div>
                    )
                  }}
                />
              )}
              {form.formState.errors.leadId ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.leadId.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Project Type (1 or more required)</Label>
            <Controller
              control={form.control}
              name="projectTypes"
              render={({ field }) => {
                function toggleType(typeName: string) {
                  const exists = field.value.includes(typeName)
                  const next = exists
                    ? field.value.filter((t) => t !== typeName)
                    : [...field.value, typeName]
                  field.onChange(next)
                }

                return (
                  <div className="space-y-2">
                    <Popover
                      open={typesPopoverOpen}
                      onOpenChange={setTypesPopoverOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={typesPopoverOpen}
                          className="w-full justify-between font-normal"
                        >
                          <span className="truncate">
                            {field.value.length === 0
                              ? "Select project type(s)..."
                              : `${field.value.length} selected`}
                          </span>
                          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-80 p-0">
                        <Command>
                          <CommandInput placeholder="Search project types..." />
                          <CommandList>
                            <CommandEmpty>No type found.</CommandEmpty>
                            <CommandGroup>
                              {PROJECT_TYPES.map((typeName) => {
                                const checked = field.value.includes(typeName)
                                return (
                                  <CommandItem
                                    key={typeName}
                                    value={typeName}
                                    onSelect={() => toggleType(typeName)}
                                  >
                                    <Checkbox
                                      checked={checked}
                                      className="pointer-events-none"
                                    />
                                    <span className="text-sm">{typeName}</span>
                                  </CommandItem>
                                )
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>

                    {field.value.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {field.value.map((typeName) => (
                          <Badge
                            key={typeName}
                            variant="secondary"
                            className="gap-1 pr-1"
                          >
                            <span>{typeName}</span>
                            <button
                              type="button"
                              onClick={() => toggleType(typeName)}
                              className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                              title={`Remove ${typeName}`}
                            >
                              <X className="size-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )
              }}
            />
            {form.formState.errors.projectTypes ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.projectTypes.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prj-completed-on">Completed On</Label>
              <Controller
                control={form.control}
                name="completedOn"
                render={({ field }) => (
                  <DatePicker
                    id="prj-completed-on"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    placeholder="Select completion date"
                  />
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prj-start">Start Date</Label>
              <Controller
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <DatePicker
                    id="prj-start"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prj-deadline">Deadline</Label>
              <Controller
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <DatePicker
                    id="prj-deadline"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prj-desc">Description</Label>
            <Controller
              control={form.control}
              name="description"
              render={({ field }) => (
                <RichTextEditor
                  id="prj-desc"
                  value={field.value ?? ""}
                  onChange={(out) => field.onChange(String(out))}
                  format="html"
                  variant="full"
                  minHeight="120px"
                  maxHeight="240px"
                  placeholder="Project scope and deliverables..."
                  ariaLabel="Project description"
                />
              )}
            />
          </div>

          <SheetFooter className="px-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={leads.length === 0}>
              {editingProject ? "Save Changes" : "Create Project"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
