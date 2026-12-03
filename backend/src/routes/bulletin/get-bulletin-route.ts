import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { getBulletinParamsSchema } from '../../schemas/bulletin/get-bulletin-schema.ts'
import { getBulletinService } from '../../services/bulletin/get-bulletin-service.ts'

export const getBulletinRoute: FastifyPluginCallbackZod = (app) => {
  app.get(
    '/sessions/:sessionId/bulletin',
    {
      schema: {
        params: getBulletinParamsSchema,
      },
    },
    async (request) => await getBulletinService(request.params.sessionId)
  )
}
