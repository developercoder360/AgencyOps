"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react"
import { PageHeader } from "@/components/shared"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useStore } from "@/lib/store"
import type { AttendanceStatus } from "@/types"

interface ImportReport {
  fileName: string
  totalRows: number
  importedCount: number
  skippedCount: number
  successRate: number
  errors: string[]
  preview: {
    userName: string
    date: string
    status: AttendanceStatus
    checkIn: string
    checkOut: string
  }[]
}

const VALID_STATUSES: AttendanceStatus[] = [
  "present",
  "late",
  "halfday",
  "absent",
  "leave",
  "holiday",
  "weekend",
]

export default function AttendanceImportPage() {
  const { users, createAttendanceRecord } = useStore()
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = React.useState(false)
  const [report, setReport] = React.useState<ImportReport | null>(null)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)

  const handleDownloadTemplate = () => {
    const sample = [
      "employee_name,date,status,check_in,check_out,notes",
      `${users[0]?.name ?? "Huzaifa"},2026-12-10,present,09:02,18:05,Biometric sync`,
      `${users[1]?.name ?? "Muhammad Danish Jamil"},2026-12-10,late,09:28,18:15,Traffic delay`,
    ].join("\n")
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "attendance_import_template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const processFile = async (file: File) => {
    setErrorMessage(null)
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setErrorMessage("Please upload a .csv file (you can export .xlsx/.xls to CSV).")
      return
    }
    const text = await file.text()
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length < 2) {
      setErrorMessage("The uploaded file contains no data rows.")
      return
    }

    const errors: string[] = []
    const preview: ImportReport["preview"] = []
    let importedCount = 0

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""))
      const [empName, date, rawStatus, checkIn, checkOut, notes] = cols
      if (!empName || !date) {
        errors.push(`Row ${i + 1}: Missing employee name or date`)
        continue
      }
      const matchedUser =
        users.find((u) => u.name.toLowerCase() === empName.toLowerCase()) ??
        users[0]
      const status: AttendanceStatus = VALID_STATUSES.includes(
        rawStatus?.toLowerCase() as AttendanceStatus
      )
        ? (rawStatus.toLowerCase() as AttendanceStatus)
        : "present"

      createAttendanceRecord({
        userId: matchedUser?.id ?? "usr-1",
        userName: matchedUser?.name ?? empName,
        userRole: matchedUser?.role ?? "Designer/Developer",
        department: matchedUser?.department ?? "Operations",
        date,
        status,
        checkIn: checkIn || undefined,
        checkOut: checkOut || undefined,
        workHours: status === "absent" || status === "leave" ? 0 : 8,
        lateMinutes: status === "late" ? 20 : 0,
        shiftName: "Morning Shift",
        notes: notes || "Imported from biometric CSV",
      })
      importedCount++
      if (preview.length < 10) {
        preview.push({
          userName: matchedUser?.name ?? empName,
          date,
          status,
          checkIn: checkIn || "-",
          checkOut: checkOut || "-",
        })
      }
    }

    const totalRows = lines.length - 1
    const successRate =
      totalRows > 0 ? Math.round((importedCount / totalRows) * 100) : 0

    setReport({
      fileName: file.name,
      totalRows,
      importedCount,
      skippedCount: totalRows - importedCount,
      successRate,
      errors,
      preview,
    })
    toast.success(`Imported ${importedCount} attendance records`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Attendance Data"
        description="Upload CSV attendance records exported from your biometric device."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="gap-1.5"
            >
              <Download className="size-3.5" />
              Sample CSV
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/hrm/daily-attendance">View All Logs</Link>
            </Button>
          </div>
        }
      />

      {errorMessage ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Upload Dropzone */}
      <Card>
        <CardContent className="p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              const file = e.dataTransfer.files[0]
              if (file) void processFile(file)
            }}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              dragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-muted/30"
            }`}
          >
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UploadCloud className="size-6" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              Drop your attendance CSV file here, or click to browse
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Columns: employee_name, date (YYYY-MM-DD), status, check_in, check_out, notes
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void processFile(file)
                e.target.value = ""
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Detailed Upload Summary Report */}
      {report ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" />
              <CardTitle className="text-base">
                Upload Summary — {report.fileName}
              </CardTitle>
            </div>
            <Badge
              variant="outline"
              className={
                report.successRate >= 80
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              }
            >
              <CheckCircle2 className="mr-1 size-3" />
              {report.successRate}% Success Rate
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <div className="text-xs text-muted-foreground">Total Rows</div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {report.totalRows}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-emerald-50/40 p-3 dark:bg-emerald-950/20">
                <div className="text-xs text-muted-foreground">Imported</div>
                <div className="mt-1 text-xl font-bold text-emerald-600 tabular-nums">
                  {report.importedCount}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-rose-50/40 p-3 dark:bg-rose-950/20">
                <div className="text-xs text-muted-foreground">Skipped</div>
                <div className="mt-1 text-xl font-bold text-rose-600 tabular-nums">
                  {report.skippedCount}
                </div>
              </div>
            </div>

            {report.preview.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>In</TableHead>
                    <TableHead>Out</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.preview.map((row, idx) => (
                    <TableRow key={`${row.userName}-${idx}`}>
                      <TableCell className="font-medium text-xs">
                        {row.userName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.date}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[11px] capitalize">
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.checkIn}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.checkOut}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
