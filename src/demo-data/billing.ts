import type {
  Invoice,
  InvoiceLineItem,
  LeadSource,
  PaymentGateway,
  PaymentStatus,
  Transaction,
} from "@/types"
import { toUsd } from "@/lib/currency"
import { ALL_GATEWAYS, isOfflineMerchant } from "@/lib/gateways"
import { MOCK_BRANDS, MOCK_CITIES } from "./brands"
import { MOCK_USERS } from "./users"

const GATEWAYS: PaymentGateway[] = ALL_GATEWAYS

const LEAD_SOURCES: LeadSource[] = [
  "Google Ads",
  "Bing Ads",
  "Website",
  "Organic SEO",
  "Referral",
  "Social Media",
  "Email Campaign",
]

const STATUSES: PaymentStatus[] = [
  "Success",
  "Success",
  "Success",
  "Processing",
  "Viewed",
  "Created",
  "Expired",
  "Denied",
  "Refund Requested",
  "Refunded",
  "Chargeback",
]

const CURRENCIES: CurrencyCode[] = ["USD", "USD", "GBP", "CAD", "AED"]

const CLIENTS = [
  { name: "Olivia Sterling", company: "Harborline Logistics" },
  { name: "Liam Mercer", company: "Kestrel Biotech" },
  { name: "Charlotte Holloway", company: "Brightleaf Dental" },
  { name: "Noah Kensington", company: "Vanguard Legal LLP" },
  { name: "Ava Thorne", company: "Crestview Hospitality" },
  { name: "Mason Bennett", company: "Oakridge Wealth" },
  { name: "Harper Callahan", company: "Redwood Architecture" },
  { name: "Ethan Delgado", company: "PulseFit Athletics" },
  { name: "Mia Whitmore", company: "Clearwater Energy" },
  { name: "Lucas Sinclair", company: "Meridian Freight" },
  { name: "Isabella Kowalski", company: "Atlas Robotics" },
  { name: "Henry Beaumont", company: "Cobalt Cloud Systems" },
]

const LINE_TEMPLATES = [
  "Discovery, UX Wireframes & Design System",
  "Responsive Web Application Frontend Build",
  "Logo Concept Suite & Brand Guidelines Book",
  "Technical SEO Audit & Schema Implementation",
  "Paid Search Campaign Setup & Creative Pack",
  "Monthly Retainer — Optimization & Support",
]

const SALES_IDS = MOCK_USERS.filter(
  (u) => u.role === "Sales/Account Manager" || u.role === "Super Admin"
).map((u) => u.id)

function makeDateOffset(daysBack: number): string {
  const base = Date.UTC(2026, 10, 11)
  return new Date(base - daysBack * 86400000).toISOString().slice(0, 10)
}

