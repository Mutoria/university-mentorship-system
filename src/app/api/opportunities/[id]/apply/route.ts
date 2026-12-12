import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { scoreApplicant, SHORTLIST_THRESHOLD } from "@/lib/matching";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const coverNote = String(body?.coverNote ?? "").trim().slice(0, 1000);

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    include: { cv: true, portfolio: { select: { id: true } } },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const skills =
    profile.cv && profile.cv.skills.length > 0 ? profile.cv.skills : profile.interests;
  if (skills.length === 0) {
    return NextResponse.json(
      { error: "Add your skills on the My CV page before applying" },
      { status: 400 }
    );
  }

  const opening = await prisma.opportunity.findFirst({
    where: {
      id,
      type: "MENTORSHIP",
      active: true,
      deadline: { gt: new Date() },
      poster: { mentorProfile: { is: { verified: true } } },
    },
  });
  if (!opening) {
    return NextResponse.json({ error: "This opening is no longer available" }, { status: 404 });
  }

  const existing = await prisma.application.findUnique({
    where: { opportunityId_studentId: { opportunityId: id, studentId: profile.id } },
  });
  if (existing) {
    return NextResponse.json({ error: "You have already applied for this opening" }, { status: 409 });
  }

  const experienceCount = Array.isArray(profile.cv?.experience)
    ? profile.cv.experience.length
    : 0;
  const { score } = scoreApplicant(
    opening.requiredSkills,
    skills,
    profile.portfolio.length,
    experienceCount
  );

  const status = score >= SHORTLIST_THRESHOLD ? "SHORTLISTED" : "NOT_SELECTED";

  const application = await prisma.application.create({
    data: {
      opportunityId: id,
      studentId: profile.id,
      matchScore: score,
      coverNote,
      status,
    },
  });

  await prisma.notification.create({
    data: {
      userId: opening.posterId,
      title: "New application",
      message: `${session.user.name} applied for ${opening.title}.`,
    },
  });

  await prisma.notification.create({
    data: {
      userId: session.user.id,
      title: status === "SHORTLISTED" ? "You have been shortlisted" : "Application update",
      message: status === "SHORTLISTED" ? "You were shortlisted for " + opening.title + "." : "You were not selected for " + opening.title + ".",
    },
  });

  return NextResponse.json(application);
}
