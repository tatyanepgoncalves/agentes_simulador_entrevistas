import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { getSessionParamsSchema } from '../../schemas/session/get-session-params-schema.ts'
import { getSessionService } from '../../services/session/get-session-service.ts'

// Plugin que registra a rota de consulta de uma sessão.
export const getSessionRoute: FastifyPluginCallbackZod = (app) => {
  // GET /sessions/:sessionId -> retorna uma sessão existente
  app.get(
    '/sessions/:sessionId',
    {
      schema: {
        // Valida o parâmetro da URL: precisa ser um UUID.
        // Com isso, request.params.sessionId já chega tipado como string.
        params: getSessionParamsSchema,
      },
    },
    // Retornar o objeto direto faz o Fastify responder 200 com JSON.
    // Se o service lançar DomainError, o error handler da aplicação
    // é quem transforma isso em resposta HTTP.
    async (request) => await getSessionService(request.params.sessionId)
  )
}