function mapStatus(raw: string): PaymentStatus {
  const s = raw.toLowerCase()
  if (s.includes("success")) return "Success"
  if (s.includes("chargeback")) return "Chargeback"
  if (s.includes("refund")) return "Refunded"
  if (s.includes("view")) return "Viewed"
  if (s.includes("process")) return "Processing"
  if (s.includes("denied")) return "Denied"
  return "Created"
}

  for (let i = 0; i < 72; i++) {
    const client = CLIENTS[i % CLIENTS.length]
    const brand = MOCK_BRANDS[i % MOCK_BRANDS.length]
    const gateway = GATEWAYS[i % GATEWAYS.length]
    const currency = CURRENCIES[i % CURRENCIES.length]
    const rawStatus = STATUSES[i % STATUSES.length]
    const status: PaymentStatus = isOfflineMerchant(gateway)
      ? i % 2 === 0
        ? "Processing"
        : "Success"
      : rawStatus
    const daysBack = i < 44 ? intBetween(rng, 0, 175) : intBetween(rng, 180, 355)
    const issuedAt = makeDateOffset(daysBack)
    const dueDate = makeDateOffset(Math.max(-14, daysBack - 14))

    const lineCount = intBetween(rng, 1, 3)
    const lineItems: InvoiceLineItem[] = []
    for (let l = 0; l < lineCount; l++) {
      lineItems.push({
        id: `li-${i}-${l}`,
        description: LINE_TEMPLATES[(i + l) % LINE_TEMPLATES.length],
        quantity: l === 0 ? 1 : intBetween(rng, 1, 2),
        unitPrice: intBetween(rng, 8, 45) * 100,
      })
    }

    const subtotal = lineItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    )
    const taxRate = currency === "GBP" ? 20 : currency === "CAD" ? 13 : currency === "AED" ? 5 : 0
    const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100
    const discountAmount = i % 4 === 0 ? 250 : 0
    const total = Math.max(200, subtotal + taxAmount - discountAmount)
    const invoiceNumber = `INV-2026-${1001 + i}`
    const invoiceId = `inv-${i + 1}`
    const salesRepId = SALES_IDS[i % SALES_IDS.length]
    const createdBy =
      MOCK_USERS.find((u) => u.id === salesRepId)?.name ?? "Marcus Vance"
    const createdHour = String(intBetween(rng, 8, 19)).padStart(2, "0")
    const createdMin = String(intBetween(rng, 0, 59)).padStart(2, "0")
    const createdAt = `${issuedAt} ${createdHour}:${createdMin}`
    const billingCity = MOCK_CITIES[i % MOCK_CITIES.length]
    const billingStreets = [
      "120 Broadway",
      "450 Lexington Ave",
      "222 Merchandise Mart Plaza",
      "500 West 2nd St",
      "800 5th Ave",
      "100 Montgomery St",
    ]
    const billingSuites = ["Suite 1400", "4th Floor", "Suite 900", "", "Suite 2200", ""]
    const billingZips = ["10005", "EC2N 2DB", "M5J 2H7", "78701", "98104", "94104"]
    const txRef = status !== "Created" ? `TXN-${88200 + i}` : undefined

    invoices.push({
      id: invoiceId,
      invoiceNumber,
      transactionId: txRef,
      clientName: client.name,
      clientEmail: `${client.name.toLowerCase().replace(/\s+/g, ".")}@${client.company
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")}.com`,
      clientCompany: client.company,
      brandId: brand.id,
      brandName: brand.name,
      projectId: `prj-${(i % 44) + 1}`,
      projectName: `${client.company} Digital Rollout`,
      leadId: `lead-${(i % 8) + 1}`,
      gateway,
      saleType: i % 3 === 0 ? "Upsell" : "Sale",
      currency,
      lineItems,
      subtotal,
      taxRate,
      taxAmount,
      discountAmount,
      total,
      status,
      dueDate,
      issuedAt,
      createdAt,
      createdBy,
      paidAt: status === "Success" ? issuedAt : undefined,
      salesRepId,
      billingDetails: !isOfflineMerchant(gateway)
        ? {
            addressLine1: billingStreets[i % billingStreets.length],
            addressLine2: billingSuites[i % billingSuites.length],
            city: billingCity.name,
            state: billingCity.state || "",
            country: billingCity.country,
            zipCode: billingZips[i % billingZips.length],
          }
        : undefined,
      attachments: [
        {
          id: `att-${i}-1`,
          name: `${invoiceNumber}-signed-sow.pdf`,
          size: "420 KB",
          type: "application/pdf",
          uploadedBy: "Elena Rostova",
          uploadedAt: issuedAt,
        },
        ...(isOfflineMerchant(gateway)
          ? [
              {
                id: `att-${i}-2`,
                name: `${gateway.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-proof-${1001 + i}.png`,
                size: "1.1 MB",
                type: "image/png",
                uploadedBy: client.name,
                uploadedAt: issuedAt,
              },
            ]
          : []),
      ],
      notes: "Net-14 milestone invoice. Includes up to 2 revision rounds.",
    })

    if (status !== "Created") {
      const cardBrand = pickFrom(rng, ["Visa", "Mastercard", "Amex"])
      const cardLast4 = String(intBetween(rng, 1024, 9876))
      const events = [
        {
          id: `evt-${i}-1`,
          status: "Created" as PaymentStatus,
          title: "Invoice generated",
          detail: `Issued ${invoiceNumber} for ${client.company}`,
          actor: "Billing Engine",
          timestamp: `${issuedAt} 09:05`,
        },
        {
          id: `evt-${i}-2`,
          status: "Viewed" as PaymentStatus,
          title: "Hosted payment link opened",
          detail: `Client viewed checkout page via ${gateway}`,
          actor: client.name,
          timestamp: `${issuedAt} 11:22`,
        },
      ]

      if (status !== "Viewed") {
        events.push({
          id: `evt-${i}-3`,
          status: "Processing" as PaymentStatus,
          title: `Authorization submitted (${gateway})`,
          detail: isOfflineMerchant(gateway)
            ? `${gateway} proof uploaded for verification`
            : `${cardBrand} ending in ${cardLast4} 3DS verified`,
          actor: gateway,
          timestamp: `${issuedAt} 11:25`,
        })
      }

      if (
        ["Success", "Denied", "Refund Requested", "Refunded", "Chargeback"].includes(
          status
        )
      ) {
        events.push({
          id: `evt-${i}-4`,
          status,
          title:
            status === "Success"
              ? "Settlement captured"
              : status === "Denied"
                ? "Gateway declined card (Do Not Honor)"
                : status === "Refund Requested"
                  ? "Client refund ticket opened"
                  : status === "Refunded"
                    ? "Full refund settled back to card"
                    : "Dispute / chargeback notice received",
          detail:
            status === "Chargeback"
              ? "Evidence pack submitted to gateway risk desk"
              : `Transaction state updated to ${status}`,
          actor: status === "Success" ? gateway : "Marcus Vance",
          timestamp: `${issuedAt} 14:40`,
        })
      }

      transactions.push({
        id: `tx-${i + 1}`,
        txRef: `TXN-${88200 + i}`,
        invoiceId,
        invoiceNumber,
        clientName: client.name,
        brandId: brand.id,
        brandName: brand.name,
        gateway,
        saleType: i % 3 === 0 ? "Upsell" : "Sale",
        source: LEAD_SOURCES[i % LEAD_SOURCES.length],
        currency,
        amount: total,
        amountUsd: toUsd(total, currency),
        status,
        cardLast4: isOfflineMerchant(gateway) ? undefined : cardLast4,
        cardBrand: isOfflineMerchant(gateway) ? undefined : cardBrand,
        createdAt: issuedAt,
        events,
      })
    }
  }

  return {
    id: inv.id,
    invoiceNumber: `INV-${inv.rawId}`,
    clientName: `Lead #${inv.leadRawId}`,
    clientEmail: `billing-${inv.leadRawId}@client.com`,
    clientCompany: brand.name,
    brandId: brand.id,
    brandName: brand.name,
    gateway: mapGateway(inv.paymentMethod),
    currency: "USD",
    lineItems: [
      {
        id: `li-${inv.rawId}`,
        description: `${inv.saleType} Invoice #${inv.rawId}`,
        quantity: 1,
        unitPrice: amount,
      },
    ],
    subtotal: amount,
    taxRate: 0,
    taxAmount: 0,
    discountAmount: 0,
    total: amount,
    status,
    dueDate: inv.dueDate,
    issuedAt: inv.createdAt,
    paidAt: status === "Success" ? inv.createdAt : undefined,
    salesRepId: creator?.id ?? "usr-1",
    attachments: [],
    notes: `${inv.saleType} billing via ${inv.paymentMethod}`,
  }
})

