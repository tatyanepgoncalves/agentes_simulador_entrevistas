import type { InterviewSession } from '../../types/session.ts'
import { getSessionFromStoreOrThrow } from './session-store-service.ts'

// Busca a sessão no store. Se não existir, getSessionFromStoreOrThrow
// lança DomainError('Sessão não encontrada.').
export function getSessionService(sessionId: string): InterviewSession {
  return getSessionFromStoreOrThrow(sessionId)
}
