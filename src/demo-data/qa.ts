import type {
  QAActivityLog,
  QADiscrepancy,
  QAReviewRecord,
  QAReviewStatus,
} from "@/types"
import { MOCK_PROJECTS } from "./projects"
import { MOCK_TASKS } from "./tasks"
import { MOCK_USERS } from "./users"

const REVIEW_STATUSES: QAReviewStatus[] = [
  "Pending Review",
  "Under Review",
  "Approved",
  "Changes Required",
  "Rejected",
]

export const MOCK_QA_REVIEWS: QAReviewRecord[] = MOCK_TASKS.slice(0, 24).map(
  (task, idx) => {
    const reviewer = MOCK_USERS[idx % MOCK_USERS.length]
    const status = REVIEW_STATUSES[idx % REVIEW_STATUSES.length]
    const isApproved = status === "Approved"
    const needsChanges = status === "Changes Required" || status === "Rejected"

    return {
      id: `qar-${idx + 1}`,
      targetType: "task",
      taskId: task.id,
      projectId: task.projectId,
      status,
      previousStatus: "Pending Review",
      reviewerId: reviewer?.id ?? "usr-1",
      reviewerName: reviewer?.name ?? "QA Reviewer",
      checklist: {
        titleCorrect: true,
        projectCorrect: true,
        clientCorrect: !needsChanges || idx % 2 === 0,
        descriptionComplete: !needsChanges || idx % 3 !== 0,
        assigneeCorrect: true,
        datesCorrect: !needsChanges,
        priorityCorrect: true,
        attachmentsAvailable: isApproved || idx % 2 === 0,
        commentsHistoryAvailable: true,
        timelineMaintained: isApproved || idx % 3 === 0,
      },
      comment: needsChanges
        ? "Please verify client name, due date, and attach supporting reference files."
        : isApproved
          ? "All task details, dates, and client associations verified."
          : "Initial QA check queued.",
      flaggedItems: needsChanges
        ? ["Incorrect Dates", "Missing Attachments"]
        : [],
      reviewedAt: task.createdAt || "2026-11-15",
      updatedAt: task.dueDate || "2026-11-20",
    }
  }
)

export const MOCK_QA_DISCREPANCIES: QADiscrepancy[] = [
  {
    id: "qad-1",
    code: "QA-101",
    title: "Missing client reference attachments on homepage redesign",
    category: "Missing Attachments",
    description:
      "Task is marked in progress without the approved client brief or brand assets attached.",
    targetType: "task",
    projectId: MOCK_PROJECTS[0]?.id ?? "prj-1",
    taskId: MOCK_TASKS[0]?.id ?? "tsk-1",
    assignedToId: MOCK_USERS[1]?.id ?? "usr-2",
    assignedToName: MOCK_USERS[1]?.name ?? "Project Manager",
    reportedById: MOCK_USERS[0]?.id ?? "usr-1",
    reportedByName: MOCK_USERS[0]?.name ?? "QA Reviewer",
    status: "Open",
    attachments: ["missing-assets-check.png"],
    comments: [
      {
        id: "qadc-1",
        authorId: MOCK_USERS[0]?.id ?? "usr-1",
        authorName: MOCK_USERS[0]?.name ?? "QA Reviewer",
        text: "Please upload the client sign-off PDF before moving to QA Review.",
        createdAt: "2026-11-20 10:15",
      },
    ],
    createdAt: "2026-11-20",
    updatedAt: "2026-11-20",
  },
  {
    id: "qad-2",
    code: "QA-102",
    title: "Start date is later than due date on deliverable",
    category: "Incorrect Dates",
    description:
      "Task start date and deadline appear swapped in the project timeline.",
    targetType: "task",
    projectId: MOCK_PROJECTS[1]?.id ?? "prj-2",
    taskId: MOCK_TASKS[1]?.id ?? "tsk-2",
    assignedToId: MOCK_USERS[2]?.id ?? "usr-3",
    assignedToName: MOCK_USERS[2]?.name ?? "Account Manager",
    reportedById: MOCK_USERS[0]?.id ?? "usr-1",
    reportedByName: MOCK_USERS[0]?.name ?? "QA Reviewer",
    status: "In Progress",
    attachments: [],
    comments: [],
    createdAt: "2026-11-21",
    updatedAt: "2026-11-22",
  },
  {
    id: "qad-3",
    code: "QA-103",
    title: "Client name mismatch between project and task brief",
    category: "Incorrect Client Name",
    description:
      "Project lists the parent holding company while the task description references an older brand name.",
    targetType: "project",
    projectId: MOCK_PROJECTS[2]?.id ?? "prj-3",
    assignedToId: MOCK_USERS[1]?.id ?? "usr-2",
    assignedToName: MOCK_USERS[1]?.name ?? "Project Manager",
    reportedById: MOCK_USERS[0]?.id ?? "usr-1",
    reportedByName: MOCK_USERS[0]?.name ?? "QA Reviewer",
    status: "Resolved",
    attachments: [],
    comments: [],
    createdAt: "2026-11-18",
    updatedAt: "2026-11-19",
  },
]

export const MOCK_QA_ACTIVITIES: QAActivityLog[] = MOCK_QA_REVIEWS.slice(
  0,
  12
).map((rev, idx) => {
  const task = MOCK_TASKS.find((t) => t.id === rev.taskId)
  return {
    id: `qaa-${idx + 1}`,
    actorId: rev.reviewerId,
    actorName: rev.reviewerName,
    action:
      rev.status === "Approved"
        ? "Approved task quality check"
        : rev.status === "Changes Required"
          ? "Requested changes on task"
          : rev.status === "Rejected"
            ? "Rejected task review"
            : "Updated task review status",
    targetType: "task",
    targetId: rev.taskId,
    targetLabel: task ? `${task.code} — ${task.title}` : rev.taskId,
    previousStatus: rev.previousStatus,
    newStatus: rev.status,
    flaggedInfo: rev.flaggedItems?.join(", "),
    comment: rev.comment,
    timestamp: `${rev.updatedAt} 11:30`,
  }
})
