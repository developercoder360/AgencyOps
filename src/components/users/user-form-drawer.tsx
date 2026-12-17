"use client"

import * as React from "react"
import Link from "next/link"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  Briefcase,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  Circle,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  ShieldCheck,
  User as UserIcon,
  Users as UsersIcon,
  X,
} from "lucide-react"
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
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { buildPermissions, useStore } from "@/lib/store"
import { cn } from "cn"
import type { Brand, Gender, Role, StaffUser, Team } from "@/types"

const GENDER_OPTIONS: Gender[] = [
  "Male",
  "Female",
  "Non-Binary",
  "Prefer not to say",
]

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-indigo-600",
  "bg-cyan-600",
  "bg-teal-600",
]

function getEmpId(user: StaffUser): string {
  if (user.empId?.trim()) return user.empId.trim()
  if (user.id.startsWith("usr-")) {
    const suffix = user.id.slice(4)
    return /^\d+$/.test(suffix)
      ? `EMP-${suffix.padStart(3, "0")}`
      : `EMP-${suffix.toUpperCase()}`
  }
  return user.id.toUpperCase()
}

function inferRole(jobTitle: string, department: string): Role {
  const text = `${jobTitle} ${department}`.toLowerCase()
  if (text.includes("super admin") || text.includes("ceo") || text.includes("founder")) {
    return "Super Admin"
  }
  if (text.includes("human resource") || text.includes("hr")) return "HR Manager"
  if (text.includes("qa") || text.includes("quality")) return "QA Reviewer"
  if (
    text.includes("sales") ||
    text.includes("account") ||
    text.includes("biller") ||
    text.includes("closer") ||
    text.includes("business development")
  ) {
    return "Sales/Account Manager"
  }
  if (
    text.includes("manager") ||
    text.includes("lead") ||
    text.includes("head") ||
    text.includes("admin") ||
    text.includes("director")
  ) {
    return "Project Admin"
  }
  return "Designer/Developer"
}

function buildUserFormSchema(isEdit: boolean) {
  return z
    .object({
      // Personal Information
      name: z.string().trim().min(2, "Full name is required"),
      pseudoName: z.string().optional(),
      email: z.string().trim().email("Enter a valid email address"),
      phone: z.string().optional(),
      birthday: z.string().optional(),
      gender: z.enum(["Male", "Female", "Non-Binary", "Prefer not to say"], {
        message: "Select a gender",
      }),

      // Professional Details
      empId: z.string().trim().min(1, "Employee ID is required"),
      jobTitle: z.string().trim().min(2, "Job title is required"),
      joinedAt: z.string().min(1, "Joining date is required"),
      resignationDate: z.string().optional(),
      salesTarget: z.string().optional(),
      shiftScheduleId: z.string().min(1, "Select a shift schedule"),
      brandIds: z.array(z.string()),
      bio: z.string().optional(),
      status: z.enum(["Active", "On Leave", "Inactive"]),

      // Address
      streetAddress: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      postalCode: z.string().optional(),
      country: z.string().optional(),

      // Security
      password: z.string().optional(),
      confirmPassword: z.string().optional(),

      // Teams
      teamIds: z.array(z.string()),
    })
    .superRefine((data, ctx) => {
      const pwd = data.password ?? ""
      const cpwd = data.confirmPassword ?? ""
      const shouldValidatePassword = !isEdit || pwd.length > 0 || cpwd.length > 0

      if (shouldValidatePassword) {
        if (pwd.length < 8) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["password"],
            message: "Password must be at least 8 characters",
          })
        } else if (!/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["password"],
            message: "Password must include both letters and numbers",
          })
        }

        if (pwd !== cpwd) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["confirmPassword"],
            message: "Passwords do not match",
          })
        }
      }

      if (data.salesTarget && data.salesTarget.trim() !== "") {
        const num = Number(data.salesTarget)
        if (Number.isNaN(num) || num < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["salesTarget"],
            message: "Sales target must be a valid non-negative number",
          })
        }
      }
    })
}

