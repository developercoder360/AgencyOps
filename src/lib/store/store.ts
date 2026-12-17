import {
  createInitialEmptyData,
  STORE_VERSION,
  type StoreData,
  type Team,
} from "./types"
import {
  clearStoredData,
  getStorageEstimate,
  loadStoredData,
  saveStoredData,
  type StorageEstimate,
} from "./storage"
import {
  checkBrandDeletion,
  checkCityDeletion,
  checkDepartmentDeletion,
  checkInvoiceDeletion,
  checkLeadDeletion,
  checkLeaveTypeDeletion,
  checkProjectDeletion,
  checkShiftDeletion,
  checkSignUpDeletion,
  checkTeamDeletion,
  checkUserDeletion,
  type DeletionCheckResult,
} from "./relations"
import { migrateTask } from "./storage"
import type {
  ActivityComment,
  AppNotification,
  BriefRecord,
  AttachmentFile,
  AttendanceRecord,
  Brand,
  ChatMessage,
  ChatThread,
  City,
  Department,
  ExportLog,
  FileItem,
  FilePermissionKey,
  FileScope,
  FileViewMode,
  Holiday,
  Invoice,
  Lead,
  LeaveBalance,
  LeavePolicy,
  LeaveRequest,
  LeaveType,
  SpecialWorkDay,
  MarketingSpend,
  Project,
  ProjectFile,
  QAReviewEvent,
  RevisionCategory,
  RevisionPriority,
  RevisionStatus,
  RevisionType,
  ShiftSchedule,
  SignUp,
  StaffUser,
  Task,
  TaskActivityEvent,
  TaskComment,
  TaskFile,
  TaskPermissionKey,
  TaskPriority,
  TaskRevision,
  TaskStatus,
  TasksViewMode,
  Transaction,
  UserFilePermissions,
  UserTaskPermissions,
} from "@/types"
import { toast } from "sonner"
import { getDemoDataset } from "@/demo-data"
import {
  DEFAULT_FILE_PERMISSIONS,
  DEFAULT_TASK_PERMISSIONS,
} from "@/lib/permissions"

type Listener = () => void

export class StoreManager {
  private readonly serverSnapshot: StoreData
  private data: StoreData
  private listeners: Set<Listener> = new Set()
  private isClient = false

  constructor() {
    this.serverSnapshot = createInitialEmptyData()
    this.data = this.serverSnapshot
  }

