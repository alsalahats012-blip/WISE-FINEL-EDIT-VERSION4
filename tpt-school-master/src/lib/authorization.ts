import "server-only";

import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";

export async function hasStudentScope(
  user: SessionUser,
  studentId: string,
): Promise<boolean> {
  if (user.role === "admin") return true;

  if (user.role === "student") {
    return !!(await db.student.findFirst({
      where: { id: studentId, userId: user.id },
      select: { id: true },
    }));
  }

  if (user.role === "parent") {
    return !!(await db.studentParent.findFirst({
      where: { studentId, parent: { userId: user.id } },
      select: { studentId: true },
    }));
  }

  return !!(await db.classEnrolment.findFirst({
    where: {
      studentId,
      status: "active",
      class: { teachers: { some: { staff: { userId: user.id } } } },
    },
    select: { studentId: true },
  }));
}

export async function hasClassScope(
  user: SessionUser,
  classId: string,
): Promise<boolean> {
  if (user.role === "admin") return true;

  if (user.role === "teacher") {
    return !!(await db.classTeacher.findFirst({
      where: { classId, staff: { userId: user.id } },
      select: { classId: true },
    }));
  }

  if (user.role === "student") {
    return !!(await db.classEnrolment.findFirst({
      where: {
        classId,
        status: "active",
        student: { userId: user.id },
      },
      select: { classId: true },
    }));
  }

  return !!(await db.classEnrolment.findFirst({
    where: {
      classId,
      status: "active",
      student: { parents: { some: { parent: { userId: user.id } } } },
    },
    select: { classId: true },
  }));
}

export async function getAssignedStudentIds(userId: string): Promise<string[]> {
  const enrolments = await db.classEnrolment.findMany({
    where: {
      status: "active",
      class: { teachers: { some: { staff: { userId } } } },
    },
    select: { studentId: true },
    distinct: ["studentId"],
  });
  return enrolments.map(({ studentId }) => studentId);
}

export async function canMessageUser(
  sender: SessionUser,
  recipientId: string,
): Promise<boolean> {
  if (recipientId === sender.id) return false;

  const recipient = await db.user.findUnique({
    where: { id: recipientId },
    select: {
      role: true,
      active: true,
      staffProfile: { select: { id: true } },
      studentProfile: { select: { id: true } },
      parentProfile: { select: { id: true } },
    },
  });
  if (!recipient?.active) return false;

  const profileCount = Number(!!recipient.staffProfile) +
    Number(!!recipient.studentProfile) +
    Number(!!recipient.parentProfile);
  if (
    (recipient.role === "admin" && profileCount !== 0) ||
    (recipient.role === "teacher" && (!recipient.staffProfile || profileCount !== 1)) ||
    (recipient.role === "student" && (!recipient.studentProfile || profileCount !== 1)) ||
    (recipient.role === "parent" && (!recipient.parentProfile || profileCount !== 1)) ||
    !["admin", "teacher", "student", "parent"].includes(recipient.role)
  ) return false;

  if (sender.role === "admin" || recipient.role === "admin") return true;

  if (sender.role === "teacher") {
    const assignedStudentIds = await getAssignedStudentIds(sender.id);
    if (recipient.role === "teacher") return true;
    if (recipient.studentProfile) {
      return assignedStudentIds.includes(recipient.studentProfile.id);
    }
    if (recipient.parentProfile) {
      return !!(await db.studentParent.findFirst({
        where: {
          studentId: { in: assignedStudentIds },
          parentId: recipient.parentProfile.id,
        },
        select: { studentId: true },
      }));
    }
    return false;
  }

  const studentIds = sender.role === "student"
    ? (await db.student.findMany({
        where: { userId: sender.id },
        select: { id: true },
      })).map(({ id }) => id)
    : (await db.studentParent.findMany({
        where: { parent: { userId: sender.id } },
        select: { studentId: true },
      })).map(({ studentId }) => studentId);

  if (recipient.role === "teacher") {
    return !!(await db.classTeacher.findFirst({
      where: {
        staff: { userId: recipientId },
        class: {
          enrolments: {
            some: { studentId: { in: studentIds }, status: "active" },
          },
        },
      },
      select: { classId: true },
    }));
  }

  if (sender.role === "student" && recipient.parentProfile) {
    return !!(await db.studentParent.findFirst({
      where: {
        studentId: { in: studentIds },
        parentId: recipient.parentProfile.id,
      },
      select: { studentId: true },
    }));
  }

  if (sender.role === "parent" && recipient.studentProfile) {
    return studentIds.includes(recipient.studentProfile.id);
  }

  if (sender.role === "parent" && recipient.parentProfile) {
    return !!(await db.studentParent.findFirst({
      where: {
        studentId: { in: studentIds },
        parentId: recipient.parentProfile.id,
      },
      select: { studentId: true },
    }));
  }

  return false;
}

