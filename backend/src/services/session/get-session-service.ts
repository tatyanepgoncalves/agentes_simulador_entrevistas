import { asc, eq } from 'drizzle-orm'
import { db } from '../../db/connection.ts'
import { schema } from '../../db/schema/index.ts'
import { DomainError } from '../../error.ts'
import type { InterviewSession, TurnRecord } from '../../types/session.ts'

// Busca a sessão e seus turnos ordenados no PostgreSQL via Drizzle.
// Lança DomainError se a sessão não existir.
export async function getSessionService(
  sessionId: string
): Promise<InterviewSession> {
  const session = await db.query.interviewSessions.findFirst({
    where: eq(schema.interviewSessions.sessionId, sessionId),
  })

  if (!session) {
    throw new DomainError('Sessão não encontrada.')
  }

  const turnRows = await db
    .select()
    .from(schema.interviewTurns)
    .where(eq(schema.interviewTurns.sessionId, sessionId))
    .orderBy(asc(schema.interviewTurns.turn))

  const turns: TurnRecord[] = turnRows.map((row) => ({
    turn: row.turn,
    askedBy: row.askedBy,
    question: row.question,
    answer: row.answer,
    thought: row.thought,
    transitionSpeech: row.transitionSpeech ?? undefined,
    finalVerdict: row.finalVerdict ?? null,
    createdAt: row.createdAt.toISOString(),
  }))

  return {
    sessionId: session.sessionId,
    role: session.role,
    maxTurns: session.maxTurns,
    currentTurn: session.currentTurn,
    status: session.status,
    createdAt: session.createdAt.toISOString(),
    finishedAt: session.finishedAt
      ? session.finishedAt.toISOString()
      : undefined,
    turns,
  }
}
