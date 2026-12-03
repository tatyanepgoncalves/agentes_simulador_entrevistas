import { env } from '../../config/env.ts'
import { DomainError } from '../../error.ts'
import type { N8nEvaluationResponse } from '../../schemas/session/add-turn-schema.ts'
import { n8nEvaluationResponseSchema } from '../../schemas/session/add-turn-schema.ts'
import type { TurnRecord } from '../../types/session.ts'

interface EvaluateTurnParams {
  answer: string
  askedBy: string
  isLastTurn: boolean
  nextInterviewer: string | null
  previousTurns: TurnRecord[]
  question: string
  turnNumber: number
}

export async function evaluateTurnWithN8n(
  params: EvaluateTurnParams
): Promise<N8nEvaluationResponse> {
  const webhookUrl = env.N8N_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL

  if (!webhookUrl) {
    throw new Error('N8N_WEBHOOK_URL não configurada no ambiente.')
  }

  const payload = {
    pergunta_id: params.turnNumber,
    entrevistador: params.askedBy,
    pergunta_texto: params.question,
    resposta_candidato: params.answer,
    proximo_entrevistador: params.isLastTurn ? null : params.nextInterviewer,
    is_ultima: params.isLastTurn,
    historico_anterior: params.previousTurns.map((t) => ({
      pergunta_id: t.turn,
      entrevistador: t.askedBy,
      pergunta_texto: t.question,
      resposta_candidato: t.answer,
    })),
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new DomainError(
      `Falha ao comunicar com os agentes no n8n (status ${response.status}).`
    )
  }

  const rawData = await response.json()
  return n8nEvaluationResponseSchema.parse(rawData)
}
