"use client"

import * as React from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import {
  Building2,
  ChevronsUpDown,
  Edit3,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
  Users as UsersIcon,
  X,
} from "lucide-react"
import { AvatarGroup, ConfirmDeleteDialog } from "@/components/shared"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useStore } from "@/lib/store"
import { cn } from "cn"
import {
  TEAM_AND_PROJECT_TYPES,
  type Department,
  type StaffUser,
  type Team,
} from "@/types"

const TEAM_TYPES = [...TEAM_AND_PROJECT_TYPES]

const teamSchema = z.object({
  name: z.string().min(2, "Team name must be at least 2 characters"),
  types: z.array(z.string()).min(1, "Select at least one team type"),
  leadIds: z.array(z.string()),
})

type TeamFormValues = z.infer<typeof teamSchema>

interface AddMemberPopoverProps {
  team: Team
  availableUsers: StaffUser[]
  onAdd: (userId: string) => void
}

function AddMemberPopover({ team, availableUsers, onAdd }: AddMemberPopoverProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="gap-1"
          disabled={availableUsers.length === 0}
          title={
            availableUsers.length === 0
              ? "All active staff members are already in this team"
              : "Add member to team"
          }
        >
          <UserPlus className="size-3" />
          Add Member
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-0">
        <Command>
          <CommandInput placeholder="Search staff..." />
          <CommandList>
            <CommandEmpty>No available staff found.</CommandEmpty>
            <CommandGroup heading={`Add to ${team.name}`}>
              {availableUsers.map((user) => (
                <CommandItem
                  key={user.id}
                  value={`${user.name} ${user.role}`}
                  onSelect={() => {
                    onAdd(user.id)
                    setOpen(false)
                  }}
                >
                  <Avatar size="sm">
                    <AvatarFallback
                      className={cn(
                        "text-[10px] font-semibold text-white",
                        user.avatarColor ?? "bg-blue-600"
                      )}
                    >
                      {user.avatarInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-xs font-medium">
                      {user.name}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {user.role}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

interface DepartmentDrawerProps {
  department: Department | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DepartmentDrawer({
  department,
  open,
  onOpenChange,
}: DepartmentDrawerProps) {
  const {
    teams,
    users,
    createTeam,
    updateTeam,
    deleteTeam,
    checkTeamDeletion,
    addTeamMember,
    removeTeamMember,
  } = useStore()

  const [teamFormOpen, setTeamFormOpen] = React.useState(false)
  const [editingTeam, setEditingTeam] = React.useState<Team | null>(null)
  const [typesPopoverOpen, setTypesPopoverOpen] = React.useState(false)
  const [leadsPopoverOpen, setLeadsPopoverOpen] = React.useState(false)
  const [deleteTeamTarget, setDeleteTeamTarget] = React.useState<Team | null>(null)

  const activeUsers = React.useMemo(
    () => users.filter((u) => u.status === "Active"),
    [users]
  )

  const departmentHeads = React.useMemo(() => {
    if (!department) return []
    return users.filter((u) => department.headIds.includes(u.id))
  }, [department, users])

  const departmentTeams = React.useMemo(() => {
    if (!department) return []
    return teams.filter((t) => t.departmentId === department.id)
  }, [department, teams])

  const form = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: {
      name: "",
      types: [TEAM_TYPES[0]],
      leadIds: [],
    },
  })

  // Reset inline team form when switching departments or closing drawer
  React.useEffect(() => {
    if (!open) {
      setTeamFormOpen(false)
      setEditingTeam(null)
    }
  }, [open, department?.id])

  function openCreateTeam() {
    setEditingTeam(null)
    form.reset({
      name: "",
      types: [TEAM_TYPES[0]],
      leadIds: [],
    })
    setTeamFormOpen(true)
  }

  function openEditTeam(team: Team) {
    setEditingTeam(team)
    const headSet = new Set(department?.headIds ?? [])
    const memberSet = new Set(team.memberIds)
    const existingLeadIds = (
      team.leadIds && team.leadIds.length > 0
        ? team.leadIds
        : team.leadId
          ? [team.leadId]
          : []
    ).filter((id) => memberSet.has(id) && !headSet.has(id))
    form.reset({
      name: team.name,
      types: team.types && team.types.length > 0 ? team.types : [TEAM_TYPES[0]],
      leadIds: existingLeadIds,
    })
    setTeamFormOpen(true)
  }

  function onSubmitTeam(values: TeamFormValues) {
    if (!department) return
    const headSet = new Set(department.headIds)

    if (editingTeam) {
      const memberSet = new Set(editingTeam.memberIds)
      const validLeadIds = values.leadIds.filter(
        (id) => memberSet.has(id) && !headSet.has(id)
      )
      if (editingTeam.memberIds.length > 0 && validLeadIds.length === 0) {
        form.setError("leadIds", {
          type: "manual",
          message: "Select at least one Team Lead from the team members",
        })
        return
      }
      const selectedLeads = users.filter((u) => validLeadIds.includes(u.id))
      const leadName =
        selectedLeads.length > 0
          ? selectedLeads.map((l) => l.name).join(", ")
          : "Unassigned"

      updateTeam(editingTeam.id, {
        name: values.name.trim(),
        types: values.types,
        departmentId: department.id,
        department: department.name,
        leadId: validLeadIds[0] ?? "",
        leadIds: validLeadIds,
        leadName,
      })
      toast.success(`Updated team "${values.name.trim()}"`)
    } else {
      const created = createTeam({
        name: values.name.trim(),
        types: values.types,
        departmentId: department.id,
        department: department.name,
        leadId: "",
        leadIds: [],
        leadName: "Unassigned",
        memberIds: [],
        brandIds: [],
        activeProjects: 0,
      })
      toast.success(`Created team "${created.name}" in ${department.name}`)
    }

    form.reset()
    setEditingTeam(null)
    setTeamFormOpen(false)
  }

  function promptDeleteTeam(team: Team) {
    const check = checkTeamDeletion(team.id)
    if (!check.allowed) {
      toast.error(
        check.reason ||
          "Cannot delete this team because staff members are still assigned to it."
      )
      return
    }
    setDeleteTeamTarget(team)
  }

  function handleConfirmDeleteTeam() {
    if (!deleteTeamTarget) return
    const res = deleteTeam(deleteTeamTarget.id)
    if (!res.allowed) {
      toast.error(res.reason || "Failed to delete team.")
    } else {
      toast.success(`Deleted team "${deleteTeamTarget.name}"`)
      if (editingTeam?.id === deleteTeamTarget.id) {
        setTeamFormOpen(false)
        setEditingTeam(null)
      }
    }
    setDeleteTeamTarget(null)
  }

  function handleAddMember(team: Team, userId: string) {
    const user = users.find((u) => u.id === userId)
    addTeamMember(team.id, userId)
    toast.success(`Added ${user?.name ?? "member"} to ${team.name}`)
  }

  function handleRemoveMember(team: Team, userId: string) {
    const user = users.find((u) => u.id === userId)
    removeTeamMember(team.id, userId)
    toast.success(`Removed ${user?.name ?? "member"} from ${team.name}`)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex flex-col p-0 sm:max-w-2xl">
          {department ? (
            <>
              <SheetHeader className="border-b border-border px-6 py-4">
                <div className="flex items-start justify-between gap-3 pr-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="size-4 text-primary" />
                      <SheetTitle className="text-lg">
                        {department.name}
                      </SheetTitle>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {department.id}
                      </Badge>
                    </div>
                    <SheetDescription>
                      Manage teams and team members within this department.
                    </SheetDescription>
                  </div>
                </div>

                {/* Head(s) of Department — colorful AvatarGroup matching table */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Head of Department:
                  </span>
                  {departmentHeads.length > 0 ? (
                    <AvatarGroup people={departmentHeads} max={6} />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Unassigned
                    </span>
                  )}
                </div>
              </SheetHeader>

              <ScrollArea className="flex-1 px-6 py-4">
                <div className="space-y-5">
                  {/* Teams Header + Add Team Button */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">Teams</h3>
                      <Badge variant="secondary" className="tabular-nums">
                        {departmentTeams.length}
                      </Badge>
                    </div>
                    {!teamFormOpen && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={openCreateTeam}
                        className="gap-1.5"
                      >
                        <Plus className="size-3.5" />
                        New Team
                      </Button>
                    )}
                  </div>

                  {/* Inline Create / Edit Team Form */}
                  {teamFormOpen && (
                    <form
                      onSubmit={form.handleSubmit(onSubmitTeam)}
                      className="space-y-3 rounded-lg border border-border bg-muted/30 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium">
                          {editingTeam
                            ? `Edit Team "${editingTeam.name}"`
                            : `New Team in ${department.name}`}
                        </h4>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="drawer-team-name">Team Name</Label>
                          <Input
                            id="drawer-team-name"
                            placeholder="E.g. Frontend Pod"
                            {...form.register("name")}
                          />
                          {form.formState.errors.name && (
                            <p className="text-xs text-destructive">
                              {form.formState.errors.name.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <Label>Team Lead (from team members)</Label>
                          {!editingTeam ? (
                            <div className="rounded-md border border-dashed border-border p-2.5 text-xs text-muted-foreground">
                              Add members to the team after creating it, then
                              edit the team to assign Team Lead(s).
                            </div>
                          ) : (
                            (() => {
                              const eligibleLeads = users.filter(
                                (u) =>
                                  editingTeam.memberIds.includes(u.id) &&
                                  !department.headIds.includes(u.id)
                              )
                              if (eligibleLeads.length === 0) {
                                return (
                                  <div className="rounded-md border border-dashed border-border p-2.5 text-xs text-muted-foreground">
                                    No eligible members yet. Add members to
                                    this team first (HODs cannot be Team Lead).
                                  </div>
                                )
                              }
                              return (
                                <Controller
                                  control={form.control}
                                  name="leadIds"
                                  render={({ field }) => {
                                    const selectedLeads = eligibleLeads.filter(
                                      (u) => field.value.includes(u.id)
                                    )

                                    function toggleLead(userId: string) {
                                      const exists =
                                        field.value.includes(userId)
                                      const next = exists
                                        ? field.value.filter(
                                            (id) => id !== userId
                                          )
                                        : [...field.value, userId]
                                      field.onChange(next)
                                    }

                                    return (
                                      <div className="space-y-2">
                                        <Popover
                                          open={leadsPopoverOpen}
                                          onOpenChange={setLeadsPopoverOpen}
                                        >
                                          <PopoverTrigger asChild>
                                            <Button
                                              type="button"
                                              variant="outline"
                                              role="combobox"
                                              aria-expanded={leadsPopoverOpen}
                                              className="w-full justify-between font-normal"
                                            >
                                              <span className="truncate">
                                                {selectedLeads.length === 0
                                                  ? "Select Team Lead(s)..."
                                                  : `${selectedLeads.length} selected`}
                                              </span>
                                              <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                                            </Button>
                                          </PopoverTrigger>
                                          <PopoverContent
                                            align="start"
                                            className="w-72 p-0"
                                          >
                                            <Command>
                                              <CommandInput placeholder="Search team members..." />
                                              <CommandList>
                                                <CommandEmpty>
                                                  No eligible member found.
                                                </CommandEmpty>
                                                <CommandGroup>
                                                  {eligibleLeads.map((u) => {
                                                    const checked =
                                                      field.value.includes(u.id)
                                                    return (
                                                      <CommandItem
                                                        key={u.id}
                                                        value={`${u.name} ${u.role}`}
                                                        onSelect={() =>
                                                          toggleLead(u.id)
                                                        }
                                                      >
                                                        <Checkbox
                                                          checked={checked}
                                                          className="pointer-events-none"
                                                        />
                                                        <div className="flex min-w-0 flex-1 flex-col">
                                                          <span className="truncate text-sm font-medium">
                                                            {u.name}
                                                          </span>
                                                          <span className="truncate text-xs text-muted-foreground">
                                                            {u.role}
                                                          </span>
                                                        </div>
                                                      </CommandItem>
                                                    )
                                                  })}
                                                </CommandGroup>
                                              </CommandList>
                                            </Command>
                                          </PopoverContent>
                                        </Popover>

                                        {selectedLeads.length > 0 && (
                                          <div className="flex flex-wrap gap-1">
                                            {selectedLeads.map((lead) => (
                                              <Badge
                                                key={lead.id}
                                                variant="secondary"
                                                className="gap-1 pr-1 text-[11px]"
                                              >
                                                <span>{lead.name}</span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    toggleLead(lead.id)
                                                  }
                                                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                                  title={`Remove ${lead.name}`}
                                                >
                                                  <X className="size-2.5" />
                                                </button>
                                              </Badge>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )
                                  }}
                                />
                              )
                            })()
                          )}
                          {form.formState.errors.leadIds && (
                            <p className="text-xs text-destructive">
                              {form.formState.errors.leadIds.message}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Team Type (1 or more required)</Label>
                        <Controller
                          control={form.control}
                          name="types"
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
                                          ? "Select team type(s)..."
                                          : `${field.value.length} selected`}
                                      </span>
                                      <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    align="start"
                                    className="w-72 p-0"
                                  >
                                    <Command>
                                      <CommandInput placeholder="Search team types..." />
                                      <CommandList>
                                        <CommandEmpty>
                                          No type found.
                                        </CommandEmpty>
                                        <CommandGroup>
                                          {TEAM_TYPES.map((typeName) => {
                                            const checked =
                                              field.value.includes(typeName)
                                            return (
                                              <CommandItem
                                                key={typeName}
                                                value={typeName}
                                                onSelect={() =>
                                                  toggleType(typeName)
                                                }
                                              >
                                                <Checkbox
                                                  checked={checked}
                                                  className="pointer-events-none"
                                                />
                                                <span className="text-sm">
                                                  {typeName}
                                                </span>
                                              </CommandItem>
                                            )
                                          })}
                                        </CommandGroup>
                                      </CommandList>
                                    </Command>
                                  </PopoverContent>
                                </Popover>

                                {field.value.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {field.value.map((typeName) => (
                                      <Badge
                                        key={typeName}
                                        variant="secondary"
                                        className="gap-1 pr-1 text-[11px]"
                                      >
                                        <span>{typeName}</span>
                                        <button
                                          type="button"
                                          onClick={() => toggleType(typeName)}
                                          className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                          title={`Remove ${typeName}`}
                                        >
                                          <X className="size-2.5" />
                                        </button>
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )
                          }}
                        />
                        {form.formState.errors.types && (
                          <p className="text-xs text-destructive">
                            {form.formState.errors.types.message}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setTeamFormOpen(false)
                            setEditingTeam(null)
                          }}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" size="sm">
                          {editingTeam ? "Save Team" : "Create Team"}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Teams List */}
                  {departmentTeams.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center">
                      <UsersIcon className="size-8 text-muted-foreground/60" />
                      <p className="mt-2 text-sm font-medium">
                        No teams in this department yet
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Create a team to organize members under {department.name}.
                      </p>
                      {!teamFormOpen && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={openCreateTeam}
                          className="mt-4 gap-1.5"
                        >
                          <Plus className="size-3.5" />
                          Add First Team
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {departmentTeams.map((team) => {
                        const teamLeadIds =
                          team.leadIds && team.leadIds.length > 0
                            ? team.leadIds
                            : team.leadId
                              ? [team.leadId]
                              : []
                        const teamLeads = users.filter((u) =>
                          teamLeadIds.includes(u.id)
                        )
                        const members = users.filter((u) =>
                          team.memberIds.includes(u.id)
                        )
                        const availableUsers = activeUsers.filter(
                          (u) =>
                            !team.memberIds.includes(u.id) &&
                            !department.headIds.includes(u.id)
                        )

                        return (
                          <div
                            key={team.id}
                            className="rounded-lg border border-border bg-card p-4 shadow-xs"
                          >
                            {/* Team Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="font-semibold text-sm">
                                    {team.name}
                                  </h4>
                                  {team.types?.map((typeName) => (
                                    <Badge
                                      key={typeName}
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      {typeName}
                                    </Badge>
                                  ))}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs text-muted-foreground">
                                    Team Lead:
                                  </span>
                                  {teamLeads.length > 0 ? (
                                    <AvatarGroup people={teamLeads} max={5} />
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      Unassigned
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => openEditTeam(team)}
                                  title="Edit team"
                                >
                                  <Edit3 className="size-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => promptDeleteTeam(team)}
                                  title="Delete team"
                                  className="text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>

                            <Separator className="my-3" />

                            {/* Team Members Section */}
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground">
                                  Members ({members.length})
                                </span>
                                <AddMemberPopover
                                  team={team}
                                  availableUsers={availableUsers}
                                  onAdd={(userId) =>
                                    handleAddMember(team, userId)
                                  }
                                />
                              </div>

                              {members.length === 0 ? (
                                <p className="text-xs italic text-muted-foreground">
                                  No members assigned to this team.
                                </p>
                              ) : (
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {members.map((member) => (
                                    <div
                                      key={member.id}
                                      className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/20 px-2.5 py-1.5"
                                    >
                                      <div className="flex min-w-0 items-center gap-2">
                                        <Avatar size="sm">
                                          <AvatarFallback
                                            className={cn(
                                              "text-[10px] font-semibold text-white",
                                              member.avatarColor ?? "bg-blue-600"
                                            )}
                                          >
                                            {member.avatarInitials}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                          <div className="truncate text-xs font-medium">
                                            {member.name}
                                          </div>
                                          <div className="truncate text-[11px] text-muted-foreground">
                                            {member.role}
                                          </div>
                                        </div>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() =>
                                          handleRemoveMember(team, member.id)
                                        }
                                        title={`Remove ${member.name} from ${team.name}`}
                                        className="shrink-0 text-muted-foreground hover:text-destructive"
                                      >
                                        <UserMinus className="size-3.5" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={Boolean(deleteTeamTarget)}
        onOpenChange={(v) => !v && setDeleteTeamTarget(null)}
        title={`Delete Team "${deleteTeamTarget?.name}"?`}
        description="Are you sure you want to remove this team from the department?"
        onConfirm={handleConfirmDeleteTeam}
      />
    </>
  )
}