type UserFormValues = z.infer<ReturnType<typeof buildUserFormSchema>>

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description?: string
}) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-3.5" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </div>
  )
}

function BrandMultiSelect({
  brands,
  value,
  onChange,
}: {
  brands: Brand[]
  value: string[]
  onChange: (next: string[]) => void
}) {
  const [open, setOpen] = React.useState(false)

  function toggleBrand(brandId: string) {
    if (value.includes(brandId)) {
      onChange(value.filter((id) => id !== brandId))
    } else {
      onChange([...value, brandId])
    }
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-9 w-full justify-between font-normal"
          >
            <span className="truncate text-sm">
              {value.length === 0
                ? "Select associated brands..."
                : `${value.length} brand${value.length === 1 ? "" : "s"} selected`}
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[340px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search brands..." />
            <CommandList>
              <CommandEmpty>No brands found.</CommandEmpty>
              <CommandGroup>
                {brands.map((brand) => {
                  const isSelected = value.includes(brand.id)
                  return (
                    <CommandItem
                      key={brand.id}
                      value={`${brand.name} ${brand.domain}`}
                      onSelect={() => toggleBrand(brand.id)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: brand.primaryColor }}
                        />
                        <span className="truncate text-sm">{brand.name}</span>
                      </div>
                      {isSelected ? (
                        <Check className="size-3.5 shrink-0 text-primary" />
                      ) : null}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-muted/20 p-2">
          {value.map((id) => {
            const brand = brands.find((b) => b.id === id)
            if (!brand) return null
            return (
              <Badge
                key={brand.id}
                variant="secondary"
                className="items-center gap-1.5 py-0.5 pl-2 pr-1 text-[11px] font-normal"
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: brand.primaryColor }}
                />
                <span className="max-w-[160px] truncate">{brand.name}</span>
                <button
                  type="button"
                  onClick={() => toggleBrand(brand.id)}
                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                  aria-label={`Remove ${brand.name}`}
                >
                  <X className="size-3 text-muted-foreground hover:text-foreground" />
                </button>
              </Badge>
            )
          })}
        </div>
      )}
    </div>
  )
}

function TeamSelectionList({
  teams,
  value,
  onChange,
}: {
  teams: Team[]
  value: string[]
  onChange: (next: string[]) => void
}) {
  const [search, setSearch] = React.useState("")

  const filteredTeams = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return teams
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
    )
  }, [teams, search])

  function toggleTeam(teamId: string) {
    if (value.includes(teamId)) {
      onChange(value.filter((id) => id !== teamId))
    } else {
      onChange([...value, teamId])
    }
  }

  if (teams.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <UsersIcon className="size-3.5 text-primary" />
          No teams configured yet.
        </div>
        <p className="mt-1">
          <Link href="/teams" className="text-primary underline">
            Create a team first
          </Link>{" "}
          to assign staff members.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter teams..."
          className="h-8 text-xs"
        />
        <Badge variant="secondary" className="shrink-0 text-[11px]">
          {value.length} selected
        </Badge>
      </div>
      <div className="space-y-1.5 rounded-lg border border-border bg-muted/15 p-2">
        {filteredTeams.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            No teams match &ldquo;{search}&rdquo;.
          </p>
        ) : (
          filteredTeams.map((team) => {
            const checked = value.includes(team.id)
            return (
              <label
                key={team.id}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm transition-colors",
                  checked
                    ? "border-primary/40 bg-primary/5"
                    : "border-transparent bg-background hover:border-border hover:bg-muted/40"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleTeam(team.id)}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">
                      {team.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {team.department}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="shrink-0 text-[10px] font-normal">
                  {team.memberIds.length} member{team.memberIds.length === 1 ? "" : "s"}
                </Badge>
              </label>
            )
          })
        )}
      </div>
    </div>
  )
}

export interface UserFormDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingUser?: StaffUser | null
  onSaved?: (user: StaffUser) => void
}

