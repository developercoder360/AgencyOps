import type { Project, ProjectStatus, TaskPriority } from "@/types"
import crmSnapshot from "./crm-real-snapshot.json"
import { MOCK_BRANDS } from "./brands"
import { MOCK_USERS } from "./users"

function normalizeProjectStatus(raw: string): ProjectStatus {
  const s = raw.toLowerCase()
  if (s.includes("complete")) return "Complete"
  if (s.includes("progress")) return "Progress"
  if (s.includes("draw")) return "Re-Draw"
  if (s.includes("overdue")) return "Overdue"
  return "Open"
}

export const MOCK_PROJECTS: Project[] = crmSnapshot.projects.map((p, idx) => {
  const brand =
    MOCK_BRANDS.find((b) => b.id === `brd-${p.brandRawId}`) ??
    MOCK_BRANDS[idx % MOCK_BRANDS.length]
  const manager = MOCK_USERS[idx % MOCK_USERS.length]
  const status = normalizeProjectStatus(p.status)
  const priorities: TaskPriority[] = ["Regular", "High", "Urgent"]

  for (let i = 0; i < 44; i++) {
    const brand = MOCK_BRANDS[i % MOCK_BRANDS.length]
    const client = CLIENTS[i % CLIENTS.length]
    const status = PROJECT_STATUSES[i % PROJECT_STATUSES.length]
    const category = CATEGORIES[i % CATEGORIES.length]
    const priority = pickFrom(rng, PRIORITIES)
    const currency = CURRENCIES[i % CURRENCIES.length]
    const budget = intBetween(rng, 35, 280) * 100
    const startOffset = -intBetween(rng, 14, 95)
    const deadlineOffset =
      status === "Overdue"
        ? -intBetween(rng, 2, 18)
        : status === "Complete"
          ? -intBetween(rng, 1, 20)
          : intBetween(rng, 2, 42)
    const progress =
      status === "Complete"
        ? 100
        : status === "Open"
          ? intBetween(rng, 5, 20)
          : status === "Re-Draw"
            ? intBetween(rng, 55, 80)
            : intBetween(rng, 30, 88)

    const managerId = PM_IDS[i % PM_IDS.length]
    const memberIds = [
      DELIVERY_IDS[i % DELIVERY_IDS.length],
      DELIVERY_IDS[(i + 2) % DELIVERY_IDS.length],
      DELIVERY_IDS[(i + 4) % DELIVERY_IDS.length],
    ]

    const startDate = makeDateOffset(startOffset)
    const deadline = makeDateOffset(deadlineOffset)
    const code = `PRJ-${301 + i}`

    items.push({
      id: `prj-${i + 1}`,
      code,
      name: `${client.company} — ${PROJECT_TITLES[i % PROJECT_TITLES.length]}`,
      clientName: client.name,
      clientCompany: client.company,
      brandId: brand.id,
      brandName: brand.name,
      leadId: `lead-${(i % 8) + 1}`,
      category,
      status,
      priority,
      budget,
      currency,
      progress,
      startDate,
      deadline,
      managerId,
      memberIds,
      description: `Full-cycle ${category.toLowerCase()} delivery for ${client.company} under ${brand.name}, including stakeholder workshops, milestone QA sign-off, and production handoff.`,
      files: [
        {
          id: `pf-${i}-1`,
          name: `${code}-creative-brief.pdf`,
          size: "1.4 MB",
          type: "application/pdf",
          folder: "Briefs",
          clientVisible: true,
          uploadedBy: "Devon Brooks",
          uploadedAt: startDate,
        },
        {
          id: `pf-${i}-2`,
          name: `${code}-figma-tokens.fig`,
          size: "6.8 MB",
          type: "application/octet-stream",
          folder: "Designs",
          clientVisible: i % 2 === 0,
          uploadedBy: "Aria Chen",
          uploadedAt: makeDateOffset(startOffset + 7),
        },
        {
          id: `pf-${i}-3`,
          name: `${code}-internal-qa-notes.docx`,
          size: "340 KB",
          type: "application/msword",
          folder: "Deliverables",
          clientVisible: false,
          uploadedBy: "Tariq Al-Mansoor",
          uploadedAt: makeDateOffset(startOffset + 12),
        },
      ],
      comments: [
        {
          id: `pc-${i}-1`,
          authorId: managerId,
          authorName:
            MOCK_USERS.find((u) => u.id === managerId)?.name ?? "Devon Brooks",
          authorRole: "Project Admin",
          content:
            "Kickoff notes finalized. Please keep hero accessibility and mobile breakpoints aligned with brand guidelines.",
          createdAt: `${startDate} 10:15`,
          type: "comment",
        },
        {
          id: `pc-${i}-2`,
          authorId: memberIds[0],
          authorName:
            MOCK_USERS.find((u) => u.id === memberIds[0])?.name ?? "Aria Chen",
          authorRole: "Designer/Developer",
          content:
            "Uploaded v2 layout comps and component specs. Ready for internal QA pass tomorrow.",
          createdAt: `${makeDateOffset(startOffset + 8)} 16:42`,
          type: "comment",
        },
      ],
    })
  }
})
