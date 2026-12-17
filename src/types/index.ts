export * from "./files"

export type Role =
  | "Super Admin"
  | "Sales/Account Manager"
  | "Project Admin"
  | "Designer/Developer"
  | "QA Reviewer"
  | "HR Manager"

export type CurrencyCode = "USD" | "GBP" | "CAD" | "AED"

export type ProjectStatus =
  | "Open"
  | "Progress"
  | "Re-Draw"
  | "Complete"
  | "Overdue"

export type TaskStatus =
  | "Open"
  | "Progress"
  | "QA Review"
  | "On Hold"
  | "Re-Draw"
  | "Complete"

export type TaskQaStatus =
  | "Not Reviewed"
  | "Under QA Review"
  | "QA Pass"
  | "QA Failed"

export type TaskPriority = "Regular" | "High" | "Urgent"

export type PaymentStatus =
  | "Created"
  | "Viewed"
  | "Processing"
  | "Success"
  | "Denied"
  | "Expired"
  | "Refund Requested"
  | "Refunded"
  | "Chargeback"

export type AttendanceStatus =
  | "present"
  | "late"
  | "halfday"
  | "absent"
  | "leave"
  | "holiday"
  | "weekend"

export type ExportStatus = "queued" | "processing" | "completed" | "failed"

export type LeaveStatus = "pending" | "approved" | "rejected"

export type LeadSource =
  | "Google Ads"
  | "Bing Ads"
  | "Website"
  | "Organic SEO"
  | "Referral"
  | "Social Media"
  | "Email Campaign"
  | "Bark"

export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal Sent"
  | "Converted"
  | "Lost"

export type PaymentGateway =
  | "Stripe"
  | "Square"
  | "Authorize.Net"
  | "NMI"
  | "Bank Transfer"
  | "ACH Routing"
  | "Zelle"
  | "Wise"

export type SaleType = "Sale" | "Upsell"

export type PermissionModule =
  | "dashboard"
  | "brands"
  | "leads"
  | "signups"
  | "invoices"
  | "transactions"
  | "marketing"
  | "projects"
  | "tasks"
  | "qa"
  | "chats"
  | "hrm"
  | "users"
  | "teams"
  | "cities"
  | "exports"
  | "settings"

export interface ModulePermissions {
  view: boolean
  create: boolean
  edit: boolean
  delete: boolean
  export: boolean
}

export interface StripeMerchantKeys {
  publishableKey?: string
  secretKey?: string
}

export interface AuthorizeNetMerchantKeys {
  merchantId?: string
  transactionKey?: string
  loginId?: string
}

export interface NmiMerchantKeys {
  dataTokenizationKey?: string
  securityKey?: string
}

export interface SquareMerchantKeys {
  applicationId?: string
  accessToken?: string
  locationId?: string
}

export interface BrandMerchantKeys {
  stripe?: StripeMerchantKeys
  authorizeNet?: AuthorizeNetMerchantKeys
  nmi?: NmiMerchantKeys
  square?: SquareMerchantKeys
}

export interface Brand {
  id: string
  name: string
  slug: string
  domain: string
  address: string
  tagline?: string
  primaryColor: string
  logoText: string
  logoUrl?: string
  email: string
  phone: string
  activeLeads: number
  monthlyRevenueUsd: number
  status: "Active" | "Inactive"
  createdAt: string
  merchantKeys?: BrandMerchantKeys
}

export const TEAM_AND_PROJECT_TYPES = [
  "Web Design",
  "Logo & Branding",
  "SEO",
  "Performance Marketing",
  "Full Stack App",
  "Mobile App",
  "UI/UX Design",
  "Content & Copywriting",
] as const

export interface Department {
  id: string
  name: string
  headIds: string[]
  createdAt: string
}

export interface Team {
  id: string
  name: string
  departmentId: string
  department: string
  types: string[]
  leadId: string
  leadIds: string[]
  leadName: string
  memberIds: string[]
  brandIds: string[]
  activeProjects: number
  createdAt: string
}

export interface City {
  id: string
  name: string
  state: string
  country: string
  timezone: string
  currency: CurrencyCode
  activeClients: number
  leadCount: number
  status: "Active" | "Inactive"
}

export type Gender = "Male" | "Female" | "Non-Binary" | "Prefer not to say"

