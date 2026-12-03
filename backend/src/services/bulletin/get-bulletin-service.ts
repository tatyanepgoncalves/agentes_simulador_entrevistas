import { asc, eq } from 'drizzle-orm'
import { db } from '../../db/connection.ts'
import { schema } from '../../db/schema/index.ts'
import { DomainError } from '../../error.ts'

export async function getBulletinService(sessionId: string) {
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

  return {
    sessionId: session.sessionId,
    role: session.role,
    status: session.status,
    totalTurns: session.currentTurn,
    maxTurns: session.maxTurns,
    createdAt: session.createdAt.toISOString(),
    finishedAt: session.finishedAt ? session.finishedAt.toISOString() : null,
    shadowReport: turnRows.map((item) => ({
      turn: item.turn,
      askedBy: item.askedBy,
      question: item.question,
      answer: item.answer,
      hiddenThought: item.thought,
      transitionSpeech: item.transitionSpeech ?? null,
      finalVerdict: item.finalVerdict ?? null,
      recordedAt: item.createdAt.toISOString(),
    })),
  }
}
