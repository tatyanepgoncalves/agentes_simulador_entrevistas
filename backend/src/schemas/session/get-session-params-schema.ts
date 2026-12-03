import { z } from 'zod'

// Valida os parâmetros da URL para a rota de consulta de sessão que deve ser uma string em formato UUID
export const getSessionParamsSchema = z.object({
  sessionId: z.string().uuid(),
})

export type GetSessionParams = z.infer<typeof getSessionParamsSchema>
