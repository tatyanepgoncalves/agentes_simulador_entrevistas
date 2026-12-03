import { eq } from 'drizzle-orm'
import { db } from '../../db/connection.ts'
import { schema } from '../../db/schema/index.ts'
import { DomainError } from '../../error.ts'
import type {
  AddTurnInput,
  ThoughtPayload,
} from '../../schemas/session/add-turn-schema.ts'
import type { AddTurnResult, TurnRecord } from '../../types/session.ts'
import { evaluateTurnWithN8n } from './evoluate-turn-with-n8n.ts'
import { getSessionService } from './get-session-service.ts'

export async function addTurnService(
  sessionId: string,
  input: AddTurnInput
): Promise<AddTurnResult> {
  const session = await getSessionService(sessionId)

  if (
    session.status === 'COMPLETED' ||
    session.currentTurn >= session.maxTurns
  ) {
    throw new DomainError(
      `Limite de ${session.maxTurns} perguntas atingido ou sessão já encerrada.`
    )
  }

  const nextTurnNumber = session.currentTurn + 1
  const isLastTurn = nextTurnNumber >= session.maxTurns

  // Envia para o n8n e recebe os pareceres dos agentes
  const evaluation = await evaluateTurnWithN8n({
    turnNumber: nextTurnNumber,
    askedBy: input.askedBy,
    question: input.question,
    answer: input.answer,
    nextInterviewer: input.nextInterviewer ?? null,
    isLastTurn,
    previousTurns: session.turns,
  })

  // Converte os campos do n8n para o formato ThoughtPayload do banco
  const thought: ThoughtPayload = [
    {
      agent: 'Especialista Técnico',
      comment: evaluation.pensamento_tecnico,
    },
    {
      agent: 'Especialista Comportamental',
      comment: evaluation.pensamento_comportamental,
    },
  ]

  const transitionSpeech = evaluation.fala_transicao ?? null
  const finalVerdict = evaluation.veredito_final ?? null
  const nextStatus = isLastTurn ? 'COMPLETED' : 'ACTIVE'
  const finishedAtDate = isLastTurn ? new Date() : null

  // Salva o turno e atualiza a sessão no PostgreSQL
  const createdTurn = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(schema.interviewTurns)
      .values({
        sessionId,
        turn: nextTurnNumber,
        askedBy: input.askedBy,
        question: input.question,
        answer: input.answer,
        thought,
        transitionSpeech,
        finalVerdict,
      })
      .returning()

    await tx
      .update(schema.interviewSessions)
      .set({
        currentTurn: nextTurnNumber,
        status: nextStatus,
        finishedAt: finishedAtDate,
      })
      .where(eq(schema.interviewSessions.sessionId, sessionId))

    return inserted
  })

  const record: TurnRecord = {
    turn: createdTurn.turn,
    askedBy: createdTurn.askedBy,
    question: createdTurn.question,
    answer: createdTurn.answer,
    thought: createdTurn.thought,
    transitionSpeech: createdTurn.transitionSpeech ?? undefined,
    finalVerdict: createdTurn.finalVerdict ?? null,
    createdAt: createdTurn.createdAt.toISOString(),
  }

  const updatedSession = {
    ...session,
    currentTurn: nextTurnNumber,
    status: nextStatus as 'ACTIVE' | 'COMPLETED',
    finishedAt: finishedAtDate ? finishedAtDate.toISOString() : undefined,
    turns: [...session.turns, record],
  }

  return {
    turn: record,
    remainingTurns: updatedSession.maxTurns - updatedSession.currentTurn,
    isFinished: updatedSession.status === 'COMPLETED',
    session: updatedSession,
  }
}