export const MOCK_TRANSACTIONS: Transaction[] = marketingRealData.transactions
  .slice(0, 60)
  .map((t, idx) => {
    const brand =
      MOCK_BRANDS.find((b) => b.id === t.brandId) ??
      MOCK_BRANDS[idx % MOCK_BRANDS.length]
    const invoice = MOCK_INVOICES[idx % MOCK_INVOICES.length]
    const status: PaymentStatus =
      t.saleType === "Chargeback"
        ? "Chargeback"
        : t.status === "Refunded"
          ? "Refunded"
          : "Success"
    const timestamp = `${t.date} 14:30`

    return {
      id: t.id,
      txRef: `TXN-${10000 + idx}`,
      invoiceId: invoice?.id ?? "inv-1",
      invoiceNumber: invoice?.invoiceNumber ?? `INV-${idx + 1001}`,
      clientName: t.clientName,
      brandId: brand.id,
      brandName: brand.name,
      gateway: "Stripe",
      currency: "USD",
      amount: t.amount,
      amountUsd: t.amount,
      status,
      createdAt: timestamp,
      events: [
        {
          id: `evt-${t.id}-1`,
          status,
          title: `Payment ${status}`,
          detail: `${t.saleType} via ${t.source} ($${t.amount.toLocaleString()})`,
          actor: "Payment Gateway",
          timestamp,
        },
      ],
    }
  })