  public initClient(shouldNotify = true): void {
    if (this.isClient || typeof window === "undefined") return
    this.isClient = true
    this.data = loadStoredData()
    if (shouldNotify && this.listeners.size > 0) {
      this.notify()
    }

    window.addEventListener("storage", (e) => {
      if (e.key === "agencyops:data:v1") {
        this.data = loadStoredData()
        this.notify()
      }
    })
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.initClient(false)
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public getSnapshot = (): StoreData => {
    if (!this.isClient && typeof window !== "undefined") {
      this.initClient(false)
    }
    return this.data
  }

  public getServerSnapshot = (): StoreData => {
    return this.serverSnapshot
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener()
      } catch (e) {
        console.error("Error in store listener:", e)
      }
    }
  }

  private setAndPersist(updater: (prev: StoreData) => StoreData): boolean {
    const next = updater(this.data)
    const result = saveStoredData(next)
    if (!result.success && result.error) {
      toast.error(result.error)
    }
    this.data = next
    this.notify()
    return result.success
  }

  // --- Brand Actions ---
  public createBrand(brand: Omit<Brand, "id" | "createdAt"> & { id?: string; createdAt?: string }): Brand {
    const newBrand: Brand = {
      ...brand,
      id: brand.id || `brd-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: brand.createdAt || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      brands: [newBrand, ...s.brands],
    }))
    return newBrand
  }

  public updateBrand(id: string, updates: Partial<Brand>): void {
    this.setAndPersist((s) => ({
      ...s,
      brands: s.brands.map((b) => (b.id === id ? { ...b, ...updates } : b)),
      // Synchronize brandName across related entities if updated
      leads: updates.name
        ? s.leads.map((l) => (l.brandId === id ? { ...l, brandName: updates.name! } : l))
        : s.leads,
      projects: updates.name
        ? s.projects.map((p) => (p.brandId === id ? { ...p, brandName: updates.name! } : p))
        : s.projects,
      invoices: updates.name
        ? s.invoices.map((i) => (i.brandId === id ? { ...i, brandName: updates.name! } : i))
        : s.invoices,
    }))
  }

  public deleteBrand(id: string): DeletionCheckResult {
    const check = checkBrandDeletion(this.data, id)
    if (!check.allowed) {
      return check
    }
    this.setAndPersist((s) => ({
      ...s,
      brands: s.brands.filter((b) => b.id !== id),
    }))
    return { allowed: true }
  }

  // --- City Actions ---
  public createCity(
    city: Omit<City, "id" | "activeClients" | "leadCount" | "status"> & {
      id?: string
      activeClients?: number
      leadCount?: number
      status?: City["status"]
    }
  ): City {
    const newCity: City = {
      activeClients: 0,
      leadCount: 0,
      status: "Active",
      ...city,
      id: city.id || `cit-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      cities: [...s.cities, newCity],
    }))
    return newCity
  }

  public updateCity(id: string, updates: Partial<City>): void {
    this.setAndPersist((s) => ({
      ...s,
      cities: s.cities.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }))
  }

  public deleteCity(id: string): DeletionCheckResult {
    const check = checkCityDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      cities: s.cities.filter((c) => c.id !== id),
    }))
    return { allowed: true }
  }

  // --- Department Actions ---
  public createDepartment(
    department: Omit<Department, "id" | "createdAt"> & { id?: string; createdAt?: string }
  ): Department {
    const newDept: Department = {
      ...department,
      id: department.id?.trim() || `dept-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: department.createdAt || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      departments: [...s.departments, newDept],
    }))
    return newDept
  }

  public updateDepartment(id: string, updates: Partial<Department>): void {
    const existing = this.data.departments.find((d) => d.id === id)
    const nextName = updates.name?.trim()
    const nextHeadIds = updates.headIds
    this.setAndPersist((s) => ({
      ...s,
      departments: s.departments.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      teams: s.teams.map((t) => {
        if (t.departmentId !== id) return t
        let updatedTeam =
          nextName && existing && nextName !== existing.name
            ? { ...t, department: nextName }
            : t
        if (nextHeadIds && nextHeadIds.length > 0) {
          const headSet = new Set(nextHeadIds)
          const filteredMembers = updatedTeam.memberIds.filter((uid) => !headSet.has(uid))
          const currentLeadIds =
            updatedTeam.leadIds && updatedTeam.leadIds.length > 0
              ? updatedTeam.leadIds
              : updatedTeam.leadId
                ? [updatedTeam.leadId]
                : []
          const filteredLeads = currentLeadIds.filter((uid) => !headSet.has(uid))
          const leadUsers = s.users.filter((u) => filteredLeads.includes(u.id))
          updatedTeam = {
            ...updatedTeam,
            memberIds: filteredMembers,
            leadIds: filteredLeads,
            leadId: filteredLeads[0] ?? "",
            leadName:
              leadUsers.length > 0
                ? leadUsers.map((u) => u.name).join(", ")
                : "Unassigned",
          }
        }
        return updatedTeam
      }),
      users:
        nextName && existing && nextName !== existing.name
          ? s.users.map((u) => {
              const userTeam = s.teams.find((t) => t.id === u.teamId)
              if (userTeam?.departmentId === id || u.department === existing.name) {
                return { ...u, department: nextName }
              }
              return u
            })
          : s.users,
    }))
  }

  public deleteDepartment(id: string): DeletionCheckResult {
    const check = checkDepartmentDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      departments: s.departments.filter((d) => d.id !== id),
    }))
    return { allowed: true }
  }

  // --- Team Actions ---
  public createTeam(team: Omit<Team, "id" | "createdAt"> & { id?: string; createdAt?: string }): Team {
    const newTeam: Team = {
      ...team,
      id: team.id || `tm-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: team.createdAt || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      teams: [...s.teams, newTeam],
    }))
    return newTeam
  }

  public updateTeam(id: string, updates: Partial<Team>): void {
    this.setAndPersist((s) => ({
      ...s,
      teams: s.teams.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      users:
        updates.name || updates.department
          ? s.users.map((u) =>
              u.teamId === id
                ? {
                    ...u,
                    teamName: updates.name ?? u.teamName,
                    department: updates.department ?? u.department,
                  }
                : u
            )
          : s.users,
    }))
  }

  public deleteTeam(id: string): DeletionCheckResult {
    const check = checkTeamDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      teams: s.teams.filter((t) => t.id !== id),
    }))
    return { allowed: true }
  }

  public addTeamMember(teamId: string, userId: string): void {
    this.setAndPersist((s) => {
      const targetTeam = s.teams.find((t) => t.id === teamId)
      if (!targetTeam) return s
      if (targetTeam.memberIds.includes(userId)) return s
      return {
        ...s,
        teams: s.teams.map((t) =>
          t.id === teamId ? { ...t, memberIds: [...t.memberIds, userId] } : t
        ),
        users: s.users.map((u) =>
          u.id === userId && !u.teamId
            ? {
                ...u,
                teamId: targetTeam.id,
                teamName: targetTeam.name,
                department: targetTeam.department,
              }
            : u
        ),
      }
    })
  }

  public removeTeamMember(teamId: string, userId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      teams: s.teams.map((t) => {
        if (t.id !== teamId) return t
        const nextMembers = t.memberIds.filter((id) => id !== userId)
        const currentLeadIds =
          t.leadIds && t.leadIds.length > 0
            ? t.leadIds
            : t.leadId
              ? [t.leadId]
              : []
        const nextLeadIds = currentLeadIds.filter((id) => id !== userId)
        const leadUsers = s.users.filter((u) => nextLeadIds.includes(u.id))
        return {
          ...t,
          memberIds: nextMembers,
          leadIds: nextLeadIds,
          leadId: nextLeadIds[0] ?? "",
          leadName:
            leadUsers.length > 0
              ? leadUsers.map((u) => u.name).join(", ")
              : "Unassigned",
        }
      }),
      users: s.users.map((u) =>
        u.id === userId && u.teamId === teamId
          ? { ...u, teamId: "", teamName: "Unassigned" }
          : u
      ),
    }))
  }

  // --- User Actions ---
  public createUser(
    user: Omit<StaffUser, "id" | "joinedAt" | "brandIds" | "timezone" | "birthday" | "monthlyTargetUsd" | "redFlagCount"> & {
      id?: string
      joinedAt?: string
      brandIds?: string[]
      timezone?: string
      birthday?: string
      monthlyTargetUsd?: number
      redFlagCount?: number
    }
  ): StaffUser {
    const newUser: StaffUser = {
      brandIds: [],
      timezone: "America/New_York",
      birthday: "",
      monthlyTargetUsd: 0,
      redFlagCount: 0,
      ...user,
      id: user.id || `usr-${crypto.randomUUID().slice(0, 8)}`,
      joinedAt: user.joinedAt || new Date().toISOString().slice(0, 10),
    }
    const targetTeamIds = new Set(
      newUser.teamIds && newUser.teamIds.length > 0
        ? newUser.teamIds
        : newUser.teamId
          ? [newUser.teamId]
          : []
    )
    this.setAndPersist((s) => ({
      ...s,
      users: [...s.users, newUser],
      teams:
        targetTeamIds.size > 0
          ? s.teams.map((t) =>
              targetTeamIds.has(t.id) && !t.memberIds.includes(newUser.id)
                ? { ...t, memberIds: [...t.memberIds, newUser.id] }
                : t
            )
          : s.teams,
      leaveBalances: [
        ...s.leaveBalances,
        {
          id: `lb-${newUser.id}`,
          userId: newUser.id,
          userName: newUser.name,
          department: newUser.department,
          annualTotal: 20,
          annualUsed: 0,
          sickTotal: 10,
          sickUsed: 0,
          casualTotal: 6,
          casualUsed: 0,
          carryForward: 0,
        },
      ],
    }))
    return newUser
  }

  public updateUser(id: string, updates: Partial<StaffUser>): void {
    this.setAndPersist((s) => {
      const nextTeams =
        updates.teamIds !== undefined
          ? s.teams.map((t) => {
              const shouldBeMember = updates.teamIds!.includes(t.id)
              const isMember = t.memberIds.includes(id)
              if (shouldBeMember && !isMember) {
                return { ...t, memberIds: [...t.memberIds, id] }
              }
              if (!shouldBeMember && isMember) {
                return { ...t, memberIds: t.memberIds.filter((m) => m !== id) }
              }
              return t
            })
          : s.teams
      return {
        ...s,
        users: s.users.map((u) => (u.id === id ? { ...u, ...updates } : u)),
        teams: nextTeams,
        leaveBalances:
          updates.name || updates.department
            ? s.leaveBalances.map((b) =>
                b.userId === id
                  ? {
                      ...b,
                      userName: updates.name ?? b.userName,
                      department: updates.department ?? b.department,
                    }
                  : b
              )
            : s.leaveBalances,
      }
    })
  }

  public deleteUser(id: string): DeletionCheckResult {
    const check = checkUserDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      users: s.users.filter((u) => u.id !== id),
      leaveBalances: s.leaveBalances.filter((b) => b.userId !== id),
    }))
    return { allowed: true }
  }

  // --- Lead Actions ---
  public createLead(
    lead: Omit<Lead, "id" | "code" | "createdAt" | "assignmentHistory"> & {
      id?: string
      code?: string
      createdAt?: string
      assignmentHistory?: Lead["assignmentHistory"]
    }
  ): Lead {
    const nextSeq = this.data.leads.length + 101
    const newLead: Lead = {
      code: `LD-${nextSeq}`,
      assignmentHistory: [],
      ...lead,
      id: lead.id || `ld-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: lead.createdAt || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      leads: [newLead, ...s.leads],
    }))
    return newLead
  }

  public updateLead(id: string, updates: Partial<Lead>): void {
    this.setAndPersist((s) => ({
      ...s,
      leads: s.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    }))
  }

  public deleteLead(id: string): DeletionCheckResult {
    const check = checkLeadDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      leads: s.leads.filter((l) => l.id !== id),
    }))
    return { allowed: true }
  }

  // --- Brief Actions ---
  public createBrief(
    brief: Omit<BriefRecord, "id" | "code" | "createdAt"> & {
      id?: string
      code?: string
      createdAt?: string
    }
  ): BriefRecord {
    const num = 100 + this.data.briefs.length + 1
    const newBrief: BriefRecord = {
      ...brief,
      id: brief.id || `brf-${crypto.randomUUID().slice(0, 8)}`,
      code: brief.code || `BRF-${num}`,
      createdAt: brief.createdAt || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      briefs: [newBrief, ...s.briefs],
    }))
    return newBrief
  }

  public deleteBrief(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      briefs: s.briefs.filter((b) => b.id !== id),
    }))
  }

  // --- SignUp Actions ---
  public createSignUp(signup: Omit<SignUp, "id" | "createdAt"> & { id?: string; createdAt?: string }): SignUp {
    const newSignUp: SignUp = {
      ...signup,
      id: signup.id || `sgn-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: signup.createdAt || new Date().toISOString().replace("T", " ").slice(0, 16),
    }
    this.setAndPersist((s) => ({
      ...s,
      signups: [newSignUp, ...s.signups],
    }))
    return newSignUp
  }

  public updateSignUp(id: string, updates: Partial<SignUp>): void {
    this.setAndPersist((s) => ({
      ...s,
      signups: s.signups.map((sg) => (sg.id === id ? { ...sg, ...updates } : sg)),
    }))
  }

  public deleteSignUp(id: string): DeletionCheckResult {
    const check = checkSignUpDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      signups: s.signups.filter((sg) => sg.id !== id),
    }))
    return { allowed: true }
  }

  public convertSignUpToLead(
    signupId: string,
    leadData?: Partial<{
      estimatedValue: number
      currency: "USD" | "GBP" | "CAD"
      assignedStaffId: string
      city: string
    }>
  ): Lead | null {
    const signup = this.data.signups.find((s) => s.id === signupId)
    if (!signup) return null

    const brand = this.data.brands.find((b) => b.id === signup.brandId) ?? this.data.brands[0]
    const leadCode = `LD-${String(this.data.leads.length + 101).padStart(4, "0")}`

    const newLead: Lead = {
      id: `ld-${crypto.randomUUID().slice(0, 8)}`,
      code: leadCode,
      name: signup.name,
      email: signup.email,
      phone: signup.phone,
      company: `${signup.name.split(" ")[0]}'s Brand`,
      brandId: signup.brandId,
      brandName: brand ? brand.name : signup.brandName,
      source: signup.source,
      city: leadData?.city || signup.city || "New York",
      country: "United States",
      estimatedValue: leadData?.estimatedValue || 5000,
      currency: leadData?.currency || "USD",
      status: "New",
      assignedStaffIds: [leadData?.assignedStaffId || this.data.users[0]?.id || "usr-admin"],
      createdAt: new Date().toISOString().slice(0, 10),
      notes: `Converted from Sign Up ${signup.code}. Interest: ${signup.serviceInterest}`,
      assignmentHistory: [
        {
          id: `hist-${crypto.randomUUID().slice(0, 8)}`,
          fromStaffName: null,
          toStaffName:
            this.data.users.find((u) => u.id === leadData?.assignedStaffId)?.name ?? "Assigned Staff",
          assignedBy: "System",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          note: `Auto-assigned upon conversion from Sign Up ${signup.code}`,
        },
      ],
    }

    this.setAndPersist((s) => ({
      ...s,
      leads: [newLead, ...s.leads],
      signups: s.signups.map((sg) =>
        sg.id === signupId ? { ...sg, convertedToLead: true, leadId: newLead.id } : sg
      ),
    }))

    return newLead
  }

  // --- Invoice Actions ---
  public createInvoice(
    inv: Omit<Invoice, "id" | "invoiceNumber" | "issuedAt"> & {
      id?: string
      invoiceNumber?: string
      issuedAt?: string
    }
  ): Invoice {
    const invoiceNumber =
      inv.invoiceNumber || `INV-2026-${String(this.data.invoices.length + 1060).padStart(4, "0")}`
    const nowTimestamp = new Date().toISOString().replace("T", " ").slice(0, 16)
    const creatorName =
      inv.createdBy ||
      this.data.users.find((u) => u.id === inv.salesRepId)?.name ||
      this.data.users[0]?.name ||
      "Marcus Vance"
    const newInvoice: Invoice = {
      ...inv,
      saleType: inv.saleType || "Sale",
      id: inv.id || `inv-${crypto.randomUUID().slice(0, 8)}`,
      invoiceNumber,
      issuedAt: inv.issuedAt || nowTimestamp.slice(0, 10),
      createdAt: inv.createdAt || nowTimestamp,
      createdBy: creatorName,
    }
    this.setAndPersist((s) => ({
      ...s,
      invoices: [newInvoice, ...s.invoices],
    }))
    return newInvoice
  }

  public updateInvoice(id: string, updates: Partial<Invoice>): void {
    this.setAndPersist((s) => ({
      ...s,
      invoices: s.invoices.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    }))
  }

  public deleteInvoice(id: string): DeletionCheckResult {
    const check = checkInvoiceDeletion(this.data, id)
    if (!check.allowed) return check

    // Cascades uncaptured transactions
    this.setAndPersist((s) => ({
      ...s,
      invoices: s.invoices.filter((i) => i.id !== id),
      transactions: s.transactions.filter((tx) => tx.invoiceId !== id),
    }))
    return { allowed: true }
  }

  // --- Transaction Actions ---
  public createTransaction(
    tx: Omit<Transaction, "id" | "createdAt" | "events"> & {
      id?: string
      createdAt?: string
      events?: Transaction["events"]
    }
  ): Transaction {
    const newTx: Transaction = {
      ...tx,
      id: tx.id || `tx-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: tx.createdAt || new Date().toISOString().slice(0, 10),
      events: tx.events || [],
    }
    this.setAndPersist((s) => ({
      ...s,
      transactions: [newTx, ...s.transactions],
    }))
    return newTx
  }

  public updateTransaction(id: string, updates: Partial<Transaction>): void {
    this.setAndPersist((s) => ({
      ...s,
      transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }))
  }

  public deleteTransaction(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      transactions: s.transactions.filter((t) => t.id !== id),
    }))
  }

  // --- Marketing Spend Actions ---
  public createMarketingSpend(
    ms: Omit<MarketingSpend, "id" | "date"> & { id?: string; date?: string }
  ): MarketingSpend {
    const newMs: MarketingSpend = {
      ...ms,
      id: ms.id || `mkt-${crypto.randomUUID().slice(0, 8)}`,
      date: ms.date || new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      marketingSpendings: [newMs, ...s.marketingSpendings],
    }))
    return newMs
  }

  public updateMarketingSpend(id: string, updates: Partial<MarketingSpend>): void {
    this.setAndPersist((s) => ({
      ...s,
      marketingSpendings: s.marketingSpendings.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      ),
    }))
  }

  public deleteMarketingSpend(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      marketingSpendings: s.marketingSpendings.filter((m) => m.id !== id),
    }))
  }

  // --- Project Actions ---
  public createProject(
    project: Omit<Project, "id" | "files" | "comments"> & {
      id?: string
      files?: ProjectFile[]
      comments?: ActivityComment[]
    }
  ): Project {
    const newProject: Project = {
      ...project,
      id: project.id || `prj-${crypto.randomUUID().slice(0, 8)}`,
      files: project.files || [],
      comments: project.comments || [],
    }

    // Auto-create chat thread for the project
    const newThread: ChatThread = {
      id: `th-${newProject.id}`,
      projectId: newProject.id,
      projectName: newProject.name,
      brandName: newProject.brandName,
      participantIds: [newProject.managerId, ...newProject.memberIds],
      unreadCount: 0,
      lastMessageAt: "Just now",
      lastMessagePreview: `Project ${newProject.code} channel initialized.`,
      messages: [
        {
          id: `msg-${crypto.randomUUID().slice(0, 8)}`,
          senderId: newProject.managerId || "usr-admin",
          senderName:
            this.data.users.find((u) => u.id === newProject.managerId)?.name || "Project Admin",
          senderInitials: "PA",
          content: `Welcome to ${newProject.name}! Deliverables and milestones will be tracked here.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          readByIds: [newProject.managerId || "usr-admin"],
        },
      ],
    }

    this.setAndPersist((s) => ({
      ...s,
      projects: [newProject, ...s.projects],
      chatThreads: [newThread, ...s.chatThreads],
    }))
    return newProject
  }

  public updateProject(id: string, updates: Partial<Project>): void {
    this.setAndPersist((s) => ({
      ...s,
      projects: s.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      tasks: updates.name
        ? s.tasks.map((t) => (t.projectId === id ? { ...t, projectName: updates.name! } : t))
        : s.tasks,
      chatThreads: updates.name
        ? s.chatThreads.map((c) =>
            c.projectId === id ? { ...c, projectName: updates.name! } : c
          )
        : s.chatThreads,
    }))
  }

  public deleteProject(id: string): DeletionCheckResult {
    const check = checkProjectDeletion(this.data, id)
    // Cascade delete tasks, chat threads, and associated task/project files
    const projectTaskIds = new Set(
      this.data.tasks.filter((t) => t.projectId === id).map((t) => t.id)
    )
    this.revokeBlobUrls(
      this.data.files.filter(
        (f) =>
          (f.scope === "project" && f.scopeId === id) ||
          f.projectId === id ||
          (f.taskId && projectTaskIds.has(f.taskId))
      )
    )
    this.setAndPersist((s) => ({
      ...s,
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
      chatThreads: s.chatThreads.filter((c) => c.projectId !== id),
      files: s.files.filter(
        (f) =>
          !(
            (f.scope === "project" && f.scopeId === id) ||
            f.projectId === id ||
            (f.taskId && projectTaskIds.has(f.taskId))
          )
      ),
    }))
    return check
  }

  public addProjectFile(projectId: string, file: Omit<ProjectFile, "id" | "uploadedAt">): void {
    const newFile: ProjectFile = {
      ...file,
      id: `pf-${crypto.randomUUID().slice(0, 8)}`,
      uploadedAt: new Date().toISOString().slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, files: [newFile, ...p.files] } : p
      ),
    }))
  }

  public addProjectComment(projectId: string, content: string, authorId?: string): void {
    const author =
      this.data.users.find((u) => u.id === authorId) ?? this.data.users[0] ?? {
        id: "usr-admin",
        name: "Admin User",
        role: "Super Admin",
      }

    const comment: ActivityComment = {
      id: `com-${crypto.randomUUID().slice(0, 8)}`,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      content,
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      type: "comment",
    }

    this.setAndPersist((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === projectId ? { ...p, comments: [comment, ...p.comments] } : p
      ),
    }))
  }

  // --- Task Actions ---
  public createTask(
    task: Omit<
      Task,
      | "id"
      | "createdAt"
      | "revisions"
      | "comments"
      | "evidenceFiles"
      | "qaHistory"
      | "redFlaggedUserIds"
    > & {
      id?: string
      createdAt?: string
      revisions?: TaskRevision[]
      comments?: TaskComment[]
      evidenceFiles?: Task["evidenceFiles"]
      qaHistory?: QAReviewEvent[]
      redFlaggedUserIds?: string[]
      legacy?: { subtasks?: unknown[]; checklist?: unknown[] }
    }
  ): Task {
    const nowIso = new Date().toISOString()
    const createdEvent: TaskActivityEvent = {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      type: "system",
      actorId: "usr-admin",
      actorName: "System",
      action: "created this task",
      timestamp: nowIso,
    }
    const newTask: Task = {
      ...task,
      id: task.id || `tsk-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: task.createdAt || nowIso.slice(0, 10),
      startDate: task.startDate || nowIso.slice(0, 10),
      clientId: task.clientId ?? null,
      leadId: task.leadId ?? null,
      memberIds: task.memberIds || [],
      revisions: task.revisions || [],
      comments: task.comments || [],
      evidenceFiles: task.evidenceFiles || [],
      qaHistory: task.qaHistory || [],
      redFlaggedUserIds: task.redFlaggedUserIds || [],
      activity: task.activity && task.activity.length > 0 ? task.activity : [createdEvent],
      watchers: task.watchers || [],
    }
    this.setAndPersist((s) => ({
      ...s,
      tasks: [newTask, ...s.tasks],
    }))
    return newTask
  }

  public appendTaskActivity(
    taskId: string,
    event: Omit<TaskActivityEvent, "id" | "timestamp"> & { timestamp?: string }
  ): void {
    const entry: TaskActivityEvent = {
      ...event,
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: event.timestamp || new Date().toISOString(),
    }
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, activity: [...(t.activity ?? []), entry] } : t
      ),
    }))
  }

  public updateTask(
    id: string,
    updates: Partial<Task>,
    activityEvent?: Omit<TaskActivityEvent, "id" | "timestamp">
  ): void {
    const entry: TaskActivityEvent | null = activityEvent
      ? {
          ...activityEvent,
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
        }
      : null

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t
        return {
          ...t,
          ...updates,
          activity: entry
            ? [...(updates.activity ?? t.activity ?? []), entry]
            : updates.activity ?? t.activity,
        }
      }),
    }))
  }

  public deleteTask(id: string): void {
    this.revokeBlobUrls(
      this.data.files.filter(
        (f) => (f.scope === "task" && f.scopeId === id) || f.taskId === id
      )
    )
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.filter((t) => t.id !== id),
      files: s.files.filter(
        (f) => !((f.scope === "task" && f.scopeId === id) || f.taskId === id)
      ),
    }))
  }

  public duplicateTask(taskId: string, actorName = "Current User"): Task | null {
    const source = this.data.tasks.find((t) => t.id === taskId)
    if (!source) return null
    const nextNum = this.data.tasks.length + 161
    const code = `TSK-${String(nextNum).padStart(4, "0")}`
    const nowIso = new Date().toISOString()
    const cloned: Task = {
      ...source,
      id: `tsk-${crypto.randomUUID().slice(0, 8)}`,
      code,
      title: `${source.title} (Copy)`,
      status: "Open",
      onHoldReason: undefined,
      qaHistory: [],
      redFlaggedUserIds: [],
      comments: [],
      revisions: (source.revisions || []).map((rev) => ({
        ...rev,
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      })),
      evidenceFiles: source.evidenceFiles.map((f) => ({
        ...f,
        id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      })),
      activity: [
        {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-actor",
          actorName,
          action: `duplicated from ${source.code}`,
          timestamp: nowIso,
        },
      ],
      createdAt: nowIso.slice(0, 10),
    }
    this.setAndPersist((s) => ({
      ...s,
      tasks: [cloned, ...s.tasks],
    }))
    return cloned
  }

  public moveTaskToProject(taskId: string, projectId: string, actorName = "Current User"): void {
    const project = this.data.projects.find((p) => p.id === projectId)
    const task = this.data.tasks.find((t) => t.id === taskId)
    if (!project || !task || task.projectId === projectId) return

    const entry: TaskActivityEvent = {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      type: "system",
      actorId: "usr-actor",
      actorName,
      action: "moved task to another project",
      field: "Project",
      fromValue: task.projectName,
      toValue: project.name,
      timestamp: new Date().toISOString(),
    }

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              projectId: project.id,
              projectName: project.name,
              brandId: project.brandId,
              brandName: project.brandName,
              activity: [...(t.activity ?? []), entry],
            }
          : t
      ),
    }))
  }

  // --- Revisions Actions ---
  public addRevision(
    taskId: string,
    revisionData: {
      type?: RevisionType
      title: string
      category?: RevisionCategory
      details?: Record<string, unknown>
      assigneeIds?: string[]
      priority?: RevisionPriority
      flaggedUserIds?: string[]
      dueDate?: string
      status?: RevisionStatus
      files?: TaskFile[]
    },
    actorName = "Current User",
    actorId = "usr-actor"
  ): TaskRevision | null {
    let createdRevision: TaskRevision | null = null
    const nowIso = new Date().toISOString()

    this.setAndPersist((s) => {
      const flaggedUserIds = revisionData.flaggedUserIds || []
      const updatedUsers =
        flaggedUserIds.length > 0
          ? s.users.map((u) =>
              flaggedUserIds.includes(u.id)
                ? { ...u, redFlagCount: (u.redFlagCount || 0) + 1 }
                : u
            )
          : s.users

      return {
        ...s,
        users: updatedUsers,
        tasks: s.tasks.map((t) => {
          if (t.id !== taskId) return t

          const revType: RevisionType = revisionData.type === "redraw" ? "redraw" : "revision"
          const isRedraw = revType === "redraw"

          const existingMax = (t.revisions || [])
            .filter((r) => (isRedraw ? r.type === "redraw" : r.type !== "redraw"))
            .reduce((max, r) => Math.max(max, r.number || 0), 0)

          const nextNum = isRedraw
            ? Math.max(t.nextRedrawNumber ?? 1, existingMax + 1)
            : Math.max(t.nextRevisionNumber ?? 1, existingMax + 1)

          const prefix = isRedraw ? "RD" : "R"

          const newRevision: TaskRevision = {
            id: `rev-${crypto.randomUUID().slice(0, 8)}`,
            type: revType,
            number: nextNum,
            title: revisionData.title.trim(),
            category: revisionData.category,
            details: revisionData.details || { type: "doc", content: [{ type: "paragraph" }] },
            assigneeIds: revisionData.assigneeIds || [],
            priority: revisionData.priority || "regular",
            flaggedUserIds,
            dueDate: revisionData.dueDate,
            status: revisionData.status || "requested",
            files: revisionData.files || [],
            createdAt: nowIso,
            updatedAt: nowIso,
            createdById: actorId,
          }

          createdRevision = newRevision

          const newEntries: TaskActivityEvent[] = [
            {
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              type: "system",
              actorId,
              actorName,
              action: isRedraw ? "added redraw" : "added revision",
              detail: `${prefix}${newRevision.number}: ${newRevision.title}`,
              toValue: `${prefix}${newRevision.number}`,
              timestamp: nowIso,
            },
          ]

          for (const uid of flaggedUserIds) {
            const u = s.users.find((x) => x.id === uid)
            const uName = u?.name || uid
            newEntries.push({
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              type: "system",
              actorId,
              actorName,
              action: `flagged ${uName}`,
              detail: `${prefix}${newRevision.number}: flagged ${uName}`,
              timestamp: nowIso,
            })
          }

          return {
            ...t,
            ...(isRedraw
              ? { nextRedrawNumber: nextNum + 1 }
              : { nextRevisionNumber: nextNum + 1 }),
            revisions: [...(t.revisions || []), newRevision],
            activity: [...(t.activity ?? []), ...newEntries],
          }
        }),
      }
    })

    return createdRevision
  }

  public updateRevision(
    taskId: string,
    revisionId: string,
    updates: Partial<Omit<TaskRevision, "id" | "number" | "createdAt">>,
    actorName = "Current User",
    actorId = "usr-actor"
  ): void {
    const nowIso = new Date().toISOString()

    this.setAndPersist((s) => {
      let addedFlagUserIds: string[] = []
      let removedFlagUserIds: string[] = []

      const updatedTasks = s.tasks.map((t) => {
        if (t.id !== taskId) return t

        const target = (t.revisions || []).find((r) => r.id === revisionId)
        if (!target) return t

        const prefix = target.type === "redraw" ? "RD" : "R"

        const newEntries: TaskActivityEvent[] = []

        if (updates.status !== undefined && updates.status !== target.status) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "changed revision status",
            detail: `${prefix}${target.number}: ${target.status} → ${updates.status}`,
            fromValue: target.status,
            toValue: updates.status,
            timestamp: nowIso,
          })
        }

        if (updates.type !== undefined && updates.type !== target.type) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "changed revision type",
            detail: `${prefix}${target.number} type changed to ${updates.type === "redraw" ? "Re-Draw" : "Revision"}`,
            fromValue: target.type,
            toValue: updates.type,
            timestamp: nowIso,
          })
        }

        if (updates.priority !== undefined && updates.priority !== target.priority) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "changed revision priority",
            detail: `${prefix}${target.number} priority set to ${updates.priority}`,
            fromValue: target.priority,
            toValue: updates.priority,
            timestamp: nowIso,
          })
        }

        if (
          updates.flaggedUserIds !== undefined &&
          JSON.stringify(updates.flaggedUserIds) !== JSON.stringify(target.flaggedUserIds || [])
        ) {
          const oldFlags = target.flaggedUserIds || []
          const newFlags = updates.flaggedUserIds
          addedFlagUserIds = newFlags.filter((id) => !oldFlags.includes(id))
          removedFlagUserIds = oldFlags.filter((id) => !newFlags.includes(id))

          for (const uid of addedFlagUserIds) {
            const u = s.users.find((x) => x.id === uid)
            const uName = u?.name || uid
            newEntries.push({
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              type: "system",
              actorId,
              actorName,
              action: `flagged ${uName}`,
              detail: `${prefix}${target.number}: flagged ${uName}`,
              timestamp: nowIso,
            })
          }

          for (const uid of removedFlagUserIds) {
            const u = s.users.find((x) => x.id === uid)
            const uName = u?.name || uid
            newEntries.push({
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              type: "system",
              actorId,
              actorName,
              action: `removed flag from ${uName}`,
              detail: `${prefix}${target.number}: removed flag from ${uName}`,
              timestamp: nowIso,
            })
          }
        }

        if (
          updates.assigneeIds !== undefined &&
          JSON.stringify(updates.assigneeIds) !== JSON.stringify(target.assigneeIds)
        ) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "updated revision assignees",
            detail: `${prefix}${target.number} assignees updated`,
            timestamp: nowIso,
          })
        }

        if (
          updates.dueDate !== undefined &&
          updates.dueDate !== target.dueDate
        ) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "changed revision due date",
            detail: `${prefix}${target.number} due date set to ${updates.dueDate || "none"}`,
            timestamp: nowIso,
          })
        }

        if (
          updates.title !== undefined &&
          updates.title !== target.title
        ) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "updated revision",
            detail: `${prefix}${target.number}: ${updates.title}`,
            timestamp: nowIso,
          })
        }

        if (updates.details !== undefined) {
          newEntries.push({
            id: `act-${crypto.randomUUID().slice(0, 8)}`,
            type: "system",
            actorId,
            actorName,
            action: "details updated",
            detail: `${prefix}${target.number} details updated`,
            timestamp: nowIso,
          })
        }

        const updatedRevisions = (t.revisions || []).map((r) => {
          if (r.id !== revisionId) return r
          return {
            ...r,
            ...updates,
            updatedAt: nowIso,
          }
        })

        return {
          ...t,
          revisions: updatedRevisions,
          activity: [...(t.activity ?? []), ...newEntries],
        }
      })

      const updatedUsers =
        addedFlagUserIds.length > 0 || removedFlagUserIds.length > 0
          ? s.users.map((u) => {
              let delta = 0
              if (addedFlagUserIds.includes(u.id)) delta += 1
              if (removedFlagUserIds.includes(u.id)) delta -= 1
              if (delta === 0) return u
              return {
                ...u,
                redFlagCount: Math.max(0, (u.redFlagCount || 0) + delta),
              }
            })
          : s.users

      return {
        ...s,
        users: updatedUsers,
        tasks: updatedTasks,
      }
    })
  }

  public setRevisionStatus(
    taskId: string,
    revisionId: string,
    status: RevisionStatus,
    actorName = "Current User",
    actorId = "usr-actor"
  ): void {
    const nowIso = new Date().toISOString()

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t

        const target = (t.revisions || []).find((r) => r.id === revisionId)
        if (!target) return t

        const prefix = target.type === "redraw" ? "RD" : "R"

        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId,
          actorName,
          action: "changed revision status",
          detail: `${prefix}${target.number}: ${target.status} → ${status}`,
          fromValue: target.status,
          toValue: status,
          timestamp: nowIso,
        }

        return {
          ...t,
          revisions: (t.revisions || []).map((r) =>
            r.id === revisionId ? { ...r, status, updatedAt: nowIso } : r
          ),
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  public removeRevision(
    taskId: string,
    revisionId: string,
    actorName = "Current User"
  ): void {
    const nowIso = new Date().toISOString()

    this.setAndPersist((s) => {
      let removedFlags: string[] = []

      const updatedTasks = s.tasks.map((t) => {
        if (t.id !== taskId) return t

        const target = (t.revisions || []).find((r) => r.id === revisionId)
        if (target?.flaggedUserIds?.length) {
          removedFlags = target.flaggedUserIds
        }
        const prefix = target?.type === "redraw" ? "RD" : "R"

        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-actor",
          actorName,
          action: target?.type === "redraw" ? "deleted redraw" : "deleted revision",
          detail: target ? `${prefix}${target.number}: ${target.title}` : undefined,
          timestamp: nowIso,
        }

        return {
          ...t,
          revisions: (t.revisions || []).filter((r) => r.id !== revisionId),
          activity: [...(t.activity ?? []), entry],
        }
      })

      const updatedUsers =
        removedFlags.length > 0
          ? s.users.map((u) =>
              removedFlags.includes(u.id)
                ? { ...u, redFlagCount: Math.max(0, (u.redFlagCount || 0) - 1) }
                : u
            )
          : s.users

      return {
        ...s,
        users: updatedUsers,
        tasks: updatedTasks,
      }
    })
  }

  public addRevisionFiles(
    taskId: string,
    revisionId: string,
    files: TaskFile[],
    actorName = "Current User"
  ): void {
    const nowIso = new Date().toISOString()

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t

        const target = (t.revisions || []).find((r) => r.id === revisionId)
        if (!target) return t

        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-actor",
          actorName,
          action: "added files to revision",
          detail: `Added ${files.length} file(s) to R${target.number}`,
          timestamp: nowIso,
        }

        return {
          ...t,
          revisions: (t.revisions || []).map((r) =>
            r.id === revisionId
              ? {
                  ...r,
                  files: [...r.files, ...files],
                  updatedAt: nowIso,
                }
              : r
          ),
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  public addTaskComment(
    taskId: string,
    content: string,
    authorId?: string,
    options?: {
      authorName?: string
      parentId?: string
      richContent?: Record<string, unknown>
      mentions?: string[]
      attachments?: AttachmentFile[]
      isQaRelated?: boolean
    }
  ): void {
    const matched = this.data.users.find((u) => u.id === authorId)
    const fallback = this.data.users[0] ?? {
      id: "usr-admin",
      name: "Admin User",
    }

    const newComment: TaskComment = {
      id: `tc-${crypto.randomUUID().slice(0, 8)}`,
      parentId: options?.parentId,
      authorId: authorId || matched?.id || fallback.id,
      authorName: options?.authorName || matched?.name || fallback.name,
      content,
      richContent: options?.richContent,
      createdAt: new Date().toISOString(),
      mentions: options?.mentions,
      attachments: options?.attachments,
      isQaRelated: options?.isQaRelated,
      resolved: false,
    }

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, comments: [...t.comments, newComment] } : t
      ),
    }))
  }

  public editTaskComment(
    taskId: string,
    commentId: string,
    content: string,
    richContent?: Record<string, unknown>
  ): void {
    const editedAt = new Date().toISOString()
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: t.comments.map((c) =>
                c.id === commentId
                  ? { ...c, content, richContent, editedAt }
                  : c
              ),
            }
          : t
      ),
    }))
  }

  public deleteTaskComment(taskId: string, commentId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: t.comments.filter(
                (c) => c.id !== commentId && c.parentId !== commentId
              ),
            }
          : t
      ),
    }))
  }

  public toggleCommentResolved(taskId: string, commentId: string, actorName = "Current User"): void {
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t
        const target = t.comments.find((c) => c.id === commentId)
        const nextResolved = !target?.resolved
        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "qa",
          actorId: "usr-actor",
          actorName,
          action: nextResolved ? "resolved QA comment" : "reopened QA comment",
          detail: target?.content.slice(0, 60),
          timestamp: new Date().toISOString(),
        }
        return {
          ...t,
          comments: t.comments.map((c) =>
            c.id === commentId ? { ...c, resolved: nextResolved } : c
          ),
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  public addTaskEvidence(
    taskId: string,
    file: Omit<AttachmentFile, "id" | "uploadedAt"> & { id?: string; uploadedAt?: string },
    actorName = "Current User"
  ): AttachmentFile {
    const nowIso = new Date().toISOString()
    const created: AttachmentFile = {
      ...file,
      id: file.id || `ev-${crypto.randomUUID().slice(0, 8)}`,
      uploadedAt: file.uploadedAt || nowIso.slice(0, 10),
    }
    const entry: TaskActivityEvent = {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      type: "system",
      actorId: "usr-actor",
      actorName,
      action: "attached file",
      detail: created.name,
      timestamp: nowIso,
    }
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              evidenceFiles: [...t.evidenceFiles, created],
              activity: [...(t.activity ?? []), entry],
            }
          : t
      ),
    }))
    return created
  }

  public removeTaskEvidence(taskId: string, fileId: string, actorName = "Current User"): void {
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t
        const target = t.evidenceFiles.find((f) => f.id === fileId)
        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-actor",
          actorName,
          action: "removed attachment",
          detail: target?.name,
          timestamp: new Date().toISOString(),
        }
        return {
          ...t,
          evidenceFiles: t.evidenceFiles.filter((f) => f.id !== fileId),
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  public toggleTaskWatcher(taskId: string, watcherId: string, actorName = "Current User"): boolean {
    let isNowWatching = false
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t
        const existing = t.watchers ?? []
        const has = existing.includes(watcherId)
        isNowWatching = !has
        const nextWatchers = has
          ? existing.filter((w) => w !== watcherId)
          : [...existing, watcherId]
        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: watcherId,
          actorName,
          action: isNowWatching ? "started watching this task" : "stopped watching this task",
          timestamp: new Date().toISOString(),
        }
        return {
          ...t,
          watchers: nextWatchers,
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
    return isNowWatching
  }

  public recordQAReview(
    taskId: string,
    review: {
      outcome: "Pass" | "Fail"
      reviewerName: string
      category?: string
      reason?: string
      evidenceNames?: string[]
      redFlagUserIds?: string[]
    }
  ): void {
    const nowIso = new Date().toISOString()
    const event: QAReviewEvent = {
      id: `qa-${crypto.randomUUID().slice(0, 8)}`,
      outcome: review.outcome,
      reviewerName: review.reviewerName,
      category: review.category,
      reason: review.reason,
      evidenceNames: review.evidenceNames || [],
      redFlagUserIds: review.redFlagUserIds || [],
      timestamp: nowIso.slice(0, 16).replace("T", " "),
    }

    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t
        const nextQaStatus = review.outcome === "Pass" ? "QA Pass" : "QA Failed"
        const prevQaStatus =
          t.qaStatus ??
          (t.status === "QA Review"
            ? "Under QA Review"
            : t.qaHistory?.[0]?.outcome === "Pass"
              ? "QA Pass"
              : t.qaHistory?.[0]?.outcome === "Fail"
                ? "QA Failed"
                : t.status === "Complete"
                  ? "QA Pass"
                  : "Not Reviewed")
        const newEvidence: AttachmentFile[] =
          review.outcome === "Fail" && review.evidenceNames?.length
            ? review.evidenceNames
                .filter((name) => !t.evidenceFiles.some((f) => f.name === name))
                .map((name) => ({
                  id: `ev-qa-${crypto.randomUUID().slice(0, 8)}`,
                  name,
                  size: "640 KB",
                  type: "image/png",
                  uploadedBy: review.reviewerName,
                  uploadedAt: nowIso.slice(0, 10),
                }))
            : []

        const redFlagNames = (review.redFlagUserIds ?? [])
          .map((uid) => s.users.find((u) => u.id === uid)?.name)
          .filter(Boolean)

        const activityEntry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "qa",
          actorId: "usr-qa",
          actorName: review.reviewerName,
          action:
            review.outcome === "Pass"
              ? "passed QA review"
              : "failed QA review",
          field: "QA Status",
          fromValue: prevQaStatus,
          toValue: nextQaStatus,
          detail: [
            review.reason,
            redFlagNames.length > 0 ? `Red-flagged: ${redFlagNames.join(", ")}` : "",
          ]
            .filter(Boolean)
            .join(" • "),
          timestamp: nowIso,
        }

        return {
          ...t,
          qaStatus: nextQaStatus,
          qaHistory: [event, ...t.qaHistory],
          evidenceFiles: [...t.evidenceFiles, ...newEvidence],
          redFlaggedUserIds:
            review.outcome === "Fail" && review.redFlagUserIds?.length
              ? Array.from(new Set([...t.redFlaggedUserIds, ...review.redFlagUserIds]))
              : t.redFlaggedUserIds,
          activity: [...(t.activity ?? []), activityEntry],
        }
      }),
    }))
  }

  public setTaskOnHold(taskId: string, reason: string, actorName = "Current User"): void {
    const nowIso = new Date().toISOString()
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== taskId) return t
        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-actor",
          actorName,
          action: "placed task On Hold",
          field: "Status",
          fromValue: t.status,
          toValue: "On Hold",
          detail: reason,
          timestamp: nowIso,
        }
        return {
          ...t,
          status: "On Hold",
          onHoldReason: reason,
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  // --- Chat Actions ---
  public createChatThread(
    thread: Omit<ChatThread, "id" | "messages" | "unreadCount"> & {
      id?: string
      messages?: ChatMessage[]
    }
  ): ChatThread {
    const newThread: ChatThread = {
      ...thread,
      id: thread.id || `th-${crypto.randomUUID().slice(0, 8)}`,
      unreadCount: 0,
      messages: thread.messages || [],
    }
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: [newThread, ...s.chatThreads],
    }))
    return newThread
  }

  public sendMessage(
    threadId: string,
    content: string,
    senderId?: string,
    attachment?: string,
    options?: {
      richContent?: Record<string, unknown>
      replyToId?: string
      replyToAuthor?: string
      replyToPreview?: string
      attachments?: { id: string; name: string; size?: string }[]
    }
  ): ChatMessage | null {
    const thread = this.data.chatThreads.find((t) => t.id === threadId)
    if (!thread) return null

    const sender =
      this.data.users.find((u) => u.id === senderId) ?? this.data.users[0] ?? {
        id: "usr-admin",
        name: "Admin User",
        avatarInitials: "AU",
      }

    const newMsg: ChatMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      senderId: sender.id,
      senderName: sender.name,
      senderInitials: sender.avatarInitials,
      content,
      richContent: options?.richContent,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      readByIds: [sender.id],
      attachment,
      attachments: options?.attachments,
      replyToId: options?.replyToId,
      replyToAuthor: options?.replyToAuthor,
      replyToPreview: options?.replyToPreview,
    }

    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: [...t.messages, newMsg],
              lastMessageAt: "Just now",
              lastMessagePreview: content,
            }
          : t
      ),
    }))

    return newMsg
  }

  public editMessage(
    threadId: string,
    messageId: string,
    content: string,
    richContent?: Record<string, unknown>
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId
                  ? { ...m, content, richContent, edited: true }
                  : m
              ),
            }
          : t
      ),
    }))
  }

  public deleteMessage(threadId: string, messageId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) => {
        if (t.id !== threadId) return t
        const nextMessages = t.messages.filter((m) => m.id !== messageId)
        const last = nextMessages[nextMessages.length - 1]
        return {
          ...t,
          messages: nextMessages,
          lastMessagePreview: last ? last.content : "No messages yet",
        }
      }),
    }))
  }

  public toggleMessageReaction(
    threadId: string,
    messageId: string,
    emoji: string,
    userId: string
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) => {
        if (t.id !== threadId) return t
        return {
          ...t,
          messages: t.messages.map((m) => {
            if (m.id !== messageId) return m
            const prev = m.reactions ?? {}
            const currentUsers = prev[emoji] ?? []
            const hasReacted = currentUsers.includes(userId)
            const nextUsers = hasReacted
              ? currentUsers.filter((id) => id !== userId)
              : [...currentUsers, userId]
            const nextReactions = { ...prev }
            if (nextUsers.length === 0) {
              delete nextReactions[emoji]
            } else {
              nextReactions[emoji] = nextUsers
            }
            return { ...m, reactions: nextReactions }
          }),
        }
      }),
    }))
  }

  public togglePinMessage(threadId: string, messageId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId ? { ...m, pinned: !m.pinned } : m
              ),
            }
          : t
      ),
    }))
  }

  public deleteChatThread(threadId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.filter((t) => t.id !== threadId),
    }))
  }

  public markThreadRead(threadId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId ? { ...t, unreadCount: 0 } : t
      ),
    }))
  }

  public togglePinThread(threadId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId ? { ...t, pinned: !t.pinned } : t
      ),
    }))
  }

  public toggleMuteThread(threadId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      chatThreads: s.chatThreads.map((t) =>
        t.id === threadId ? { ...t, muted: !t.muted } : t
      ),
    }))
  }

  // --- Notification Actions ---
  public addNotification(
    notif: Omit<AppNotification, "id" | "timestamp" | "read"> & { id?: string; timestamp?: string }
  ): AppNotification {
    const newNotif: AppNotification = {
      ...notif,
      id: notif.id || `notif-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: notif.timestamp || "Just now",
      read: false,
    }
    this.setAndPersist((s) => ({
      ...s,
      notifications: [newNotif, ...s.notifications],
    }))
    return newNotif
  }

  public markNotificationRead(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }))
  }

  public markAllNotificationsRead(): void {
    this.setAndPersist((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }))
  }

  public deleteNotification(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => n.id !== id),
    }))
  }

  // --- Attendance Actions ---
  public createAttendanceRecord(
    record: Omit<AttendanceRecord, "id" | "logs"> & { id?: string; logs?: AttendanceRecord["logs"] }
  ): AttendanceRecord {
    const newRecord: AttendanceRecord = {
      ...record,
      id: record.id || `att-${crypto.randomUUID().slice(0, 8)}`,
      logs: record.logs || [],
    }
    this.setAndPersist((s) => ({
      ...s,
      attendanceRecords: [newRecord, ...s.attendanceRecords],
    }))
    return newRecord
  }

  public updateAttendanceRecord(id: string, updates: Partial<AttendanceRecord>): void {
    this.setAndPersist((s) => ({
      ...s,
      attendanceRecords: s.attendanceRecords.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      ),
    }))
  }

  public deleteAttendanceRecord(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      attendanceRecords: s.attendanceRecords.filter((a) => a.id !== id),
    }))
  }

  // --- Leave Actions ---
  public createLeaveRequest(
    request: Omit<LeaveRequest, "id" | "appliedAt" | "status"> & {
      id?: string
      appliedAt?: string
      status?: LeaveRequest["status"]
    }
  ): LeaveRequest {
    const newRequest: LeaveRequest = {
      ...request,
      id: request.id || `lr-${crypto.randomUUID().slice(0, 8)}`,
      appliedAt: request.appliedAt || new Date().toISOString().slice(0, 10),
      status: request.status || "pending",
    }
    this.setAndPersist((s) => ({
      ...s,
      leaveRequests: [newRequest, ...s.leaveRequests],
    }))
    return newRequest
  }

  public updateLeaveRequest(id: string, updates: Partial<LeaveRequest>): void {
    this.setAndPersist((s) => ({
      ...s,
      leaveRequests: s.leaveRequests.map((lr) =>
        lr.id === id ? { ...lr, ...updates } : lr
      ),
    }))
  }

  public deleteLeaveRequest(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      leaveRequests: s.leaveRequests.filter((lr) => lr.id !== id),
    }))
  }

  public reviewLeaveRequest(
    id: string,
    status: "approved" | "rejected",
    remarks?: string,
    reviewerName?: string
  ): void {
    this.setAndPersist((s) => {
      const request = s.leaveRequests.find((r) => r.id === id)
      if (!request) return s

      // If approved, update user's leave balance accordingly
      const nextBalances =
        status === "approved"
          ? s.leaveBalances.map((b) => {
              if (b.userId !== request.userId) return b
              const lt = s.leaveTypes.find((t) => t.id === request.leaveTypeId)
              if (lt?.code === "AL") {
                return { ...b, annualUsed: b.annualUsed + request.days }
              }
              if (lt?.code === "SL") {
                return { ...b, sickUsed: b.sickUsed + request.days }
              }
              if (lt?.code === "CL") {
                return { ...b, casualUsed: b.casualUsed + request.days }
              }
              return b
            })
          : s.leaveBalances

      return {
        ...s,
        leaveRequests: s.leaveRequests.map((lr) =>
          lr.id === id
            ? {
                ...lr,
                status,
                reviewedBy: reviewerName || "Nadia Kapoor",
                reviewRemarks: remarks,
              }
            : lr
        ),
        leaveBalances: nextBalances,
      }
    })
  }

  public createLeaveType(lt: Omit<LeaveType, "id"> & { id?: string }): LeaveType {
    const newLt: LeaveType = {
      ...lt,
      id: lt.id || `lt-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      leaveTypes: [...s.leaveTypes, newLt],
    }))
    return newLt
  }

  public updateLeaveType(id: string, updates: Partial<LeaveType>): void {
    this.setAndPersist((s) => ({
      ...s,
      leaveTypes: s.leaveTypes.map((lt) => (lt.id === id ? { ...lt, ...updates } : lt)),
    }))
  }

  public deleteLeaveType(id: string): DeletionCheckResult {
    const check = checkLeaveTypeDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      leaveTypes: s.leaveTypes.filter((lt) => lt.id !== id),
    }))
    return { allowed: true }
  }

  public createLeaveBalance(lb: Omit<LeaveBalance, "id"> & { id?: string }): LeaveBalance {
    const newLb: LeaveBalance = {
      ...lb,
      id: lb.id || `lb-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      leaveBalances: [...s.leaveBalances, newLb],
    }))
    return newLb
  }

  public updateLeaveBalance(id: string, updates: Partial<LeaveBalance>): void {
    this.setAndPersist((s) => ({
      ...s,
      leaveBalances: s.leaveBalances.map((lb) => (lb.id === id ? { ...lb, ...updates } : lb)),
    }))
  }

  public deleteLeaveBalance(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      leaveBalances: s.leaveBalances.filter((lb) => lb.id !== id),
    }))
  }

  // --- Leave Policies & Special Work Days ---
  public createLeavePolicy(
    lp: Omit<LeavePolicy, "id"> & { id?: string }
  ): LeavePolicy {
    const newPolicy: LeavePolicy = {
      ...lp,
      id: lp.id || `lp-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      leavePolicies: [newPolicy, ...s.leavePolicies],
    }))
    return newPolicy
  }

  public updateLeavePolicy(id: string, updates: Partial<LeavePolicy>): void {
    this.setAndPersist((s) => ({
      ...s,
      leavePolicies: s.leavePolicies.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }))
  }

  public deleteLeavePolicy(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      leavePolicies: s.leavePolicies.filter((p) => p.id !== id),
    }))
  }

  public createSpecialWorkDay(
    swd: Omit<SpecialWorkDay, "id"> & { id?: string }
  ): SpecialWorkDay {
    const newDay: SpecialWorkDay = {
      ...swd,
      id: swd.id || `swd-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      specialWorkDays: [newDay, ...s.specialWorkDays],
    }))
    return newDay
  }

  public updateSpecialWorkDay(
    id: string,
    updates: Partial<SpecialWorkDay>
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      specialWorkDays: s.specialWorkDays.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    }))
  }

  public deleteSpecialWorkDay(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      specialWorkDays: s.specialWorkDays.filter((d) => d.id !== id),
    }))
  }

  // --- Shifts & Holidays ---
  public createShiftSchedule(s: Omit<ShiftSchedule, "id"> & { id?: string }): ShiftSchedule {
    const newShift: ShiftSchedule = {
      ...s,
      id: s.id || `sh-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((st) => ({
      ...st,
      shiftSchedules: [...st.shiftSchedules, newShift],
    }))
    return newShift
  }

  public updateShiftSchedule(id: string, updates: Partial<ShiftSchedule>): void {
    this.setAndPersist((s) => ({
      ...s,
      shiftSchedules: s.shiftSchedules.map((sh) =>
        sh.id === id ? { ...sh, ...updates } : sh
      ),
    }))
  }

  public deleteShiftSchedule(id: string): DeletionCheckResult {
    const check = checkShiftDeletion(this.data, id)
    if (!check.allowed) return check
    this.setAndPersist((s) => ({
      ...s,
      shiftSchedules: s.shiftSchedules.filter((sh) => sh.id !== id),
    }))
    return { allowed: true }
  }

  public createHoliday(h: Omit<Holiday, "id"> & { id?: string }): Holiday {
    const newHol: Holiday = {
      ...h,
      id: h.id || `hol-${crypto.randomUUID().slice(0, 8)}`,
    }
    this.setAndPersist((s) => ({
      ...s,
      holidays: [...s.holidays, newHol],
    }))
    return newHol
  }

  public updateHoliday(id: string, updates: Partial<Holiday>): void {
    this.setAndPersist((s) => ({
      ...s,
      holidays: s.holidays.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }))
  }

  public deleteHoliday(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      holidays: s.holidays.filter((h) => h.id !== id),
    }))
  }

  // --- Export Logs Actions ---
  public createExportLog(
    log: Omit<ExportLog, "id" | "requestedAt"> & { id?: string; requestedAt?: string }
  ): ExportLog {
    const newLog: ExportLog = {
      ...log,
      id: log.id || `exp-${crypto.randomUUID().slice(0, 8)}`,
      requestedAt: log.requestedAt || new Date().toISOString().slice(0, 16).replace("T", " "),
    }
    this.setAndPersist((s) => ({
      ...s,
      exportLogs: [newLog, ...s.exportLogs],
    }))
    return newLog
  }

  public deleteExportLog(id: string): void {
    this.setAndPersist((s) => ({
      ...s,
      exportLogs: s.exportLogs.filter((l) => l.id !== id),
    }))
  }

  // --- File Management Actions ---
  private revokeBlobUrls(items: FileItem[]): void {
    if (typeof window === "undefined") return
    for (const item of items) {
      if (item.url.startsWith("blob:")) {
        URL.revokeObjectURL(item.url)
      }
      if (item.thumbnailUrl && item.thumbnailUrl.startsWith("blob:")) {
        URL.revokeObjectURL(item.thumbnailUrl)
      }
    }
  }

  public addFiles(items: FileItem[]): void {
    if (items.length === 0) return
    this.setAndPersist((s) => ({
      ...s,
      files: [...items, ...s.files],
    }))
  }

  public renameFile(id: string, name: string): void {
    const trimmed = name.trim()
    if (!trimmed) return
    this.setAndPersist((s) => ({
      ...s,
      files: s.files.map((f) => (f.id === id ? { ...f, name: trimmed } : f)),
    }))
  }

  public moveFile(
    id: string,
    scope: FileScope,
    scopeId: string,
    meta?: { taskId?: string; projectId?: string; clientId?: string }
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      files: s.files.map((f) =>
        f.id === id
          ? {
              ...f,
              scope,
              scopeId,
              taskId: scope === "task" ? (meta?.taskId ?? scopeId) : undefined,
              projectId:
                scope === "project"
                  ? (meta?.projectId ?? scopeId)
                  : meta?.projectId,
              clientId:
                scope === "client"
                  ? (meta?.clientId ?? scopeId)
                  : meta?.clientId,
            }
          : f
      ),
    }))
  }

  public deleteFiles(ids: string[]): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    this.revokeBlobUrls(this.data.files.filter((f) => idSet.has(f.id)))
    this.setAndPersist((s) => ({
      ...s,
      files: s.files.filter((f) => !idSet.has(f.id)),
    }))
  }

  public setVisibility(ids: string[], clientVisible: boolean): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    this.setAndPersist((s) => ({
      ...s,
      files: s.files.map((f) =>
        idSet.has(f.id) ? { ...f, clientVisible } : f
      ),
    }))
  }

  public setFilesViewMode(mode: FileViewMode): void {
    this.setAndPersist((s) => ({
      ...s,
      filesViewMode: mode,
    }))
  }

  public setActiveFileUserId(userId: string): void {
    this.setAndPersist((s) => ({
      ...s,
      activeFileUserId: userId,
    }))
  }

  public setUserFilePermission(
    userId: string,
    key: FilePermissionKey,
    allowed: boolean
  ): void {
    this.setAndPersist((s) => {
      const current = s.userFilePermissions[userId] ?? {
        ...DEFAULT_FILE_PERMISSIONS,
      }
      return {
        ...s,
        userFilePermissions: {
          ...s.userFilePermissions,
          [userId]: {
            ...current,
            [key]: allowed,
          },
        },
      }
    })
  }

  public setAllUserFilePermissions(
    userId: string,
    permissions: UserFilePermissions
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      userFilePermissions: {
        ...s.userFilePermissions,
        [userId]: { ...permissions },
      },
    }))
  }

  // --- Bulk Task & Task Permission Actions ---
  public deleteTasks(ids: string[]): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    this.revokeBlobUrls(
      this.data.files.filter(
        (f) =>
          (f.scope === "task" && idSet.has(f.scopeId)) ||
          (f.taskId && idSet.has(f.taskId))
      )
    )
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.filter((t) => !idSet.has(t.id)),
      files: s.files.filter(
        (f) =>
          !(
            (f.scope === "task" && idSet.has(f.scopeId)) ||
            (f.taskId && idSet.has(f.taskId))
          )
      ),
    }))
  }

  public bulkUpdateTaskStatus(
    ids: string[],
    status: TaskStatus,
    actorName = "Current User"
  ): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, "0")
    const nowIso = now.toISOString()
    const localDateTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    const completedDate = status === "Complete" ? localDateTime : undefined
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (!idSet.has(t.id)) return t
        const entry: TaskActivityEvent = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          type: "system",
          actorId: "usr-admin",
          actorName,
          action: "changed status",
          detail: `${t.status} → ${status}`,
          timestamp: nowIso,
        }
        return {
          ...t,
          status,
          completedAt: status === "Complete" ? completedDate : undefined,
          activity: [...(t.activity ?? []), entry],
        }
      }),
    }))
  }

  public bulkUpdateTaskPriority(ids: string[], priority: TaskPriority): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        idSet.has(t.id) ? { ...t, priority } : t
      ),
    }))
  }

  public bulkAssignTasks(ids: string[], assigneeIds: string[]): void {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    this.setAndPersist((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        idSet.has(t.id) ? { ...t, assigneeIds: [...assigneeIds] } : t
      ),
    }))
  }

  public setTasksViewMode(mode: TasksViewMode): void {
    this.setAndPersist((s) => ({
      ...s,
      tasksViewMode: mode,
    }))
  }

  public setUserTaskPermission(
    userId: string,
    key: TaskPermissionKey,
    allowed: boolean
  ): void {
    this.setAndPersist((s) => {
      const current = s.userTaskPermissions[userId] ?? {
        ...DEFAULT_TASK_PERMISSIONS,
      }
      return {
        ...s,
        userTaskPermissions: {
          ...s.userTaskPermissions,
          [userId]: {
            ...current,
            [key]: allowed,
          },
        },
      }
    })
  }

  public setAllUserTaskPermissions(
    userId: string,
    permissions: UserTaskPermissions
  ): void {
    this.setAndPersist((s) => ({
      ...s,
      userTaskPermissions: {
        ...s.userTaskPermissions,
        [userId]: { ...permissions },
      },
    }))
  }

  // --- Global Store Management ---
  public loadDemoData(): void {
    const demo = getDemoDataset()
    this.setAndPersist(() => demo)
    toast.success("Loaded full demo dataset successfully.")
  }

  public clearAllData(): void {
    const fresh = createInitialEmptyData()
    this.setAndPersist(() => fresh)
    clearStoredData()
    toast.success("Cleared all agency data; reset to empty reference state.")
  }

  public exportBackup(): string {
    const backup = {
      format: "agencyops-backup",
      version: STORE_VERSION,
      exportedAt: new Date().toISOString(),
      data: this.data,
    }
    return JSON.stringify(backup, null, 2)
  }

  public importBackup(jsonString: string): { success: boolean; error?: string } {
    try {
      const parsed = JSON.parse(jsonString)
      const data = (parsed.data || parsed) as Partial<StoreData>

      if (!data || typeof data !== "object") {
        return { success: false, error: "Invalid backup format: root data object missing." }
      }

      if (data.version && data.version > STORE_VERSION) {
        return {
          success: false,
          error: `Incompatible backup version: expected <= ${STORE_VERSION}, got ${data.version}.`,
        }
      }

      // Merge safely into complete store structure
      const base = createInitialEmptyData()
      const rawTasks = Array.isArray(data.tasks) ? data.tasks : base.tasks
      const migratedTasks = rawTasks.map(migrateTask)

      const restored: StoreData = {
        version: STORE_VERSION,
        brands: Array.isArray(data.brands) ? data.brands : base.brands,
        cities: Array.isArray(data.cities) ? data.cities : base.cities,
        departments: Array.isArray(data.departments) ? data.departments : base.departments,
        teams: Array.isArray(data.teams) ? data.teams : base.teams,
        users: Array.isArray(data.users) && data.users.length > 0 ? data.users : base.users,
        leads: Array.isArray(data.leads) ? data.leads : base.leads,
        signups: Array.isArray(data.signups) ? data.signups : base.signups,
        briefs: Array.isArray(data.briefs) ? data.briefs : base.briefs,
        invoices: Array.isArray(data.invoices) ? data.invoices : base.invoices,
        transactions: Array.isArray(data.transactions) ? data.transactions : base.transactions,
        marketingSpendings: Array.isArray(data.marketingSpendings)
          ? data.marketingSpendings
          : base.marketingSpendings,
        projects: Array.isArray(data.projects) ? data.projects : base.projects,
        tasks: migratedTasks,
        tasksViewMode:
          data.tasksViewMode === "list" || data.tasksViewMode === "table"
            ? data.tasksViewMode
            : "board",
        userTaskPermissions:
          data.userTaskPermissions &&
          typeof data.userTaskPermissions === "object"
            ? data.userTaskPermissions
            : base.userTaskPermissions,
        files: Array.isArray(data.files) ? data.files : base.files,
        filesViewMode: data.filesViewMode === "list" ? "list" : "grid",
        activeFileUserId:
          typeof data.activeFileUserId === "string" && data.activeFileUserId
            ? data.activeFileUserId
            : base.activeFileUserId,
        userFilePermissions:
          data.userFilePermissions && typeof data.userFilePermissions === "object"
            ? data.userFilePermissions
            : base.userFilePermissions,
        chatThreads: Array.isArray(data.chatThreads) ? data.chatThreads : base.chatThreads,
        notifications: Array.isArray(data.notifications) ? data.notifications : base.notifications,
        attendanceRecords: Array.isArray(data.attendanceRecords)
          ? data.attendanceRecords
          : base.attendanceRecords,
        leaveRequests: Array.isArray(data.leaveRequests) ? data.leaveRequests : base.leaveRequests,
        leaveTypes: Array.isArray(data.leaveTypes) ? data.leaveTypes : base.leaveTypes,
        leaveBalances: Array.isArray(data.leaveBalances) ? data.leaveBalances : base.leaveBalances,
        leavePolicies: Array.isArray(data.leavePolicies) ? data.leavePolicies : base.leavePolicies,
        shiftSchedules: Array.isArray(data.shiftSchedules) ? data.shiftSchedules : base.shiftSchedules,
        specialWorkDays: Array.isArray(data.specialWorkDays) ? data.specialWorkDays : base.specialWorkDays,
        holidays: Array.isArray(data.holidays) ? data.holidays : base.holidays,
        exportLogs: Array.isArray(data.exportLogs) ? data.exportLogs : base.exportLogs,
      }

      const ok = this.setAndPersist(() => restored)
      if (ok) {
        toast.success("Imported backup and refreshed store successfully.")
      }
      return { success: ok }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to parse JSON backup"
      return { success: false, error: msg }
    }
  }

  public getStorageUsage(): StorageEstimate {
    return getStorageEstimate()
  }
}

export const storeManager = new StoreManager()
