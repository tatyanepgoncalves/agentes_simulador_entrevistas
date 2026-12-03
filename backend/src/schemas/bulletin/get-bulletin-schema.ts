import { z } from 'zod'

export const getBulletinParamsSchema = z.object({
  sessionId: z.string().uuid(),
})

export type GetBulletinParams = z.infer<typeof getBulletinParamsSchema>
