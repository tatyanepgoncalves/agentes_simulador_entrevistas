import { db } from '../../db/connection.ts'
import { schema } from '../../db/schema/index.ts'
import type { CreateSessionInput } from '../../schemas/session/create-session-schema.ts'
import type { InterviewSession } from '../../types/session.ts'

// Cria uma sessão nova e persiste o limite de turnos no PostgreSQL.
export async function createSessionService(
  data: CreateSessionInput
): Promise<InterviewSession> {
  const [created] = await db
    .insert(schema.interviewSessions)
    .values({
      role: data.role,
      maxTurns: data.maxTurns,
      currentTurn: 0,
      status: 'ACTIVE',
    })
    .returning()

  return {
    sessionId: created.sessionId,
    role: created.role,
    maxTurns: created.maxTurns,
    currentTurn: created.currentTurn,
    status: created.status,
    createdAt: created.createdAt.toISOString(),
    finishedAt: created.finishedAt
      ? created.finishedAt.toISOString()
      : undefined,
    turns: [],
  }
}
