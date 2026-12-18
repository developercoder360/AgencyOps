"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react"
import { AuthSplitShell } from "@/components/auth/auth-split-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your app"),
})

const recoverySchema = z.object({
  recoveryCode: z.string().min(8, "Enter a valid backup recovery code"),
})

export default function TwoFactorAuthenticationPage() {
  const router = useRouter()

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: "482910" },
  })

  const recoveryForm = useForm<z.infer<typeof recoverySchema>>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { recoveryCode: "" },
  })

  function onVerifyOtp() {
    toast.success("2FA verified — welcome back to Iota Digital Solutions")
    router.push("/dashboard")
  }

  function onVerifyRecovery() {
    toast.success("Recovery code accepted — signed in")
    router.push("/dashboard")
  }

  return (
    <AuthSplitShell>
      <h1 className="mt-8 text-2xl font-bold tracking-tight text-foreground">
        Two-factor verification
      </h1>

      <Tabs defaultValue="totp" className="mt-6">
        <TabsList className="grid w-full grid-cols-2 rounded-lg bg-muted p-1">
          <TabsTrigger value="totp" className="rounded-md text-xs">
            Authenticator
          </TabsTrigger>
          <TabsTrigger value="recovery" className="rounded-md text-xs">
            Recovery code
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="totp"
          className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          <form
            onSubmit={otpForm.handleSubmit(onVerifyOtp)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="otp-input"
                className="text-xs font-semibold text-foreground"
              >
                6-Digit Code
              </Label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="otp-input"
                  maxLength={6}
                  placeholder="482910"
                  className="h-10 rounded-lg border-border/70 bg-background pl-9 font-mono text-sm tracking-[0.25em] shadow-xs"
                  {...otpForm.register("code")}
                />
              </div>
              {otpForm.formState.errors.code ? (
                <p className="text-xs text-destructive">
                  {otpForm.formState.errors.code.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#0062CB] text-sm font-medium text-white transition-all duration-200 hover:bg-[#004FA3] active:scale-[0.99]"
            >
              Verify & Continue
            </Button>
          </form>
        </TabsContent>

        <TabsContent
          value="recovery"
          className="mt-5 animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          <form
            onSubmit={recoveryForm.handleSubmit(onVerifyRecovery)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="rec-input"
                className="text-xs font-semibold text-foreground"
              >
                Backup Recovery Code
              </Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="rec-input"
                  placeholder="AGY-9482-KL7P"
                  className="h-10 rounded-lg border-border/70 bg-background pl-9 font-mono text-sm shadow-xs"
                  {...recoveryForm.register("recoveryCode")}
                />
              </div>
              {recoveryForm.formState.errors.recoveryCode ? (
                <p className="text-xs text-destructive">
                  {recoveryForm.formState.errors.recoveryCode.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#0062CB] text-sm font-medium text-white transition-all duration-200 hover:bg-[#004FA3] active:scale-[0.99]"
            >
              Sign in with Recovery Code
            </Button>
          </form>
        </TabsContent>
      </Tabs>

      {/* Helper Links (2 stacked lines, left-aligned) */}
      <div className="mt-4 space-y-1 text-xs text-muted-foreground">
        <p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-semibold text-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back to Sign in
          </Link>
        </p>
        <p>
          Manage authenticator?{" "}
          <Link
            href="/settings/security"
            className="font-semibold text-foreground transition-colors hover:text-primary"
          >
            2FA Settings
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  )
}
