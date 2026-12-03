import type { ThoughtPayload } from '../schemas/session/add-turn-schema.ts'

// Um turno = uma rodada da entrevista.
export interface TurnRecord {
  answer: string // resposta do candidato
  askedBy: string // qual agente de IA fez a pergunta
  createdAt: string // quando o turno foi registrado
  question: string // pergunta feita
  thought: ThoughtPayload // raciocínio/avaliação do agente
  turn: number // número do turno (1, 2, 3...)
}

// Representa uma entrevista completa.
export interface InterviewSession {
  createdAt: string
  currentTurn: number // turno atual (0 = ainda não começou)
  finishedAt?: string // preenchido só quando a sessão termina
  maxTurns: number // limite de turnos
  role: string // cargo da vaga
  sessionId: string
  status: 'active' | 'completed'
  turns: TurnRecord[] // histórico de perguntas e respostas
}

// O que a rota devolve ao cliente após registrar o turno.
export interface AddTurnResult {
  isFinished: boolean // true se esse foi o último turno
  remainingTurns: number // quantos turnos ainda faltam
  session: InterviewSession // sessão completa e atualizada
  turn: TurnRecord // o turno que acabou de ser criado
}
