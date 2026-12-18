import * as React from "react"
import Image from "next/image"

const TEAM_AVATARS = [
  { initials: "MV", bg: "bg-[#0062CB]" },
  { initials: "AC", bg: "bg-emerald-600" },
  { initials: "TA", bg: "bg-amber-600" },
]

interface AuthSplitShellProps {
  children: React.ReactNode
}

export function AuthSplitShell({ children }: AuthSplitShellProps) {
  return (
    <div className="relative grid min-h-dvh grid-cols-1 overflow-hidden bg-muted/40 lg:grid-cols-2">
      {/* Subtle diagonal background lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 right-[18%] h-[520px] w-px rotate-[38deg] bg-border/60" />
        <div className="absolute -top-12 right-[10%] h-[420px] w-px rotate-[38deg] bg-border/40" />
      </div>

      {/* Left Column: Open Form Stack */}
      <div className="relative z-10 flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[320px] animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
          {/* Official IOTA Digital Logo Lockup */}
          <div className="inline-flex items-center">
            <Image
              src="/images/iota/logo-dark.png"
              alt="Iota Digital"
              width={168}
              height={30}
              priority
              className="h-7 w-auto transition-transform duration-300 hover:scale-[1.02] dark:hidden"
            />
            <Image
              src="/images/iota/logo-light.png"
              alt="Iota Digital"
              width={168}
              height={30}
              priority
              className="hidden h-7 w-auto transition-transform duration-300 hover:scale-[1.02] dark:block"
            />
          </div>

          {children}
        </div>
      </div>

      {/* Right Column: Inset Iota Digital Brand Card */}
      <div className="relative z-10 hidden p-5 lg:flex lg:items-stretch">
        <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#003166] via-[#001F44] to-[#000E22] p-10 text-white shadow-xl animate-in fade-in slide-in-from-right-4 zoom-in-[0.98] duration-700 fill-mode-both">
          {/* Subtle diagonal light streaks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-12 h-[420px] w-28 rotate-[42deg] bg-gradient-to-b from-[#0062CB]/35 via-white/10 to-transparent blur-sm transition-opacity duration-700"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-16 h-[380px] w-10 rotate-[42deg] bg-gradient-to-b from-white/15 to-transparent blur-[2px] transition-opacity duration-700"
          />

          {/* Top Hero: Official IOTA Digital Emblem / Logo */}
          <div className="relative flex flex-1 items-center justify-center py-4 animate-in fade-in zoom-in-95 duration-700 delay-150 fill-mode-both">
            <div className="flex flex-col items-center gap-5 transition-transform duration-500 ease-out hover:scale-[1.03]">
              <svg
                viewBox="0 0 240 200"
                className="h-36 w-44 opacity-95 drop-shadow-2xl"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="iotaLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0062CB" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#003166" stopOpacity="0.98" />
                  </linearGradient>
                  <linearGradient id="iotaRight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1F64C9" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#001D3D" stopOpacity="0.96" />
                  </linearGradient>
                  <linearGradient id="iotaStemL" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0062CB" stopOpacity="0.75" />
                    <stop offset="100%" stopColor="#003166" stopOpacity="0.95" />
                  </linearGradient>
                  <linearGradient id="iotaStemR" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2E66C7" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#002855" stopOpacity="0.95" />
                  </linearGradient>
                </defs>
                <polygon points="66,24 120,24 120,52 78,52" fill="url(#iotaLeft)" />
                <polygon points="120,24 174,24 162,52 120,52" fill="url(#iotaRight)" />
                <polygon points="100,52 120,52 120,148 100,148" fill="url(#iotaStemL)" />
                <polygon points="120,52 140,52 140,148 120,148" fill="url(#iotaStemR)" />
                <polygon points="78,148 120,148 120,176 66,176" fill="url(#iotaLeft)" />
                <polygon points="120,148 162,148 174,176 120,176" fill="url(#iotaRight)" />
                <polygon points="120,86 132,100 120,114 108,100" fill="#60A5FA" fillOpacity="0.45" />
              </svg>
              <Image
                src="/images/iota/logo-light.png"
                alt="Iota Digital"
                width={200}
                height={36}
                className="h-8 w-auto opacity-95"
              />
            </div>
          </div>

          {/* Middle Copy + Bottom Notched Feature Card */}
          <div className="relative z-10 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-700 delay-200 fill-mode-both">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-blue-200/80">
                Iota Digital
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Welcome to Iota Digital
              </h2>
              <p className="max-w-md text-xs leading-relaxed text-white/75">
                Iota Digital helps teams manage brands, leads, projects, tasks,
                and HRM operations in one unified workspace.
              </p>
              <p className="text-xs font-medium text-white/85">
                Streamline delivery, QA reviews, and client operations today
              </p>
            </div>

            {/* Bottom Callout Card with Top-Right Notched Cutout */}
            <div className="relative">
              <div className="relative rounded-2xl bg-white/10 p-6 backdrop-blur-md transition-transform duration-300 ease-out hover:-translate-y-0.5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 right-0 h-10 w-28 rounded-bl-2xl bg-[#001128]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 right-28 size-4 rounded-tr-xl bg-white/10"
                />

                <h3 className="max-w-[260px] text-lg font-semibold leading-snug tracking-tight text-white">
                  Manage your projects and team in one place
                </h3>
                <p className="mt-2.5 max-w-[300px] text-xs leading-relaxed text-white/75">
                  Track deliverables, client briefs, invoices, and daily
                  attendance across all your agency brands.
                </p>

                {/* Avatar Stack anchored bottom-right */}
                <div className="mt-4 flex justify-end">
                  <div className="flex items-center -space-x-2">
                    {TEAM_AVATARS.map((member) => (
                      <span
                        key={member.initials}
                        className={`flex size-7 items-center justify-center rounded-full border-2 border-[#00234A] text-[10px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 ${member.bg}`}
                      >
                        {member.initials}
                      </span>
                    ))}
                    <span className="flex size-7 items-center justify-center rounded-full border-2 border-[#00234A] bg-[#001733] text-[10px] font-semibold text-white">
                      +12
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
