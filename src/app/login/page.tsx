"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Lock, Mail } from "lucide-react"
import { AuthSplitShell } from "@/components/auth/auth-split-shell"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const loginSchema = z.object({
  email: z.string().email("Enter a valid internal staff email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

export default function LoginPage() {
  const router = useRouter()
  const [remember, setRemember] = React.useState(false)

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "marcus.vance@iotadigitalsolutions.com",
      password: "••••••••••••",
    },
  })

  function onSubmit() {
    toast.success("Credentials verified — proceeding to 2FA verification")
    router.push("/two-factor-authentication")
  }

  function handleSocialClick(provider: string) {
    toast.info(`${provider} SSO is simulated in this prototype — signing in to 2FA`)
    router.push("/two-factor-authentication")
  }

  return (
    <AuthSplitShell>
      <h1 className="mt-8 text-2xl font-bold tracking-tight text-foreground">
        Sign in
      </h1>

      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="login-email"
            className="text-xs font-semibold text-foreground"
          >
            Email Address
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              placeholder="name@iotadigitalsolutions.com"
              className="h-10 rounded-lg border-border/70 bg-background pl-9 text-sm shadow-xs transition-all duration-200"
              {...form.register("email")}
            />
          </div>
          {form.formState.errors.email ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="login-pass"
            className="text-xs font-semibold text-foreground"
          >
            Password
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-pass"
              type="password"
              placeholder="••••••••"
              className="h-10 rounded-lg border-border/70 bg-background pl-9 text-sm shadow-xs transition-all duration-200"
              {...form.register("password")}
            />
          </div>
          {form.formState.errors.password ? (
            <p className="text-xs text-destructive">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-medium text-foreground">
          <Checkbox
            checked={remember}
            onCheckedChange={(v) => setRemember(!!v)}
            className="rounded-[3px]"
          />
          <span>Remember me</span>
        </label>

        <Button
          type="submit"
          className="h-10 w-full rounded-lg bg-[#0062CB] text-sm font-medium text-white transition-all duration-200 hover:bg-[#004FA3] active:scale-[0.99]"
        >
          Sign in
        </Button>
      </form>

      {/* Helper Links (2 stacked lines, left-aligned) */}
      <div className="mt-4 space-y-1 text-xs text-muted-foreground">
        <p>
          Previewing workspace?{" "}
          <Link
            href="/dashboard"
            className="font-semibold text-foreground transition-colors hover:text-primary"
          >
            Skip to Dashboard
          </Link>
        </p>
        <p>
          <Link
            href="/two-factor-authentication"
            className="font-semibold text-foreground transition-colors hover:text-primary"
          >
            Two-factor authentication
          </Link>
        </p>
      </div>

      {/* Circular Social / SSO Buttons */}
      <div className="mt-6 flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => handleSocialClick("Google")}
          aria-label="Sign in with Google"
          className="flex size-10 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => handleSocialClick("GitHub")}
          aria-label="Sign in with GitHub"
          className="flex size-10 items-center justify-center rounded-full border border-border/60 bg-background text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-4.5"
            aria-hidden="true"
          >
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => handleSocialClick("Facebook")}
          aria-label="Sign in with Facebook"
          className="flex size-10 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="#1877F2" />
            <path
              fill="#FFFFFF"
              d="M15.12 12.92l.43-2.79h-2.68V8.32c0-.76.37-1.51 1.57-1.51h1.22V4.43s-1.11-.19-2.16-.19c-2.21 0-3.65 1.34-3.65 3.76v2.13H7.4v2.79h2.45v6.75c.49.08 1 .12 1.51.12.52 0 1.02-.04 1.51-.12v-6.75h2.25Z"
            />
          </svg>
        </button>
      </div>
    </AuthSplitShell>
  )
}
