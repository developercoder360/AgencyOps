"use client"

import * as React from "react"
import { storeManager } from "./store"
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
import type {
  ActivityComment,
  AppNotification,
  AttachmentFile,
  AttendanceRecord,
  Brand,
  BriefRecord,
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
  RevisionPriority,
  RevisionCategory,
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
import type { StorageEstimate } from "./storage"
import type { Team } from "./types"

export interface StoreContextValue {
  isLoaded: boolean

  // Entities
  brands: Brand[]
  cities: City[]
  departments: Department[]
  teams: Team[]
  users: StaffUser[]
  leads: Lead[]
  signups: SignUp[]
  signUps: SignUp[]
  briefs: BriefRecord[]
  invoices: Invoice[]
  transactions: Transaction[]
  marketingSpendings: MarketingSpend[]
  marketingSpends: MarketingSpend[]
  projects: Project[]
  tasks: Task[]
  tasksViewMode: TasksViewMode
  userTaskPermissions: Record<string, UserTaskPermissions>
  files: FileItem[]
  filesViewMode: FileViewMode
  activeFileUserId: string
  userFilePermissions: Record<string, UserFilePermissions>
  chatThreads: ChatThread[]
  notifications: AppNotification[]
  attendanceRecords: AttendanceRecord[]
  leaveRequests: LeaveRequest[]
  leaveTypes: LeaveType[]
  leaveBalances: LeaveBalance[]
  leavePolicies: LeavePolicy[]
  shiftSchedules: ShiftSchedule[]
  specialWorkDays: SpecialWorkDay[]
  holidays: Holiday[]
  exportLogs: ExportLog[]

  // Lookups
  getBrandById: (id: string) => Brand | undefined
  getCityById: (id: string) => City | undefined
  getDepartmentById: (id: string) => Department | undefined
  getTeamById: (id: string) => Team | undefined
  getUserById: (id: string) => StaffUser | undefined
  getLeadById: (id: string) => Lead | undefined
  getProjectById: (id: string) => Project | undefined
  getInvoiceById: (id: string) => Invoice | undefined
  getTaskById: (id: string) => Task | undefined
  getChatThreadById: (id: string) => ChatThread | undefined

  // Deletion checks
  checkBrandDeletion: (id: string) => DeletionCheckResult
  checkDepartmentDeletion: (id: string) => DeletionCheckResult
  checkTeamDeletion: (id: string) => DeletionCheckResult
  checkCityDeletion: (id: string) => DeletionCheckResult
  checkUserDeletion: (id: string) => DeletionCheckResult
  checkLeadDeletion: (id: string) => DeletionCheckResult
  checkSignUpDeletion: (id: string) => DeletionCheckResult
  checkProjectDeletion: (id: string) => DeletionCheckResult
  checkInvoiceDeletion: (id: string) => DeletionCheckResult
  checkLeaveTypeDeletion: (id: string) => DeletionCheckResult
  checkShiftDeletion: (id: string) => DeletionCheckResult

  // CRUD actions
  createBrand: (brand: Omit<Brand, "id" | "createdAt"> & { id?: string; createdAt?: string }) => Brand
  updateBrand: (id: string, updates: Partial<Brand>) => void
  deleteBrand: (id: string) => DeletionCheckResult

  createCity: (
    city: Omit<City, "id" | "activeClients" | "leadCount" | "status"> & {
      id?: string
      activeClients?: number
      leadCount?: number
      status?: City["status"]
    }
  ) => City
  updateCity: (id: string, updates: Partial<City>) => void
  deleteCity: (id: string) => DeletionCheckResult

  createDepartment: (
    department: Omit<Department, "id" | "createdAt"> & { id?: string; createdAt?: string }
  ) => Department
  updateDepartment: (id: string, updates: Partial<Department>) => void
  deleteDepartment: (id: string) => DeletionCheckResult

  createTeam: (team: Omit<Team, "id" | "createdAt"> & { id?: string; createdAt?: string }) => Team
  updateTeam: (id: string, updates: Partial<Team>) => void
  deleteTeam: (id: string) => DeletionCheckResult
  addTeamMember: (teamId: string, userId: string) => void
  removeTeamMember: (teamId: string, userId: string) => void

  createUser: (
    user: Omit<StaffUser, "id" | "joinedAt" | "brandIds" | "timezone" | "birthday" | "monthlyTargetUsd" | "redFlagCount"> & {
      id?: string
      joinedAt?: string
      brandIds?: string[]
      timezone?: string
      birthday?: string
      monthlyTargetUsd?: number
      redFlagCount?: number
    }
  ) => StaffUser
  updateUser: (id: string, updates: Partial<StaffUser>) => void
  deleteUser: (id: string) => DeletionCheckResult

  createLead: (
    lead: Omit<Lead, "id" | "code" | "createdAt" | "assignmentHistory"> & {
      id?: string
      code?: string
      createdAt?: string
      assignmentHistory?: Lead["assignmentHistory"]
    }
  ) => Lead
  updateLead: (id: string, updates: Partial<Lead>) => void
  deleteLead: (id: string) => DeletionCheckResult

  createSignUp: (signup: Omit<SignUp, "id" | "createdAt"> & { id?: string; createdAt?: string }) => SignUp
  createBrief: (
    brief: Omit<BriefRecord, "id" | "code" | "createdAt"> & {
      id?: string
      code?: string
      createdAt?: string
    }
  ) => BriefRecord
  deleteBrief: (id: string) => void
  updateSignUp: (id: string, updates: Partial<SignUp>) => void
  deleteSignUp: (id: string) => DeletionCheckResult
  convertSignUpToLead: (
    signupId: string,
    leadData?: Partial<{
      estimatedValue: number
      currency: "USD" | "GBP" | "CAD"
      assignedStaffId: string
      city: string
    }>
  ) => Lead | null

  createInvoice: (
    inv: Omit<Invoice, "id" | "invoiceNumber" | "issuedAt"> & {
      id?: string
      invoiceNumber?: string
      issuedAt?: string
    }
  ) => Invoice
  updateInvoice: (id: string, updates: Partial<Invoice>) => void
  deleteInvoice: (id: string) => DeletionCheckResult

  createTransaction: (
    tx: Omit<Transaction, "id" | "createdAt" | "events"> & {
      id?: string
      createdAt?: string
      events?: Transaction["events"]
    }
  ) => Transaction
  updateTransaction: (id: string, updates: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void

  createMarketingSpend: (
    ms: Omit<MarketingSpend, "id" | "date"> & { id?: string; date?: string }
  ) => MarketingSpend
  updateMarketingSpend: (id: string, updates: Partial<MarketingSpend>) => void
  deleteMarketingSpend: (id: string) => void

  createProject: (
    project: Omit<Project, "id" | "files" | "comments"> & {
      id?: string
      files?: ProjectFile[]
      comments?: ActivityComment[]
    }
  ) => Project
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => DeletionCheckResult
  addProjectFile: (projectId: string, file: Omit<ProjectFile, "id" | "uploadedAt">) => void
  addProjectComment: (projectId: string, content: string, authorId?: string) => void

  createTask: (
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
  ) => Task
  appendTaskActivity: (
    taskId: string,
    event: Omit<TaskActivityEvent, "id" | "timestamp"> & { timestamp?: string }
  ) => void
  updateTask: (
    id: string,
    updates: Partial<Task>,
    activityEvent?: Omit<TaskActivityEvent, "id" | "timestamp">
  ) => void
  deleteTask: (id: string) => void
  duplicateTask: (taskId: string, actorName?: string) => Task | null
  moveTaskToProject: (taskId: string, projectId: string, actorName?: string) => void
  addRevision: (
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
    actorName?: string,
    actorId?: string
  ) => TaskRevision | null
  updateRevision: (
    taskId: string,
    revisionId: string,
    updates: Partial<Omit<TaskRevision, "id" | "number" | "createdAt">>,
    actorName?: string,
    actorId?: string
  ) => void
  setRevisionStatus: (
    taskId: string,
    revisionId: string,
    status: RevisionStatus,
    actorName?: string,
    actorId?: string
  ) => void
  removeRevision: (
    taskId: string,
    revisionId: string,
    actorName?: string
  ) => void
  addRevisionFiles: (
    taskId: string,
    revisionId: string,
    files: TaskFile[],
    actorName?: string
  ) => void
  addTaskComment: (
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
  ) => void
  editTaskComment: (
    taskId: string,
    commentId: string,
    content: string,
    richContent?: Record<string, unknown>
  ) => void
  deleteTaskComment: (taskId: string, commentId: string) => void
  toggleCommentResolved: (taskId: string, commentId: string, actorName?: string) => void
  addTaskEvidence: (
    taskId: string,
    file: Omit<AttachmentFile, "id" | "uploadedAt"> & { id?: string; uploadedAt?: string },
    actorName?: string
  ) => AttachmentFile
  removeTaskEvidence: (taskId: string, fileId: string, actorName?: string) => void
  toggleTaskWatcher: (taskId: string, watcherId: string, actorName?: string) => boolean
  recordQAReview: (
    taskId: string,
    review: {
      outcome: "Pass" | "Fail"
      reviewerName: string
      category?: string
      reason?: string
      evidenceNames?: string[]
      redFlagUserIds?: string[]
    }
  ) => void
  setTaskOnHold: (taskId: string, reason: string, actorName?: string) => void

  createChatThread: (
    thread: Omit<ChatThread, "id" | "messages" | "unreadCount"> & {
      id?: string
      messages?: ChatMessage[]
    }
  ) => ChatThread
  sendMessage: (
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
  ) => ChatMessage | null
  editMessage: (
    threadId: string,
    messageId: string,
    content: string,
    richContent?: Record<string, unknown>
  ) => void
  deleteMessage: (threadId: string, messageId: string) => void
  toggleMessageReaction: (
    threadId: string,
    messageId: string,
    emoji: string,
    userId: string
  ) => void
  togglePinMessage: (threadId: string, messageId: string) => void
  deleteChatThread: (threadId: string) => void
  markThreadRead: (threadId: string) => void
  togglePinThread: (threadId: string) => void
  toggleMuteThread: (threadId: string) => void

  addNotification: (
    notif: Omit<AppNotification, "id" | "timestamp" | "read"> & { id?: string; timestamp?: string }
  ) => AppNotification
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  deleteNotification: (id: string) => void

  createAttendanceRecord: (
    record: Omit<AttendanceRecord, "id" | "logs"> & { id?: string; logs?: AttendanceRecord["logs"] }
  ) => AttendanceRecord
  updateAttendanceRecord: (id: string, updates: Partial<AttendanceRecord>) => void
  deleteAttendanceRecord: (id: string) => void

  createLeaveRequest: (
    request: Omit<LeaveRequest, "id" | "appliedAt" | "status"> & {
      id?: string
      appliedAt?: string
      status?: LeaveRequest["status"]
    }
  ) => LeaveRequest
  updateLeaveRequest: (id: string, updates: Partial<LeaveRequest>) => void
  deleteLeaveRequest: (id: string) => void
  reviewLeaveRequest: (
    id: string,
    status: "approved" | "rejected",
    remarks?: string,
    reviewerName?: string
  ) => void

  createLeaveType: (lt: Omit<LeaveType, "id"> & { id?: string }) => LeaveType
  updateLeaveType: (id: string, updates: Partial<LeaveType>) => void
  deleteLeaveType: (id: string) => DeletionCheckResult

  createLeaveBalance: (lb: Omit<LeaveBalance, "id"> & { id?: string }) => LeaveBalance
  updateLeaveBalance: (id: string, updates: Partial<LeaveBalance>) => void
  deleteLeaveBalance: (id: string) => void

  createLeavePolicy: (lp: Omit<LeavePolicy, "id"> & { id?: string }) => LeavePolicy
  updateLeavePolicy: (id: string, updates: Partial<LeavePolicy>) => void
  deleteLeavePolicy: (id: string) => void

  createSpecialWorkDay: (swd: Omit<SpecialWorkDay, "id"> & { id?: string }) => SpecialWorkDay
  updateSpecialWorkDay: (id: string, updates: Partial<SpecialWorkDay>) => void
  deleteSpecialWorkDay: (id: string) => void

  createShiftSchedule: (s: Omit<ShiftSchedule, "id"> & { id?: string }) => ShiftSchedule
  updateShiftSchedule: (id: string, updates: Partial<ShiftSchedule>) => void
  deleteShiftSchedule: (id: string) => DeletionCheckResult

  createHoliday: (h: Omit<Holiday, "id"> & { id?: string }) => Holiday
  updateHoliday: (id: string, updates: Partial<Holiday>) => void
  deleteHoliday: (id: string) => void

  createExportLog: (
    log: Omit<ExportLog, "id" | "requestedAt"> & { id?: string; requestedAt?: string }
  ) => ExportLog
  deleteExportLog: (id: string) => void

  // File Management
  addFiles: (items: FileItem[]) => void
  renameFile: (id: string, name: string) => void
  moveFile: (
    id: string,
    scope: FileScope,
    scopeId: string,
    meta?: { taskId?: string; projectId?: string; clientId?: string }
  ) => void
  deleteFiles: (ids: string[]) => void
  setVisibility: (ids: string[], clientVisible: boolean) => void
  setFilesViewMode: (mode: FileViewMode) => void
  setActiveFileUserId: (userId: string) => void
  setUserFilePermission: (
    userId: string,
    key: FilePermissionKey,
    allowed: boolean
  ) => void
  setAllUserFilePermissions: (
    userId: string,
    permissions: UserFilePermissions
  ) => void

  // Task Bulk & Permission Management
  deleteTasks: (ids: string[]) => void
  bulkUpdateTaskStatus: (
    ids: string[],
    status: TaskStatus,
    actorName?: string
  ) => void
  bulkUpdateTaskPriority: (ids: string[], priority: TaskPriority) => void
  bulkAssignTasks: (ids: string[], assigneeIds: string[]) => void
  setTasksViewMode: (mode: TasksViewMode) => void
  setUserTaskPermission: (
    userId: string,
    key: TaskPermissionKey,
    allowed: boolean
  ) => void
  setAllUserTaskPermissions: (
    userId: string,
    permissions: UserTaskPermissions
  ) => void

  // Management
  loadDemoData: () => void
  clearAllData: () => void
  exportBackup: () => string
  importBackup: (jsonString: string) => { success: boolean; error?: string }
  getStorageUsage: () => StorageEstimate
}

const emptySubscribe = () => () => {}

function useIsMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}

const StoreContext = React.createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const isLoaded = useIsMounted()

  const store = React.useSyncExternalStore(
    storeManager.subscribe,
    storeManager.getSnapshot,
    storeManager.getServerSnapshot
  )

  const value = React.useMemo<StoreContextValue>(() => {
    return {
      isLoaded,

      brands: store.brands,
      cities: store.cities,
      departments: store.departments,
      teams: store.teams,
      users: store.users,
      leads: store.leads,
      signups: store.signups,
      signUps: store.signups,
      briefs: store.briefs,
      invoices: store.invoices,
      transactions: store.transactions,
      marketingSpendings: store.marketingSpendings,
      marketingSpends: store.marketingSpendings,
      projects: store.projects,
      tasks: store.tasks,
      tasksViewMode: store.tasksViewMode,
      userTaskPermissions: store.userTaskPermissions,
      files: store.files,
      filesViewMode: store.filesViewMode,
      activeFileUserId: store.activeFileUserId,
      userFilePermissions: store.userFilePermissions,
      chatThreads: store.chatThreads,
      notifications: store.notifications,
      attendanceRecords: store.attendanceRecords,
      leaveRequests: store.leaveRequests,
      leaveTypes: store.leaveTypes,
      leaveBalances: store.leaveBalances,
      leavePolicies: store.leavePolicies,
      shiftSchedules: store.shiftSchedules,
      specialWorkDays: store.specialWorkDays,
      holidays: store.holidays,
      exportLogs: store.exportLogs,

      getBrandById: (id: string) => store.brands.find((b) => b.id === id),
      getCityById: (id: string) => store.cities.find((c) => c.id === id),
      getDepartmentById: (id: string) => store.departments.find((d) => d.id === id),
      getTeamById: (id: string) => store.teams.find((t) => t.id === id),
      getUserById: (id: string) => store.users.find((u) => u.id === id),
      getLeadById: (id: string) => store.leads.find((l) => l.id === id),
      getProjectById: (id: string) => store.projects.find((p) => p.id === id),
      getInvoiceById: (id: string) => store.invoices.find((i) => i.id === id),
      getTaskById: (id: string) => store.tasks.find((t) => t.id === id),
      getChatThreadById: (id: string) => store.chatThreads.find((c) => c.id === id),

      checkBrandDeletion: (id: string) => checkBrandDeletion(store, id),
      checkDepartmentDeletion: (id: string) => checkDepartmentDeletion(store, id),
      checkTeamDeletion: (id: string) => checkTeamDeletion(store, id),
      checkCityDeletion: (id: string) => checkCityDeletion(store, id),
      checkUserDeletion: (id: string) => checkUserDeletion(store, id),
      checkLeadDeletion: (id: string) => checkLeadDeletion(store, id),
      checkSignUpDeletion: (id: string) => checkSignUpDeletion(store, id),
      checkProjectDeletion: (id: string) => checkProjectDeletion(store, id),
      checkInvoiceDeletion: (id: string) => checkInvoiceDeletion(store, id),
      checkLeaveTypeDeletion: (id: string) => checkLeaveTypeDeletion(store, id),
      checkShiftDeletion: (id: string) => checkShiftDeletion(store, id),

      createBrand: storeManager.createBrand.bind(storeManager),
      updateBrand: storeManager.updateBrand.bind(storeManager),
      deleteBrand: storeManager.deleteBrand.bind(storeManager),

      createCity: storeManager.createCity.bind(storeManager),
      updateCity: storeManager.updateCity.bind(storeManager),
      deleteCity: storeManager.deleteCity.bind(storeManager),

      createDepartment: storeManager.createDepartment.bind(storeManager),
      updateDepartment: storeManager.updateDepartment.bind(storeManager),
      deleteDepartment: storeManager.deleteDepartment.bind(storeManager),

      createTeam: storeManager.createTeam.bind(storeManager),
      updateTeam: storeManager.updateTeam.bind(storeManager),
      deleteTeam: storeManager.deleteTeam.bind(storeManager),
      addTeamMember: storeManager.addTeamMember.bind(storeManager),
      removeTeamMember: storeManager.removeTeamMember.bind(storeManager),

      createUser: storeManager.createUser.bind(storeManager),
      updateUser: storeManager.updateUser.bind(storeManager),
      deleteUser: storeManager.deleteUser.bind(storeManager),

      createLead: storeManager.createLead.bind(storeManager),
      updateLead: storeManager.updateLead.bind(storeManager),
      deleteLead: storeManager.deleteLead.bind(storeManager),

      createSignUp: storeManager.createSignUp.bind(storeManager),
      createBrief: storeManager.createBrief.bind(storeManager),
      deleteBrief: storeManager.deleteBrief.bind(storeManager),
      updateSignUp: storeManager.updateSignUp.bind(storeManager),
      deleteSignUp: storeManager.deleteSignUp.bind(storeManager),
      convertSignUpToLead: storeManager.convertSignUpToLead.bind(storeManager),

      createInvoice: storeManager.createInvoice.bind(storeManager),
      updateInvoice: storeManager.updateInvoice.bind(storeManager),
      deleteInvoice: storeManager.deleteInvoice.bind(storeManager),

      createTransaction: storeManager.createTransaction.bind(storeManager),
      updateTransaction: storeManager.updateTransaction.bind(storeManager),
      deleteTransaction: storeManager.deleteTransaction.bind(storeManager),

      createMarketingSpend: storeManager.createMarketingSpend.bind(storeManager),
      updateMarketingSpend: storeManager.updateMarketingSpend.bind(storeManager),
      deleteMarketingSpend: storeManager.deleteMarketingSpend.bind(storeManager),

      createProject: storeManager.createProject.bind(storeManager),
      updateProject: storeManager.updateProject.bind(storeManager),
      deleteProject: storeManager.deleteProject.bind(storeManager),
      addProjectFile: storeManager.addProjectFile.bind(storeManager),
      addProjectComment: storeManager.addProjectComment.bind(storeManager),

      createTask: storeManager.createTask.bind(storeManager),
      appendTaskActivity: storeManager.appendTaskActivity.bind(storeManager),
      updateTask: storeManager.updateTask.bind(storeManager),
      deleteTask: storeManager.deleteTask.bind(storeManager),
      duplicateTask: storeManager.duplicateTask.bind(storeManager),
      moveTaskToProject: storeManager.moveTaskToProject.bind(storeManager),
      addRevision: storeManager.addRevision.bind(storeManager),
      updateRevision: storeManager.updateRevision.bind(storeManager),
      setRevisionStatus: storeManager.setRevisionStatus.bind(storeManager),
      removeRevision: storeManager.removeRevision.bind(storeManager),
      addRevisionFiles: storeManager.addRevisionFiles.bind(storeManager),
      addTaskComment: storeManager.addTaskComment.bind(storeManager),
      editTaskComment: storeManager.editTaskComment.bind(storeManager),
      deleteTaskComment: storeManager.deleteTaskComment.bind(storeManager),
      toggleCommentResolved: storeManager.toggleCommentResolved.bind(storeManager),
      addTaskEvidence: storeManager.addTaskEvidence.bind(storeManager),
      removeTaskEvidence: storeManager.removeTaskEvidence.bind(storeManager),
      toggleTaskWatcher: storeManager.toggleTaskWatcher.bind(storeManager),
      recordQAReview: storeManager.recordQAReview.bind(storeManager),
      setTaskOnHold: storeManager.setTaskOnHold.bind(storeManager),

      createChatThread: storeManager.createChatThread.bind(storeManager),
      sendMessage: storeManager.sendMessage.bind(storeManager),
      editMessage: storeManager.editMessage.bind(storeManager),
      deleteMessage: storeManager.deleteMessage.bind(storeManager),
      toggleMessageReaction: storeManager.toggleMessageReaction.bind(storeManager),
      togglePinMessage: storeManager.togglePinMessage.bind(storeManager),
      deleteChatThread: storeManager.deleteChatThread.bind(storeManager),
      markThreadRead: storeManager.markThreadRead.bind(storeManager),
      togglePinThread: storeManager.togglePinThread.bind(storeManager),
      toggleMuteThread: storeManager.toggleMuteThread.bind(storeManager),

      addNotification: storeManager.addNotification.bind(storeManager),
      markNotificationRead: storeManager.markNotificationRead.bind(storeManager),
      markAllNotificationsRead: storeManager.markAllNotificationsRead.bind(storeManager),
      deleteNotification: storeManager.deleteNotification.bind(storeManager),

      createAttendanceRecord: storeManager.createAttendanceRecord.bind(storeManager),
      updateAttendanceRecord: storeManager.updateAttendanceRecord.bind(storeManager),
      deleteAttendanceRecord: storeManager.deleteAttendanceRecord.bind(storeManager),

      createLeaveRequest: storeManager.createLeaveRequest.bind(storeManager),
      updateLeaveRequest: storeManager.updateLeaveRequest.bind(storeManager),
      deleteLeaveRequest: storeManager.deleteLeaveRequest.bind(storeManager),
      reviewLeaveRequest: storeManager.reviewLeaveRequest.bind(storeManager),

      createLeaveType: storeManager.createLeaveType.bind(storeManager),
      updateLeaveType: storeManager.updateLeaveType.bind(storeManager),
      deleteLeaveType: storeManager.deleteLeaveType.bind(storeManager),

      createLeaveBalance: storeManager.createLeaveBalance.bind(storeManager),
      updateLeaveBalance: storeManager.updateLeaveBalance.bind(storeManager),
      deleteLeaveBalance: storeManager.deleteLeaveBalance.bind(storeManager),

      createLeavePolicy: storeManager.createLeavePolicy.bind(storeManager),
      updateLeavePolicy: storeManager.updateLeavePolicy.bind(storeManager),
      deleteLeavePolicy: storeManager.deleteLeavePolicy.bind(storeManager),

      createSpecialWorkDay: storeManager.createSpecialWorkDay.bind(storeManager),
      updateSpecialWorkDay: storeManager.updateSpecialWorkDay.bind(storeManager),
      deleteSpecialWorkDay: storeManager.deleteSpecialWorkDay.bind(storeManager),

      createShiftSchedule: storeManager.createShiftSchedule.bind(storeManager),
      updateShiftSchedule: storeManager.updateShiftSchedule.bind(storeManager),
      deleteShiftSchedule: storeManager.deleteShiftSchedule.bind(storeManager),

      createHoliday: storeManager.createHoliday.bind(storeManager),
      updateHoliday: storeManager.updateHoliday.bind(storeManager),
      deleteHoliday: storeManager.deleteHoliday.bind(storeManager),

      createExportLog: storeManager.createExportLog.bind(storeManager),
      deleteExportLog: storeManager.deleteExportLog.bind(storeManager),

      addFiles: storeManager.addFiles.bind(storeManager),
      renameFile: storeManager.renameFile.bind(storeManager),
      moveFile: storeManager.moveFile.bind(storeManager),
      deleteFiles: storeManager.deleteFiles.bind(storeManager),
      setVisibility: storeManager.setVisibility.bind(storeManager),
      setFilesViewMode: storeManager.setFilesViewMode.bind(storeManager),
      setActiveFileUserId: storeManager.setActiveFileUserId.bind(storeManager),
      setUserFilePermission: storeManager.setUserFilePermission.bind(storeManager),
      setAllUserFilePermissions:
        storeManager.setAllUserFilePermissions.bind(storeManager),

      deleteTasks: storeManager.deleteTasks.bind(storeManager),
      bulkUpdateTaskStatus:
        storeManager.bulkUpdateTaskStatus.bind(storeManager),
      bulkUpdateTaskPriority:
        storeManager.bulkUpdateTaskPriority.bind(storeManager),
      bulkAssignTasks: storeManager.bulkAssignTasks.bind(storeManager),
      setTasksViewMode: storeManager.setTasksViewMode.bind(storeManager),
      setUserTaskPermission:
        storeManager.setUserTaskPermission.bind(storeManager),
      setAllUserTaskPermissions:
        storeManager.setAllUserTaskPermissions.bind(storeManager),

      loadDemoData: storeManager.loadDemoData.bind(storeManager),
      clearAllData: storeManager.clearAllData.bind(storeManager),
      exportBackup: storeManager.exportBackup.bind(storeManager),
      importBackup: storeManager.importBackup.bind(storeManager),
      getStorageUsage: storeManager.getStorageUsage.bind(storeManager),
    }
  }, [store, isLoaded])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = React.useContext(StoreContext)
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider")
  }
  return ctx
}