export function UserFormDrawer({
  open,
  onOpenChange,
  editingUser = null,
  onSaved,
}: UserFormDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-[100vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        {open ? (
          <UserFormDrawerBody
            key={editingUser?.id ?? "new-user"}
            editingUser={editingUser}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function UserFormDrawerBody({
  editingUser,
  onClose,
  onSaved,
}: {
  editingUser: StaffUser | null
  onClose: () => void
  onSaved?: (user: StaffUser) => void
}) {
  const {
    users,
    brands,
    teams,
    shiftSchedules,
    createUser,
    updateUser,
  } = useStore()

  const isEdit = Boolean(editingUser)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)

  const schema = React.useMemo(() => buildUserFormSchema(isEdit), [isEdit])

  const defaultValues = React.useMemo<UserFormValues>(() => {
    if (editingUser) {
      const matchedShift =
        shiftSchedules.find((s) => s.id === editingUser.shiftScheduleId) ??
        shiftSchedules.find((s) => s.name === editingUser.shift) ??
        shiftSchedules.find((s) => s.timezone === editingUser.timezone) ??
        shiftSchedules[0]

      const memberTeamIds = teams
        .filter((t) => t.memberIds.includes(editingUser.id))
        .map((t) => t.id)
      const initialTeamIds = Array.from(
        new Set([
          ...(editingUser.teamIds ?? []),
          ...memberTeamIds,
          ...(editingUser.teamId ? [editingUser.teamId] : []),
        ])
      ).filter((id) => teams.some((t) => t.id === id))

      return {
        name: editingUser.name,
        pseudoName: editingUser.pseudoName ?? "",
        email: editingUser.email,
        phone: editingUser.phone ?? "",
        birthday: editingUser.birthday ?? "",
        gender: editingUser.gender ?? "Prefer not to say",
        empId: getEmpId(editingUser),
        jobTitle: editingUser.designation || editingUser.role || "",
        joinedAt: editingUser.joinedAt || new Date().toISOString().slice(0, 10),
        resignationDate: editingUser.resignationDate ?? "",
        salesTarget:
          editingUser.monthlyTargetUsd > 0
            ? String(editingUser.monthlyTargetUsd)
            : "",
        shiftScheduleId: matchedShift?.id ?? "",
        brandIds: editingUser.brandIds ?? [],
        bio: editingUser.about ?? "",
        status: editingUser.status,
        streetAddress: editingUser.streetAddress ?? editingUser.address ?? "",
        city: editingUser.city ?? "",
        state: editingUser.state ?? "",
        postalCode: editingUser.postalCode ?? "",
        country: editingUser.country ?? "",
        password: "",
        confirmPassword: "",
        teamIds: initialTeamIds,
      }
    }

    const nextNum = String(users.length + 1).padStart(3, "0")
    return {
      name: "",
      pseudoName: "",
      email: "",
      phone: "",
      birthday: "",
      gender: "Male",
      empId: `EMP-${nextNum}`,
      jobTitle: "",
      joinedAt: new Date().toISOString().slice(0, 10),
      resignationDate: "",
      salesTarget: "",
      shiftScheduleId: shiftSchedules[0]?.id ?? "",
      brandIds: [],
      bio: "",
      status: "Active",
      streetAddress: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      password: "",
      confirmPassword: "",
      teamIds: [],
    }
  }, [editingUser, shiftSchedules, teams, users.length])

  const form = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const statusValue = form.watch("status")
  const isActive = statusValue !== "Inactive"

  const passwordValue = form.watch("password") ?? ""
  const hasMinLength = passwordValue.length >= 8
  const hasLetterAndNumber =
    /[A-Za-z]/.test(passwordValue) && /\d/.test(passwordValue)
  const hasSpecialChar = /[^A-Za-z0-9]/.test(passwordValue)

  function onSubmit(values: UserFormValues) {
    const selectedShift = shiftSchedules.find(
      (s) => s.id === values.shiftScheduleId
    )
    const selectedTeams = teams.filter((t) => values.teamIds.includes(t.id))
    const primaryTeam = selectedTeams[0]
    const teamId = primaryTeam?.id ?? ""
    const teamName =
      selectedTeams.length > 0
        ? selectedTeams.map((t) => t.name).join(", ")
        : "Unassigned"
    const department =
      primaryTeam?.department ?? editingUser?.department ?? "General"

    const streetAddress = values.streetAddress?.trim() || undefined
    const city = values.city?.trim() || ""
    const state = values.state?.trim() || undefined
    const postalCode = values.postalCode?.trim() || undefined
    const country = values.country?.trim() || undefined
    const composedAddress =
      [streetAddress, city, state, postalCode, country]
        .filter(Boolean)
        .join(", ") || undefined

    const monthlyTargetUsd =
      values.salesTarget && values.salesTarget.trim() !== ""
        ? Number(values.salesTarget)
        : 0

    const resignationDate =
      values.status === "Inactive"
        ? values.resignationDate?.trim() || undefined
        : undefined

    if (editingUser) {
      const updates: Partial<StaffUser> = {
        name: values.name.trim(),
        pseudoName: values.pseudoName?.trim() || undefined,
        email: values.email.trim(),
        phone: values.phone?.trim() || "",
        birthday: values.birthday || "",
        gender: values.gender,
        empId: values.empId.trim(),
        designation: values.jobTitle.trim(),
        joinedAt: values.joinedAt,
        resignationDate,
        monthlyTargetUsd,
        shiftScheduleId: selectedShift?.id,
        shift: selectedShift?.name,
        timezone: selectedShift?.timezone ?? editingUser.timezone,
        brandIds: values.brandIds,
        about: values.bio?.trim() || undefined,
        status: values.status,
        streetAddress,
        city,
        state,
        postalCode,
        country,
        address: composedAddress,
        teamIds: values.teamIds,
        teamId,
        teamName,
        department,
      }
      updateUser(editingUser.id, updates)
      toast.success(`Updated user ${values.name.trim()}`)
      onSaved?.({ ...editingUser, ...updates })
    } else {
      const initials = values.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)

      const role = inferRole(values.jobTitle.trim(), department)
      const avatarColor = AVATAR_COLORS[users.length % AVATAR_COLORS.length]

      const created = createUser({
        name: values.name.trim(),
        pseudoName: values.pseudoName?.trim() || undefined,
        email: values.email.trim(),
        phone: values.phone?.trim() || "",
        birthday: values.birthday || "",
        gender: values.gender,
        empId: values.empId.trim(),
        role,
        designation: values.jobTitle.trim(),
        joinedAt: values.joinedAt,
        resignationDate,
        monthlyTargetUsd,
        shiftScheduleId: selectedShift?.id,
        shift: selectedShift?.name,
        timezone: selectedShift?.timezone ?? "America/New_York",
        brandIds: values.brandIds,
        about: values.bio?.trim() || undefined,
        status: values.status,
        streetAddress,
        city,
        state,
        postalCode,
        country,
        address: composedAddress,
        teamIds: values.teamIds,
        teamId,
        teamName,
        department,
        avatarInitials: initials || "ST",
        avatarColor,
        redFlagCount: 0,
        permissions: buildPermissions(role),
      })
      toast.success(`Created user ${created.name}`)
      onSaved?.(created)
    }

    onClose()
  }

  return (
    <>
      <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pr-14">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <SheetTitle>
              {editingUser ? `Edit User — ${editingUser.name}` : "Create User"}
            </SheetTitle>
            <SheetDescription>
              {editingUser
                ? "Update personal information, professional details, address, security credentials, and team assignments."
                : "Add a new staff member with their personal, professional, address, security, and team details."}
            </SheetDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <Label
              htmlFor="usr-active-switch"
              className={cn(
                "cursor-pointer text-xs font-medium",
                isActive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              )}
            >
              {statusValue === "On Leave"
                ? "On Leave"
                : isActive
                  ? "Active"
                  : "Inactive"}
            </Label>
            <Switch
              id="usr-active-switch"
              checked={isActive}
              onCheckedChange={(checked) =>
                form.setValue("status", checked ? "Active" : "Inactive", {
                  shouldDirty: true,
                })
              }
              aria-label="Toggle user active status"
            />
          </div>
        </div>
      </SheetHeader>

      <form
        id="user-form-drawer"
        onSubmit={form.handleSubmit(onSubmit)}
        className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5"
      >
        {/* 1. Personal Information */}
        <section className="space-y-4">
          <SectionHeading
            icon={UserIcon}
            title="Personal Information"
            description="Basic identity and contact details."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="usr-full-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="usr-full-name"
                placeholder="e.g. Sarah Jenkins"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-pseudo-name">Pseudo Name</Label>
              <Input
                id="usr-pseudo-name"
                placeholder="Optional display alias"
                {...form.register("pseudoName")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="usr-email"
                type="email"
                placeholder="name@company.com"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-phone">Phone Number</Label>
              <Input
                id="usr-phone"
                type="tel"
                placeholder="+1 (555) 204-8811"
                {...form.register("phone")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-dob">Date of Birth</Label>
              <Input
                id="usr-dob"
                type="date"
                {...form.register("birthday")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-gender">
                Gender <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="usr-gender">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.gender && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.gender.message}
                </p>
              )}
            </div>
          </div>
        </section>

        <Separator />

        {/* 2. Professional Details */}
        <section className="space-y-4">
          <SectionHeading
            icon={Briefcase}
            title="Professional Details"
            description="Employment identifiers, schedule, targets, and brand scope."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="usr-emp-id">
                Employee ID <span className="text-destructive">*</span>
              </Label>
              <Input
                id="usr-emp-id"
                placeholder="EMP-001"
                {...form.register("empId")}
              />
              {form.formState.errors.empId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.empId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-job-title">
                Job Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="usr-job-title"
                placeholder="e.g. Senior Account Manager"
                {...form.register("jobTitle")}
              />
              {form.formState.errors.jobTitle && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.jobTitle.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-joining-date">
                Joining Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="usr-joining-date"
                type="date"
                {...form.register("joinedAt")}
              />
              {form.formState.errors.joinedAt && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.joinedAt.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-sales-target">Sales Target (USD)</Label>
              <Input
                id="usr-sales-target"
                type="number"
                min={0}
                step="100"
                placeholder="e.g. 25000"
                {...form.register("salesTarget")}
              />
              {form.formState.errors.salesTarget && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.salesTarget.message}
                </p>
              )}
            </div>

            {statusValue === "Inactive" && (
              <div className="space-y-1.5">
                <Label htmlFor="usr-resignation-date">Resignation Date</Label>
                <Input
                  id="usr-resignation-date"
                  type="date"
                  {...form.register("resignationDate")}
                />
              </div>
            )}

            <div className={cn("space-y-1.5", statusValue !== "Inactive" && "sm:col-span-2")}>
              <Label htmlFor="usr-shift">
                Shift Schedule <span className="text-destructive">*</span>
              </Label>
              {shiftSchedules.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                  No shift schedules configured.{" "}
                  <Link
                    href="/hrm/shift-scheduling"
                    className="text-primary underline"
                  >
                    Create a shift schedule
                  </Link>
                  .
                </div>
              ) : (
                <Controller
                  control={form.control}
                  name="shiftScheduleId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="usr-shift">
                        <SelectValue placeholder="Select shift schedule" />
                      </SelectTrigger>
                      <SelectContent>
                        {shiftSchedules.map((shift) => (
                          <SelectItem key={shift.id} value={shift.id}>
                            <span className="flex items-center gap-2">
                              <span>{shift.name}</span>
                              <span className="text-xs text-muted-foreground">
                                ({shift.startTime}–{shift.endTime})
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
              {form.formState.errors.shiftScheduleId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.shiftScheduleId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Associated Brands</Label>
              <Controller
                control={form.control}
                name="brandIds"
                render={({ field }) => (
                  <BrandMultiSelect
                    brands={brands}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="usr-bio">Professional Bio</Label>
              <Textarea
                id="usr-bio"
                rows={3}
                placeholder="Brief summary of experience, specialties, and responsibilities..."
                {...form.register("bio")}
              />
            </div>
          </div>
        </section>

        <Separator />

        {/* 3. Address */}
        <section className="space-y-4">
          <SectionHeading
            icon={MapPin}
            title="Address"
            description="Residential or primary office location details."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="usr-street">Street Address</Label>
              <Input
                id="usr-street"
                placeholder="123 Main Street, Suite 400"
                {...form.register("streetAddress")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-city">City</Label>
              <Input
                id="usr-city"
                placeholder="e.g. New York"
                {...form.register("city")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-state">State / Province</Label>
              <Input
                id="usr-state"
                placeholder="e.g. NY"
                {...form.register("state")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-postal">Postal Code</Label>
              <Input
                id="usr-postal"
                placeholder="e.g. 10001"
                {...form.register("postalCode")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-country">Country</Label>
              <Input
                id="usr-country"
                placeholder="e.g. United States"
                {...form.register("country")}
              />
            </div>
          </div>
        </section>

        <Separator />

        {/* 4. Security */}
        <section className="space-y-4">
          <SectionHeading
            icon={Lock}
            title="Security"
            description={
              isEdit
                ? "Leave blank to keep the current password, or enter a new password to reset it."
                : "Set the initial login password for this account."
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="usr-password">
                Password {!isEdit && <span className="text-destructive">*</span>}
              </Label>
              <div className="relative">
                <Input
                  id="usr-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={isEdit ? "Leave blank to keep current" : "Enter password"}
                  className="pr-9"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="usr-confirm-password">
                Confirm Password{" "}
                {!isEdit && <span className="text-destructive">*</span>}
              </Label>
              <div className="relative">
                <Input
                  id="usr-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={isEdit ? "Confirm new password" : "Re-enter password"}
                  className="pr-9"
                  {...form.register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.confirmPassword && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              Password Requirements
            </div>
            <ul className="space-y-1 text-xs">
              <li
                className={cn(
                  "flex items-center gap-2",
                  hasMinLength ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                )}
              >
                {hasMinLength ? (
                  <CheckCircle2 className="size-3.5 shrink-0" />
                ) : (
                  <Circle className="size-3.5 shrink-0" />
                )}
                Minimum 8 characters
              </li>
              <li
                className={cn(
                  "flex items-center gap-2",
                  hasLetterAndNumber
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                )}
              >
                {hasLetterAndNumber ? (
                  <CheckCircle2 className="size-3.5 shrink-0" />
                ) : (
                  <Circle className="size-3.5 shrink-0" />
                )}
                Letters and numbers required
              </li>
              <li
                className={cn(
                  "flex items-center gap-2",
                  hasSpecialChar
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                )}
              >
                {hasSpecialChar ? (
                  <CheckCircle2 className="size-3.5 shrink-0" />
                ) : (
                  <Circle className="size-3.5 shrink-0" />
                )}
                Special characters recommended
              </li>
            </ul>
          </div>
        </section>

        <Separator />

        {/* 5. Teams */}
        <section className="space-y-4">
          <SectionHeading
            icon={UsersIcon}
            title="Teams"
            description="Select one or more teams this user belongs to."
          />

          <Controller
            control={form.control}
            name="teamIds"
            render={({ field }) => (
              <TeamSelectionList
                teams={teams}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </section>
      </form>

      <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-t border-border bg-background px-6 py-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="user-form-drawer">
          {editingUser ? "Save Changes" : "Create User"}
        </Button>
      </SheetFooter>
    </>
  )
}
