import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { INSTITUTIONS, COURSES, YEARS } from "@/lib/institutions";

const colors = ["bg-indigo", "bg-teal", "bg-gold", "bg-navy"];
const REG_NO = /^[A-Z0-9][A-Z0-9\/.-]{4,24}$/;
const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const bad = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

async function handle(request: Request) {
  const body = await request.json().catch(() => null);
  const name = clean(body?.name, 100);
  const email = clean(body?.email, 150).toLowerCase();
  const password = String(body?.password ?? "");
  const role = String(body?.role ?? "").toUpperCase();
  const department = clean(body?.department, 100);
  const companyName = clean(body?.companyName, 120);
  const regNo = clean(body?.registrationNumber, 30).toUpperCase();

  const institution = clean(body?.institution, 120);
  const courseChoice = clean(body?.course, 120);
  const course = courseChoice === "Other" ? clean(body?.courseOther, 120) : courseChoice;
  const yearOfStudy = clean(body?.yearOfStudy, 20);
  const phone = clean(body?.phone, 30);
  const summary = clean(body?.summary, 1000);
  const headline = clean(body?.headline, 120) || `${course} student, ${yearOfStudy}`;
  const skills = String(body?.skills ?? "")
    .split(",")
    .map((s) => s.trim().slice(0, 50))
    .filter(Boolean)
    .slice(0, 30);
  const expRole = clean(body?.experienceRole, 120);
  const expCompany = clean(body?.experienceCompany, 120);
  const expYears = clean(body?.experienceYears, 40);

  if (name.length < 2) return bad("Enter your full name");
  if (!/^\S+@\S+\.\S+$/.test(email)) return bad("Enter a valid email");
  if (password.length < 8) return bad("Password must be at least 8 characters");
  if (role !== "STUDENT" && role !== "MENTOR" && role !== "COMPANY") {
    return bad("Invalid role");
  }
  if (role === "COMPANY" && companyName.length < 2) {
    return bad("Enter your company name");
  }

  if (role === "STUDENT") {
    if (!REG_NO.test(regNo)) return bad("Enter a valid registration number");
    if (!INSTITUTIONS.includes(institution)) return bad("Choose your institution");
    if (courseChoice !== "Other" && !COURSES.includes(courseChoice)) {
      return bad("Choose your course");
    }
    if (course.length < 3) return bad("Enter your course");
    if (!YEARS.includes(yearOfStudy)) return bad("Choose your year of study");
    if (skills.length === 0) return bad("Add at least one skill for your CV");

    const regTaken = await prisma.studentProfile.findUnique({ where: { id: regNo } });
    if (regTaken) return bad("This registration number is already registered", 409);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return bad("An account with this email already exists", 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const initials = (role === "COMPANY" ? companyName : name)
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];
  const dept = department || "General";

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      avatarInitials: initials || "U",
      avatarColor,
      ...(role === "STUDENT"
        ? {
            studentProfile: {
              create: {
                id: regNo,
                institution,
                department: course,
                yearOfStudy,
                bio: summary,
                interests: skills,
                cv: {
                  create: {
                    phone,
                    headline,
                    summary,
                    skills,
                    education: [
                      { school: institution, qualification: course, years: yearOfStudy },
                    ],
                    experience:
                      expRole || expCompany
                        ? [{ role: expRole, company: expCompany, years: expYears, details: "" }]
                        : [],
                  },
                },
              },
            },
          }
        : role === "MENTOR"
        ? {
            mentorProfile: {
              create: { title: "Mentor", department: dept, verified: false },
            },
          }
        : {
            companyProfile: {
              create: { companyName, verified: false },
            },
          }),
    },
  });

  return NextResponse.json({ success: true });
}

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch (error) {
    console.error("Registration failed:", error);
    const code = (error as { code?: string })?.code ?? "";
    if (["P1001", "P1002", "P1008", "P1017"].includes(code)) {
      return NextResponse.json(
        { error: "The database is not responding. Wait a few seconds and try again." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Registration failed (" + (code || "server error") + "). Check the terminal." },
      { status: 500 }
    );
  }
}
