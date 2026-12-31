"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  full_name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain uppercase letter")
    .regex(/[0-9]/, "Must contain a number"),
  role: z.enum(["founder", "investor"]),
});

type FormData = z.infer<typeof schema>;

const ROLE_BENEFITS: Record<FormData["role"], { perks: string[] }> = {
  founder: {
    perks: [
      "AI-powered pitch analysis",
      "Investor matching algorithm",
      "Expert reviewer feedback",
      "Startup Health Score™",
    ],
  },
  investor: {
    perks: [
      "Curated, pre-screened deal flow",
      "AI compatibility matching",
      "Private deal rooms & CRM",
      "KYC-verified network",
    ],
  },
};

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get("role") === "investor" ? "investor" : "founder";
  const [showPassword, setShowPassword] = useState(false);
  const [signupError, setSignupError] = useState("");
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: defaultRole },
  });

  const role = useWatch({ control, name: "role" });
  const roleInfo = ROLE_BENEFITS[role];

  async function onSubmit(data: FormData) {
    setSignupError("");
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: { full_name: data.full_name, role: data.role },
          emailRedirectTo: `${window.location.origin}/api/auth/callback`,
        },
      });
      if (error) {
        setSignupError(error.message);
      } else if (authData.session) {
        window.location.replace("/dashboard");
      } else {
        router.replace("/login?confirmed=pending");
      }
    } catch {
      setSignupError("The account service could not be reached. Please try again.");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Choose a workspace for fundraising or investing.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {signupError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{signupError}</p>}
        {/* Role selection */}
        <div className="space-y-2">
          <Label className="text-sm">I want to...</Label>
          <RadioGroup
            value={role}
            onValueChange={(value) => {
              if (value === "founder" || value === "investor") setValue("role", value);
            }}
            className="grid grid-cols-2 gap-3"
          >
            {[
              { value: "founder", label: "Raise Funding", sublabel: "I have a startup" },
              { value: "investor", label: "Invest", sublabel: "I look for deals" },
            ].map((option) => (
              <div key={option.value}>
                <RadioGroupItem value={option.value} id={option.value} className="sr-only" />
                <Label
                  htmlFor={option.value}
                  className={`flex flex-col cursor-pointer rounded-xl border-2 p-3.5 transition-all ${
                    role === option.value
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="font-semibold text-sm">{option.label}</span>
                  <span className="text-muted-foreground text-xs mt-0.5">{option.sublabel}</span>
                </Label>
              </div>
            ))}
          </RadioGroup>

          {/* Role perks */}
          <div className="rounded-xl border border-border bg-accent p-3">
            <p className="text-xs font-semibold mb-2 text-foreground">What you&apos;ll get:</p>
            <div className="space-y-1">
              {roleInfo.perks.map((perk) => (
                <div key={perk} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                  {perk}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="full_name" className="text-sm">Full Name</Label>
          <Input id="full_name" placeholder="Your full name" autoComplete="name" {...register("full_name")} />
          {errors.full_name && <p className="text-destructive text-xs">{errors.full_name.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm">Email Address</Label>
          <Input id="email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
          {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              autoComplete="new-password"
              {...register("password")}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="text-destructive text-xs">{errors.password.message}</p>}
        </div>

        <Button type="submit" className="w-full h-11 font-semibold" disabled={isSubmitting}>
          {isSubmitting ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating account…</>
          ) : (
            <>Create Free Account</>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
      </p>

      <p className="text-center text-[11px] text-muted-foreground">
        By signing up you agree to our{" "}
        <Link href="/terms" className="underline hover:text-foreground">Terms</Link> &amp;{" "}
        <Link href="/privacy" className="underline hover:text-foreground">Privacy Policy</Link>.
        No credit card required.
      </p>
    </div>
  );
}
