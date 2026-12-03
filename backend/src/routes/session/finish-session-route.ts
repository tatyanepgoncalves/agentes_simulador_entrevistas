import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { finishSessionService } from '../../services/session/finish-session-service.ts'

const finishSessionParamsSchema = z.object({
  sessionId: z.string().uuid(),
})

export const finishSessionRoute: FastifyPluginCallbackZod = (app) => {
  // PATCH ou POST /sessions/:sessionId/finish -> encerra a entrevista manualmente
  app.patch(
    '/sessions/:sessionId/finish',
    {
      schema: {
        params: finishSessionParamsSchema,
      },
    },
    async (request, reply) => {
      const session = await finishSessionService(request.params.sessionId)

      return reply.status(200).send(session)
    }
  )
}