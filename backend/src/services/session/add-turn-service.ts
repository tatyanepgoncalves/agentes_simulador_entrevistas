import { DomainError } from '../../error.ts'
import type { AddTurnInput } from '../../schemas/session/add-turn-schema.ts'
import type { AddTurnResult, TurnRecord } from '../../types/session.ts'
import { getSessionFromStoreOrThrow } from './session-store-service.ts'

export function addTurnService(
  sessionId: string,
  input: AddTurnInput
): AddTurnResult {
  // Busca a sessão lança DomainError se não existir.
  const session = getSessionFromStoreOrThrow(sessionId)

  // Bloqueia novos turnos se a sessão já terminou ou atingiu o limite.
  if (
    session.status === 'completed' ||
    session.currentTurn >= session.maxTurns
  ) {
    throw new DomainError(
      `Limite de ${session.maxTurns} perguntas atingido ou sessão já encerrada.`
    )
  }

  // Os turnos são numerados a partir de 1.
  const nextTurnNumber = session.currentTurn + 1

  // Monta o registro do turno com os dados recebidos.
  const record: TurnRecord = {
    turn: nextTurnNumber,
    askedBy: input.askedBy,
    question: input.question,
    answer: input.answer,
    thought: input.thought,
    createdAt: new Date().toISOString(),
  }

  // Atualiza a sessão diretamente (o store guarda a mesma referência,
  // então não é preciso chamar saveSessionInStore de novo).
  session.turns.push(record)
  session.currentTurn = nextTurnNumber

  // Se atingiu o limite, encerra automaticamente a entrevista.
  if (session.currentTurn >= session.maxTurns) {
    session.status = 'completed'
    session.finishedAt = new Date().toISOString()
  }

  return {
    turn: record,
    remainingTurns: session.maxTurns - session.currentTurn,
    isFinished: session.status === 'completed',
    session,
  }
}
