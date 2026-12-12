"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { GraduationCap, User, Mail, Lock, Building2, Phone } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { INSTITUTIONS, COURSES, YEARS } from "@/lib/institutions";

const REG_NO = /^[A-Z0-9][A-Z0-9/.-]{4,24}$/;
const textareaClass =
  "w-full rounded-xl border border-slate-border bg-surface dark:bg-navy-light dark:border-white/10 px-3.5 py-2.5 text-sm text-charcoal dark:text-white placeholder:text-slate/70 focus:outline-none focus:ring-2 focus:ring-indigo";
const sectionClass =
  "border-t border-slate-border dark:border-white/10 pt-4 font-heading text-sm font-semibold text-charcoal dark:text-white";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();
  const roleParam = params.get("role");
  const [role, setRole] = useState(
    roleParam === "mentor" || roleParam === "company" ? roleParam : "student"
  );
  const [course, setCourse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "").trim();
    const values = {
      name: get("name"),
      email: get("email"),
      password: String(form.get("password") ?? ""),
      role,
      department: get("department"),
      companyName: get("companyName"),
      registrationNumber: get("registrationNumber").toUpperCase(),
      institution: get("institution"),
      course,
      courseOther: get("courseOther"),
      yearOfStudy: get("yearOfStudy"),
      phone: get("phone"),
      headline: get("headline"),
      skills: get("skills"),
      summary: get("summary"),
      experienceRole: get("experienceRole"),
      experienceCompany: get("experienceCompany"),
      experienceYears: get("experienceYears"),
    };

    const next: Record<string, string> = {};
    if (values.name.length < 2) next.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = "Enter a valid email address";
    if (values.password.length < 8) next.password = "Password must be at least 8 characters";
    if (role === "company" && values.companyName.length < 2) {
      next.companyName = "Enter your company name";
    }
    if (role === "student") {
      if (!REG_NO.test(values.registrationNumber)) {
        next.registrationNumber = "Enter your registration number, e.g. C025-01-0121/2023";
      }
      if (!values.institution) next.institution = "Choose your institution";
      if (!course) next.course = "Choose your course";
      if (course === "Other" && values.courseOther.length < 3) {
        next.courseOther = "Enter your course";
      }
      if (!values.yearOfStudy) next.yearOfStudy = "Choose your year of study";
      if (!values.skills) next.skills = "Add at least one skill";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setIsLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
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
      <div className="w-full max-w-xl animate-fade-in">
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
            {role === "student"
              ? "Register and your CV is created at the same time."
              : `Join as a ${role} in under a minute.`}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 space-y-4 rounded-xl2 border border-slate-border dark:border-white/10 bg-surface dark:bg-navy-light p-6 shadow-card sm:p-8"
        >
          <Select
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

          {role === "mentor" && (
            <Input
              name="department"
              label="Department"
              placeholder="e.g. School of Computing"
              icon={<Building2 className="h-4 w-4" />}
            />
          )}

          {role === "student" && (
            <>
              <h2 className={sectionClass}>Academic details</h2>
              <Input
                name="registrationNumber"
                label="Registration number"
                placeholder="C025-01-0121/2023"
                error={errors.registrationNumber}
              />
              <Select
                name="institution"
                label="Institution"
                placeholder="Select your institution"
                defaultValue=""
                error={errors.institution}
                options={INSTITUTIONS.map((i) => ({ label: i, value: i }))}
              />
              <Select
                label="Course"
                placeholder="Select your course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                error={errors.course}
                options={[
                  ...COURSES.map((c) => ({ label: c, value: c })),
                  { label: "Other (type your course)", value: "Other" },
                ]}
              />
              {course === "Other" && (
                <Input
                  name="courseOther"
                  label="Your course"
                  placeholder="e.g. Bachelor of Education (Science)"
                  error={errors.courseOther}
                />
              )}
              <Select
                name="yearOfStudy"
                label="Year of study"
                placeholder="Select your year"
                defaultValue=""
                error={errors.yearOfStudy}
                options={YEARS.map((y) => ({ label: y, value: y }))}
              />

              <h2 className={sectionClass}>Your CV</h2>
              <Input
                name="phone"
                label="Phone"
                placeholder="0700 000 000"
                icon={<Phone className="h-4 w-4" />}
              />
              <Input
                name="headline"
                label="Headline (optional)"
                placeholder="e.g. Computer Science student interested in data"
              />
              <Input
                name="skills"
                label="Skills (comma-separated)"
                placeholder="Python, Excel, Communication"
                error={errors.skills}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-charcoal dark:text-white">
                  Professional summary (optional)
                </label>
                <textarea
                  name="summary"
                  rows={3}
                  placeholder="A few lines about you and what you are looking for"
                  className={textareaClass}
                />
              </div>
              <p className="text-xs font-medium text-slate">
                Experience (optional): internship, part-time work or volunteering
              </p>
              <Input name="experienceRole" label="Role" />
              <Input name="experienceCompany" label="Organisation" />
              <Input name="experienceYears" label="Years" placeholder="e.g. 2025" />
            </>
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