export async function getMessageRecipients(sender: SessionUser) {
  const recipientIds = new Set<string>();

  if (sender.role === "admin") {
    return db.user.findMany({
      where: { active: true, id: { not: sender.id } },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    });
  }

  const linkedStudentIds = sender.role === "teacher"
    ? await getAssignedStudentIds(sender.id)
    : sender.role === "student"
      ? (await db.student.findMany({
          where: { userId: sender.id },
          select: { id: true },
        })).map(({ id }) => id)
      : (await db.studentParent.findMany({
          where: { parent: { userId: sender.id } },
          select: { studentId: true },
        })).map(({ studentId }) => studentId);

  const administrators = await db.user.findMany({
    where: { role: "admin", active: true },
    select: { id: true },
  });
  for (const user of administrators) recipientIds.add(user.id);

  if (sender.role === "teacher") {
    const teachers = await db.user.findMany({
      where: { role: "teacher", active: true, id: { not: sender.id } },
      select: { id: true },
    });
    for (const user of teachers) recipientIds.add(user.id);
  }

  if (linkedStudentIds.length > 0) {
    const students = await db.student.findMany({
      where: { id: { in: linkedStudentIds } },
      select: {
        userId: true,
        parents: { select: { parent: { select: { userId: true } } } },
      },
    });
    for (const student of students) {
      if (student.userId) recipientIds.add(student.userId);
      for (const relation of student.parents) recipientIds.add(relation.parent.userId);
    }

    const assignedTeachers = await db.classTeacher.findMany({
      where: {
        class: {
          enrolments: {
            some: { studentId: { in: linkedStudentIds }, status: "active" },
          },
        },
      },
      select: { staff: { select: { userId: true } } },
    });
    for (const { staff } of assignedTeachers) recipientIds.add(staff.userId);
  }

  return db.user.findMany({
    where: {
      active: true,
      id: { in: [...recipientIds], not: sender.id },
    },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" },
  });
}

export async function canViewNotice(
  user: SessionUser,
  notice: {
    targetRoles: string;
    targetYears: string | null;
    publishedAt: Date | null;
    expiresAt: Date | null;
  },
): Promise<boolean> {
  if (user.role === "admin") return true;

  const now = new Date();
  if (!notice.publishedAt || notice.publishedAt > now ||
      (notice.expiresAt && notice.expiresAt < now)) return false;

  if (notice.targetRoles !== "all") {
    let roles: unknown;
    try {
      roles = JSON.parse(notice.targetRoles);
    } catch {
      return false;
    }
    if (!Array.isArray(roles) || !roles.includes(user.role)) return false;
  }

  if (!notice.targetYears || notice.targetYears === "all") return true;

  let targetYears: unknown;
  try {
    targetYears = JSON.parse(notice.targetYears);
  } catch {
    return false;
  }
  if (!Array.isArray(targetYears) ||
      !targetYears.every((year): year is number => typeof year === "number" && Number.isInteger(year))) {
    return false;
  }

  const studentIds = user.role === "teacher"
    ? await getAssignedStudentIds(user.id)
    : user.role === "student"
      ? (await db.student.findMany({
        where: { userId: user.id },
        select: { id: true },
      })).map(({ id }) => id)
      : (await db.studentParent.findMany({
          where: { parent: { userId: user.id } },
          select: { studentId: true },
        })).map(({ studentId }) => studentId);
  if (studentIds.length === 0) return false;

  const matchingStudent = await db.student.findFirst({
    where: {
      id: { in: studentIds },
      yearLevel: { in: targetYears },
    },
    select: { id: true },
  });
  return !!matchingStudent;
}
