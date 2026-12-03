import { eq } from 'drizzle-orm'
import { db } from '../../db/connection.ts'
import { schema } from '../../db/schema/index.ts'
import { DomainError } from '../../error.ts'
import type { InterviewSession } from '../../types/session.ts'
import { getSessionService } from './get-session-service.ts'

export async function finishSessionService(
  sessionId: string
): Promise<InterviewSession> {
  // Busca a sessão completa (com turnos) ou lança DomainError se não existir
  const session = await getSessionService(sessionId)

  if (session.status === 'COMPLETED') {
    throw new DomainError('Sessão já encerrada.')
  }

  const finishedAtDate = new Date()

  await db
    .update(schema.interviewSessions)
    .set({
      status: 'COMPLETED',
      finishedAt: finishedAtDate,
    })
    .where(eq(schema.interviewSessions.sessionId, sessionId))

  return {
    ...session,
    status: 'COMPLETED',
    finishedAt: finishedAtDate.toISOString(),
  }
}
