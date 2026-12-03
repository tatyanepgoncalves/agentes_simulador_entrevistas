import { DomainError } from '../../error.ts'
import type { InterviewSession } from '../../types/session.ts'

// "Banco de dados" em memória: sessionId -> sessão.
// Os dados são perdidos quando o servidor reinicia.
const sessions = new Map<string, InterviewSession>()

// Limite para evitar que a memória cresça sem controle.
const MAX_SESSIONS_IN_MEMORY = 100

export function saveSessionInStore(session: InterviewSession): void {
  // Se é uma sessão nova e o limite foi atingido, remove a mais antiga.
  // O Map preserva a ordem de inserção, então .keys().next() devolve
  // a primeira chave inserida (política FIFO).
  if (
    !sessions.has(session.sessionId) &&
    sessions.size >= MAX_SESSIONS_IN_MEMORY
  ) {
    const oldestKey = sessions.keys().next().value
    if (oldestKey) {
      sessions.delete(oldestKey)
    }
  }

  // Insere ou atualiza a sessão.
  sessions.set(session.sessionId, session)
}

// Busca uma sessão ou lança erro de domínio se não existir.
// As outras rotas (ex.: adicionar turno) podem usar isso para
// responder "Sessão não encontrada" sem repetir a checagem.
export function getSessionFromStoreOrThrow(
  sessionId: string
): InterviewSession {
  const session = sessions.get(sessionId)
  if (!session) {
    throw new DomainError('Sessão não encontrada.')
  }
  return session
}
