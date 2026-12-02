import { requireRole } from "@/lib/auth";
import { getAssignedStudentIds } from "@/lib/authorization";
import { db } from "@/lib/db";
import { IncidentForm } from "../incident-form";
import { getTranslator } from '@/lib/locale-server'

export default async function NewIncidentPage() {
  const { t } = await getTranslator()
  const session = await requireRole(["admin", "teacher"]);
  const scopedStudentIds = session.role === "teacher"
    ? await getAssignedStudentIds(session.id)
    : undefined;

  const students = await db.student.findMany({
    where: {
      enrollmentStatus: "active",
      ...(scopedStudentIds ? { id: { in: scopedStudentIds } } : {}),
    },
    include: { user: { select: { name: true } } },
    orderBy: { user: { name: "asc" } },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('Log Incident')}</h1>
        <p className="text-sm text-gray-500">
          {t('Record a behaviour or wellbeing incident.')}
        </p>
      </div>
      <IncidentForm students={students.map((s: { id: string; studentId: string; user: { name: string } | null }) => ({ id: s.id, name: s.user?.name ?? s.studentId, studentId: s.studentId }))} />
    </div>
  );
}
