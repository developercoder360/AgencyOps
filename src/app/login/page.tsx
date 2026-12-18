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
          className="h-10 w-full rounded-lg text-sm font-medium text-white transition-all duration-200"
        >
          Sign in
        </Button>

      </form>

    </AuthSplitShell>
  )
}