export interface StaffUser {
  id: string
  empId?: string
  name: string
  pseudoName?: string
  email: string
  gender?: Gender
  role: Role
  designation?: string
  department: string
  teamId: string
  teamIds?: string[]
  teamName: string
  brandIds: string[]
  avatarInitials: string
  avatarColor: string
  phone: string
  address?: string
  streetAddress?: string
  state?: string
  postalCode?: string
  country?: string
  about?: string
  shift?: string
  shiftScheduleId?: string
  city: string
  timezone: string
  status: "Active" | "Inactive" | "On Leave"
  joinedAt: string
  resignationDate?: string
  birthday: string
  monthlyTargetUsd: number
  redFlagCount: number
  permissions: Record<PermissionModule, ModulePermissions>
}

export interface LeadAssignmentEvent {
  id: string
  fromStaffName: string | null
  toStaffName: string
  assignedBy: string
  timestamp: string
  note: string
}

export interface Lead {
  id: string
  code: string
  name: string
  email: string
  phone: string
  company?: string
  brandId: string
  brandName: string
  source: LeadSource
  address?: string
  city: string
  state?: string
  zipCode?: string
  country: string
  services?: string[]
  estimatedValue?: number
  currency: CurrencyCode
  status?: LeadStatus
  assignedStaffIds: string[]
  clientPassword?: string
  createdAt: string
  description?: string
  notes: string
  assignmentHistory: LeadAssignmentEvent[]
}

export interface SignUp {
  id: string
  code: string
  name: string
  email: string
  phone: string
  brandId: string
  brandName: string
  serviceInterest: string
  services?: string[]
  source: LeadSource
  city: string
  state?: string
  zipCode?: string
  country?: string
  referralUrl?: string
  ipAddress: string
  utmCampaign: string
  assignedStaffIds?: string[]
  convertedToLead: boolean
  leadId?: string
  createdAt: string
  notes: string
}

export interface AttachmentFile {
  id: string
  name: string
  size: string
  type: string
  uploadedBy: string
  uploadedAt: string
  previewUrl?: string
  clientVisible?: boolean
}

export interface InvoiceLineItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
}

export interface InvoiceBillingDetails {
  addressLine1?: string
  addressLine2?: string
  city?: string
  state?: string
  country?: string
  zipCode?: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  transactionId?: string
  clientName: string
  clientEmail: string
  clientCompany: string
  brandId: string
  brandName: string
  projectId?: string
  projectName?: string
  leadId?: string
  gateway: PaymentGateway
  saleType?: SaleType
  currency: CurrencyCode
  lineItems: InvoiceLineItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  discountAmount: number
  total: number
  status: PaymentStatus
  dueDate: string
  issuedAt: string
  createdAt?: string
  createdBy?: string
  paidAt?: string
  salesRepId: string
  billingDetails?: InvoiceBillingDetails
  attachments: AttachmentFile[]
  notes?: string
}

export interface TransactionEvent {
  id: string
  status: PaymentStatus
  title: string
  detail: string
  actor: string
  timestamp: string
}

export interface Transaction {
  id: string
  txRef: string
  invoiceId: string
  invoiceNumber: string
  clientName: string
  brandId: string
  brandName: string
  gateway: PaymentGateway
  saleType?: SaleType
  source?: LeadSource
  description?: string
  ipAddress?: string
  currency: CurrencyCode
  amount: number
  amountUsd: number
  status: PaymentStatus
  cardLast4?: string
  cardBrand?: string
  createdAt: string
  events: TransactionEvent[]
}

export interface MarketingSpend {
  id: string
  date: string
  brandId: string
  brandName: string
  source: LeadSource
  budget?: number
  spendUsd: number
  impressions: number
  clicks: number
  leadsGenerated: number
  revenueAttributedUsd: number
}

export interface ProjectFile extends AttachmentFile {
  clientVisible: boolean
  folder: "Briefs" | "Designs" | "Deliverables" | "Contracts"
}

export interface ActivityComment {
  id: string
  authorId: string
  authorName: string
  authorRole: Role
  content: string
  createdAt: string
  type: "comment" | "system"
}

