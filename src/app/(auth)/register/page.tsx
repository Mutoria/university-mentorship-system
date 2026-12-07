"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { GraduationCap, User, Mail, Lock, Building2 } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();
  const roleParam = params.get("role");
  const [role, setRole] = useState(
    roleParam === "mentor" || roleParam === "company" ? roleParam : "student"
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "");
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const department = String(form.get("department") ?? "");
    const companyName = String(form.get("companyName") ?? "");
    const registrationNumber = String(form.get("registrationNumber") ?? "").trim().toUpperCase();
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) nextErrors.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = "Enter a valid email address";
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters";
    if (role === "company" && companyName.trim().length < 2) {
      nextErrors.companyName = "Enter your company name";
    }

    if (role === "student" && !/^[A-Z]\d{3}-\d{2}-\d{4}\/\d{4}$/.test(registrationNumber)) {
      nextErrors.registrationNumber = "Format: C025-01-0121/2023";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role, department, companyName, registrationNumber }),
    });
    setIsLoading(false);

    if (res.ok) {
      showToast("Account created! Please log in.", "success");
      router.push("/login");
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error ?? "Something went wrong", "error");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background dark:bg-navy px-4 py-16">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-heading text-base font-bold text-charcoal dark:text-white">
              MentorHub
            </span>
          </Link>
          <h1 className="mt-6 font-heading text-2xl font-bold text-charcoal dark:text-white">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate">
            Join as a {role} in under a minute.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 space-y-4 rounded-xl2 border border-slate-border dark:border-white/10 bg-surface dark:bg-navy-light p-6 shadow-card sm:p-8"
        >
          <Select
            name="role"
            label="I am joining as a"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { label: "Student", value: "student" },
              { label: "Mentor", value: "mentor" },
              { label: "Company", value: "company" },
            ]}
          />
          <Input
            name="name"
            label={role === "company" ? "Your full name (contact person)" : "Full name"}
            placeholder="Jane Wanjiku"
            icon={<User className="h-4 w-4" />}
            error={errors.name}
            autoComplete="name"
          />
          {role === "company" && (
            <Input
              name="companyName"
              label="Company name"
              placeholder="e.g. Safaricom PLC"
              icon={<Building2 className="h-4 w-4" />}
              error={errors.companyName}
            />
          )}
          <Input
            name="email"
            type="email"
            label="Email address"
            placeholder="you@university.edu"
            icon={<Mail className="h-4 w-4" />}
            error={errors.email}
            autoComplete="email"
          />
          <Input
            name="password"
            type="password"
            label="Password"
            placeholder="At least 8 characters"
            icon={<Lock className="h-4 w-4" />}
            error={errors.password}
            autoComplete="new-password"
          />
          {role === "student" && (
            <Input
              name="registrationNumber"
              label="Registration number"
              placeholder="C025-01-0121/2023"
              error={errors.registrationNumber}
            />
          )}
          {role !== "company" && (
            <Input
              name="department"
              label="Department"
              placeholder="e.g. Computer Science"
              icon={<Building2 className="h-4 w-4" />}
            />
          )}

          <Button type="submit" className="w-full" isLoading={isLoading}>
            Create account
          </Button>

          <p className="text-center text-xs text-slate">
            By signing up you agree to the Terms of Use and Privacy Policy.
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-slate">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-indigo hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
