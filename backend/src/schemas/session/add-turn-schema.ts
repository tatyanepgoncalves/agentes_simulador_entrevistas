import { z } from 'zod'

export const thoughtItemSchema = z.object({
  agent: z.string().min(1),
  comment: z.string().min(1),
})

export const thoughtSchema = z.union([
  z.string().min(1),
  z.array(thoughtItemSchema).min(1),
])

export const addTurnParamsSchema = z.object({
  sessionId: z.string().uuid(),
})

export const addTurnBodySchema = z.object({
  askedBy: z.string().min(1, 'Informe quem fez a pergunta'),
  question: z.string().min(1, 'A pergunta é obrigatória'),
  answer: z.string().min(1, 'A resposta é obrigatória'),
  thought: thoughtSchema,
})

export type ThoughtPayload = z.infer<typeof thoughtSchema>
export type AddTurnParams = z.infer<typeof addTurnParamsSchema>
export type AddTurnInput = z.infer<typeof addTurnBodySchema>
