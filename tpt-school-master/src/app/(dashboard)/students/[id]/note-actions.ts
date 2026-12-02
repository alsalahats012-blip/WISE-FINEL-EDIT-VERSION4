'use server'

import { db } from '@/lib/db'
import { requireRole } from '@/lib/auth'
import { hasStudentScope } from '@/lib/authorization'
import { revalidatePath } from 'next/cache'

export async function createNoteAction(
  studentId: string,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
  const session = await requireRole(['admin', 'teacher'])
  if (!(await hasStudentScope(session, studentId))) {
    return { success: false, error: 'You are not authorized to access this student.' }
  }
  const content = (formData.get('content') as string)?.trim()
  const type = (formData.get('type') as string) || 'general'
  const isPrivate = formData.get('private') === 'true' && session.role === 'admin'

  if (!content) return { success: false, error: 'Note content is required.' }

  await db.studentNote.create({
    data: { studentId, authorId: session.id, content, type, private: isPrivate },
  })

  revalidatePath(`/students/${studentId}`)
  return { success: true }
}

export async function updateNoteAction(
  noteId: string,
  studentId: string,
  formData: FormData,
): Promise<{ success: boolean; error?: string }> {
  const session = await requireRole(['admin', 'teacher'])
  if (!(await hasStudentScope(session, studentId))) {
    return { success: false, error: 'You are not authorized to update this note.' }
  }
  const note = await db.studentNote.findUnique({
    where: { id: noteId },
    select: { id: true, studentId: true, authorId: true, type: true, private: true },
  })
  if (!note || note.studentId !== studentId) {
    return { success: false, error: 'You are not authorized to update this note.' }
  }
  if (note.authorId !== session.id && session.role !== 'admin') {
    return { success: false, error: 'You can only edit your own notes.' }
  }

  const content = (formData.get('content') as string)?.trim()
  const type = (formData.get('type') as string) || note.type
  const isPrivate = session.role === 'admin' ? formData.get('private') === 'true' : note.private

  if (!content) return { success: false, error: 'Note content is required.' }

  await db.studentNote.update({
    where: { id: noteId },
    data: { content, type, private: isPrivate },
  })

  revalidatePath(`/students/${studentId}`)
  return { success: true }
}

export async function deleteNoteAction(
  noteId: string,
  studentId: string,
): Promise<{ success: boolean; error?: string }> {
  const session = await requireRole(['admin', 'teacher'])
  if (!(await hasStudentScope(session, studentId))) {
    return { success: false, error: 'You are not authorized to delete this note.' }
  }
  const note = await db.studentNote.findUnique({
    where: { id: noteId },
    select: { id: true, studentId: true, authorId: true },
  })
  if (!note || note.studentId !== studentId) {
    return { success: false, error: 'You are not authorized to delete this note.' }
  }
  if (note.authorId !== session.id && session.role !== 'admin') {
    return { success: false, error: 'You can only delete your own notes.' }
  }

  await db.studentNote.delete({ where: { id: noteId } })
  revalidatePath(`/students/${studentId}`)
  return { success: true }
}