export interface Project {
  id: string
  code: string
  name: string
  clientName: string
  clientCompany: string
  brandId: string
  brandName: string
  leadId?: string
  category:
    | "Web Design"
    | "Logo & Branding"
    | "SEO"
    | "Performance Marketing"
    | "Full Stack App"
  status: ProjectStatus
  priority: TaskPriority
  budget: number
  currency: CurrencyCode
  progress: number
  startDate: string
  deadline: string
  completedOn?: string
  projectTypes?: string[]
  managerId: string
  memberIds: string[]
  description: string
  files: ProjectFile[]
  comments: ActivityComment[]
}

export type TaskFile = AttachmentFile

export type RevisionStatus =
  | "requested"
  | "in_progress"
  | "submitted"
  | "approved"
  | "rejected"

export type RevisionType = "revision" | "redraw"
export type RevisionPriority = "regular" | "high" | "urgent"
export type RevisionCategory =
  | "Design"
  | "Content"
  | "Branding"
  | "Bug"
  | "Client Feedback"
  | "Technical"
  | "Other"

export interface TaskRevision {
  id: string
  type: RevisionType
  number: number
  title: string
  category?: RevisionCategory
  details: Record<string, unknown>
  assigneeIds: string[]
  priority: RevisionPriority
  flaggedUserIds: string[]
  dueDate?: string
  status: RevisionStatus
  resolved?: boolean
  resolvedByName?: string
  resolvedAt?: string
  files: TaskFile[]
  createdAt: string
  updatedAt: string
  createdById: string
}

export interface TaskActivityEvent {
  id: string
  type: "system" | "qa"
  actorId: string
  actorName: string
  action: string
  field?: string
  fromValue?: string
  toValue?: string
  detail?: string
  timestamp: string
}

export interface TaskComment {
  id: string
  parentId?: string
  authorId: string
  authorName: string
  content: string
  richContent?: Record<string, unknown>
  createdAt: string
  editedAt?: string
  mentions?: string[]
  attachments?: AttachmentFile[]
  isQaRelated?: boolean
  resolved?: boolean
}

export interface QAReviewEvent {
  id: string
  outcome: "Pass" | "Fail"
  reviewerName: string
  category?: string
  reason?: string
  evidenceNames: string[]
  redFlagUserIds: string[]
  timestamp: string
}

export interface Task {
  id: string
  code: string
  title: string
  description: string
  projectId: string
  projectName: string
  brandId: string
  brandName: string
  status: TaskStatus
  qaStatus?: TaskQaStatus
  priority: TaskPriority
  taskType?: string
  hodId?: string
  teamLeadId?: string
  assigneeIds: string[]
  memberIds?: string[]
  reviewerId: string
  startDate?: string
  dueDate: string
  completedAt?: string
  clientId?: string | null
  leadId?: string | null
  revisions: TaskRevision[]
  nextRevisionNumber?: number
  nextRedrawNumber?: number
  legacy?: {
    subtasks?: unknown[]
    checklist?: unknown[]
    tags?: unknown
    estimatedHours?: unknown
    loggedHours?: unknown
  }
  comments: TaskComment[]
  evidenceFiles: AttachmentFile[]
  onHoldReason?: string
  qaHistory: QAReviewEvent[]
  redFlaggedUserIds: string[]
  activity?: TaskActivityEvent[]
  watchers?: string[]
  createdAt: string
}

export interface ChatMessageAttachment {
  id: string
  name: string
  size?: string
}

export interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  senderInitials: string
  content: string
  richContent?: Record<string, unknown>
  timestamp: string
  edited?: boolean
  readByIds: string[]
  attachment?: string
  attachments?: ChatMessageAttachment[]
  replyToId?: string
  replyToAuthor?: string
  replyToPreview?: string
  reactions?: Record<string, string[]>
  pinned?: boolean
}

export interface ChatThread {
  id: string
  projectId: string
  projectName: string
  brandName: string
  participantIds: string[]
  unreadCount: number
  lastMessageAt: string
  lastMessagePreview: string
  messages: ChatMessage[]
  pinned?: boolean
  muted?: boolean
}

export interface AttendanceLogEvent {
  id: string
  action: string
  actor: string
  timestamp: string
  detail: string
}

export interface AttendanceRecord {
  id: string
  userId: string
  userName: string
  userRole: Role
  department: string
  date: string
  status: AttendanceStatus
  checkIn?: string
  checkOut?: string
  workHours: number
  lateMinutes: number
  shiftName: string
  notes?: string
  logs: AttendanceLogEvent[]
}

