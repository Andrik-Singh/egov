"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Phone, Mail, AlertCircle } from "lucide-react";
import { useTranslations } from "@/components/providers/translation-provider";
import { FormField } from "@/components/shared/form-field";
import { FormError } from "@/components/shared/form-error";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth/auth-client";
import { useToast } from "@/components/ui/use-toast";

export function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslations();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState<"email" | "phone">("email");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = React.useState(3);

  const nextPath = searchParams.get("next") || "/";

  // Normalize Nepal phone: 98XXXXXXXX -> +97798XXXXXXXX
  const normalizePhone = (input: string): string => {
    const digits = input.replace(/\D/g, "");
    if (digits.startsWith("977")) return "+" + digits;
    if (digits.startsWith("98") && digits.length === 10) return "+977" + digits;
    if (
      digits.length === 10 &&
      (digits.startsWith("97") ||
        digits.startsWith("96") ||
        digits.startsWith("98"))
    )
      return "+977" + digits;
    return input;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(undefined);

    try {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) {
        setError(error.message || t("errors.unauthorized"));
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(t("errors.unauthorized"));
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async () => {
    const normalized = normalizePhone(phone);
    if (!normalized.match(/^\+9779[678]\d{8}$/)) {
      setError(t("validation.phone"));
      return;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      const { error } = await authClient.phoneNumber.sendOtp({
        phoneNumber: normalized,
      });
      if (error) {
        setError(error.message || t("errors.serverError"));
        return;
      }
      setOtpSent(true);
      setResendCooldown(60);
      setAttemptsRemaining(3);
      toast({ title: t("auth.otpSent"), description: t("auth.otpSentDesc") });
    } catch (err) {
      setError(t("errors.serverError"));
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizePhone(phone);

    setIsLoading(true);
    setError(undefined);

    try {
      const { error, data } = await authClient.phoneNumber.verify({
        phoneNumber: normalized,
        code: otp,
      });
      if (error) {
        const remaining = attemptsRemaining - 1;
        setAttemptsRemaining(Math.max(0, remaining));
        if (remaining <= 0) {
          setError(t("auth.otpMaxAttempts"));
        } else {
          setError(t("auth.otpInvalid"));
        }
        return;
      }
      // Success - data contains user/session
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(t("errors.serverError"));
    } finally {
      setIsLoading(false);
    }
  };

  // Resend cooldown timer
  React.useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setInterval(() => {
        setResendCooldown((c) => {
          if (c <= 1) return 0;
          return c - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [resendCooldown]);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold font-heading">
            {t("auth.signIn")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("auth.findAccount")}
          </p>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as "email" | "phone");
            setError(undefined);
            setOtpSent(false);
            setOtp("");
            setAttemptsRemaining(3);
            setResendCooldown(0);
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email" className="gap-1.5">
              <Mail className="h-4 w-4" />
              {t("auth.email")}
            </TabsTrigger>
            <TabsTrigger value="phone" className="gap-1.5">
              <Phone className="h-4 w-4" />
              {t("auth.phoneNumber")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="email" className="space-y-4">
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <FormField
                label={t("auth.email")}
                error={activeTab === "email" ? error : undefined}
                required
              >
                <Input
                  id="email"
                  type="email"
                  placeholder={t("auth.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  autoComplete="email"
                />
              </FormField>
              <FormField
                label={t("auth.password")}
                error={activeTab === "email" ? error : undefined}
                required
              >
                <Input
                  id="password"
                  type="password"
                  placeholder={t("auth.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  autoComplete="current-password"
                />
              </FormField>
              {activeTab === "email" && error && <FormError message={error} />}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("common.loading")}
                  </>
                ) : (
                  t("auth.signIn")
                )}
              </Button>
            </form>
            <div className="text-center text-sm">
              <a
                href="/forgot-password"
                className="text-primary underline underline-offset-4 hover:no-underline"
              >
                {t("auth.forgotPassword")}
              </a>
            </div>
          </TabsContent>

          <TabsContent value="phone" className="space-y-4">
            {!otpSent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendOtp();
                }}
                className="space-y-4"
              >
                <FormField label={t("auth.phoneNumber")} error={error} required>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+977 98XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    disabled={isLoading}
                    autoComplete="tel"
                  />
                </FormField>
                {error && <FormError message={error} />}
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("common.loading")}
                    </>
                  ) : (
                    t("auth.sendOtp")
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="text-center text-sm text-muted-foreground">
                  {t("auth.otpSentTo")}{" "}
                  <span className="font-medium">{normalizePhone(phone)}</span>
                </div>
                <form onSubmit={verifyOtp} className="space-y-4">
                  <FormField label={t("auth.otp")} error={error} required>
                    <Input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder={t("auth.otpPlaceholder")}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="one-time-code"
                      className="text-center text-2xl tracking-widest"
                    />
                  </FormField>
                  {error && <FormError message={error} />}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t("common.loading")}
                      </>
                    ) : (
                      t("auth.verifyOtp")
                    )}
                  </Button>
                </form>
                <div className="text-center text-sm text-muted-foreground">
                  {resendCooldown > 0 ? (
                    <span>
                      {t("auth.resendIn")} {resendCooldown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp("");
                      }}
                      className="text-primary underline underline-offset-4 hover:no-underline"
                    >
                      {t("auth.resendOtp")}
                    </button>
                  )}
                  <p className="mt-2">
                    {t("auth.attemptsRemaining")} {attemptsRemaining}
                  </p>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <LoginPageContent />
    </React.Suspense>
  );
}
