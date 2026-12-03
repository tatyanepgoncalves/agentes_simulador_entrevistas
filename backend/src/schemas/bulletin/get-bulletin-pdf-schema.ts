import { z } from 'zod'

export const getBulletinPdfParamsSchema = z.object({
  sessionId: z.string().uuid(),
})

export type GetBulletinPdfParams = z.infer<typeof getBulletinPdfParamsSchema>
