import { z } from 'zod'

export const createSessionBodySchema = z.object({
  role: z.string().min(1).default('Desenvolvedor(a) Full-Stack'),
  maxTurns: z.number().int().min(1).max(10).default(10),
})

export type CreateSessionInput = z.infer<typeof createSessionBodySchema>
