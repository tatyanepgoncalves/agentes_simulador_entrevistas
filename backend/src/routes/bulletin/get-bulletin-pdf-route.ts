import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { getBulletinPdfParamsSchema } from '../../schemas/bulletin/get-bulletin-pdf-schema.ts'
import { getBulletinPdfService } from '../../services/bulletin/get-bulletin-pdf-service.ts'

export const getBulletinPdfRoute: FastifyPluginCallbackZod = (app) => {
  app.get(
    '/sessions/:sessionId/bulletin/pdf',
    {
      schema: {
        params: getBulletinPdfParamsSchema,
      },
    },
    async (request, reply) => {
      const pdfBuffer = await getBulletinPdfService(request.params.sessionId)

      return reply
        .header('Content-Type', 'application/pdf')
        .header(
          'Content-Disposition',
          `attachment; filename="boletim-${request.params.sessionId.slice(0, 8)}.pdf"`
        )
        .send(pdfBuffer)
    }
  )
}
