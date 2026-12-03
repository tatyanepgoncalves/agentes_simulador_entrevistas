import { randomUUID } from 'node:crypto'
import type { CreateSessionInput } from '../../schemas/session/create-session-schema.ts'
import type { InterviewSession } from '../../types/session.ts'
import { saveSessionInStore } from './session-store-service.ts'

// Cria uma sessão nova e a guarda no store em memória.
export function createSessionService(
  input: CreateSessionInput
): InterviewSession {
  const session: InterviewSession = {
    sessionId: randomUUID(), // identificador único da sessão
    role: input.role, // vaga/cargo da entrevista
    maxTurns: input.maxTurns, // limite de rodadas de pergunta e resposta
    currentTurn: 0, // nenhuma rodada realizada ainda
    status: 'active', // a entrevista começa em andamento
    createdAt: new Date().toISOString(), // data de criação em ISO 8601
    turns: [], // histórico de turnos começa vazio
  }

  saveSessionInStore(session) // persiste no Map em memória
  return session
}