export interface LeaveBalance {
  id: string
  userId: string
  userName: string
  department: string
  annualTotal: number
  annualUsed: number
  sickTotal: number
  sickUsed: number
  casualTotal: number
  casualUsed: number
  carryForward: number
}

export interface LeaveRequest {
  id: string
  userId: string
  userName: string
  department: string
  leaveTypeId: string
  leaveTypeName: string
  startDate: string
  endDate: string
  days: number
  reason: string
  status: LeaveStatus
  reviewedBy?: string
  reviewRemarks?: string
  appliedAt: string
}

export interface LeaveType {
  id: string
  name: string
  code: string
  daysAllowedPerYear: number
  paid: boolean
  carryForwardLimit: number
  requiresDocument: boolean
  color: string
  description: string
}

export interface ShiftSchedule {
  id: string
  name: string
  code: string
  startTime: string
  endTime: string
  graceMinutes: number
  timezone: string
  workDays: string[]
  assignedCount: number
  isNightShift: boolean
}

export interface Holiday {
  id: string
  name: string
  date: string
  type: "Public" | "Company" | "Optional"
  region: string
  description: string
}

export interface ExportLog {
  id: string
  module: string
  fileName: string
  format: "CSV" | "XLSX"
  rowCount: number
  columns: string[]
  status: ExportStatus
  exportedBy: string
  requestedAt: string
  completedAt?: string
  fileSize: string
  errorMessage?: string
}

export interface AppNotification {
  id: string
  title: string
  description: string
  category: "lead" | "payment" | "project" | "task" | "hr" | "system"
  read: boolean
  timestamp: string
  href: string
}

export * from "./files"
export * from "./tasks"

export type QAReviewStatus =
  | "Pending Review"
  | "Under Review"
  | "Approved"
  | "Changes Required"
  | "Rejected"

export interface QAReviewRecord {
  id: string
  targetType: "task" | "revision"
  taskId: string
  revisionId?: string
  projectId: string
  status: QAReviewStatus
  previousStatus?: QAReviewStatus
  reviewerId: string
  reviewerName: string
  checklist: Record<string, boolean>
  comment?: string
  flaggedItems?: string[]
  reviewedAt: string
  updatedAt: string
}

export type QADiscrepancyStatus =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Dismissed"

export type QADiscrepancyCategory =
  | "Incorrect Client Name"
  | "Incorrect Project Association"
  | "Missing Task Description"
  | "Missing Attachments"
  | "Incorrect Assignee"
  | "Incorrect Dates"
  | "Revision Not Opening"
  | "Missing Revision Information"
  | "Incorrect Task Timeline"
  | "Other"

export interface QADiscrepancyComment {
  id: string
  authorId: string
  authorName: string
  text: string
  createdAt: string
}

export interface QADiscrepancy {
  id: string
  code: string
  title: string
  category: QADiscrepancyCategory
  description: string
  targetType: "project" | "task" | "revision"
  projectId: string
  taskId?: string
  revisionId?: string
  assignedToId: string
  assignedToName: string
  reportedById: string
  reportedByName: string
  status: QADiscrepancyStatus
  attachments: string[]
  comments: QADiscrepancyComment[]
  createdAt: string
  updatedAt: string
}

export interface QAActivityLog {
  id: string
  actorId: string
  actorName: string
  action: string
  targetType: "project" | "task" | "revision" | "discrepancy"
  targetId: string
  targetLabel: string
  previousStatus?: string
  newStatus?: string
  flaggedInfo?: string
  comment?: string
  timestamp: string
}

export type BriefType =
  | "website"
  | "logo"
  | "animation"
  | "content"
  | "smm"
  | "seo"

export interface BriefRecord {
  id: string
  code: string
  type: BriefType
  brandId: string
  brandName: string
  clientType: "direct" | "reseller"
  partyName?: string
  clientName: string
  companyName: string
  email: string
  phone?: string
  payload: Record<string, string | string[]>
  createdAt: string
}

export interface SpecialWorkDay {
  id: string
  reason: string
  workDate: string
  startTime: string
  endTime: string
  department: string
  assignedUserIds: string[]
  isMandatory: boolean
  createdByName: string
  notes?: string
}

export interface LeavePolicy {
  id: string
  name: string
  leaveType: string
  totalLeaves: number
  accrualType: "Yearly" | "Monthly" | "Upfront" | "On Joining"
  carryForwardLimit: number
  requiresApproval: boolean
  description?: string
}
