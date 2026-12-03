import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { createSessionBodySchema } from '../../schemas/session/create-session-schema.ts'
import { createSessionService } from '../../services/session/create-session-service.ts'

// Plugin que registra a rota de criação de sessão de entrevista.
export const createSessionRoute: FastifyPluginCallbackZod = (app) => {
  // POST /sessions
  app.post(
    '/sessions',
    {
      schema: {
        // O body é opcional: o cliente pode enviar { role, maxTurns }
        // ou não enviar nada e usar os valores padrão.
        // O Fastify valida automaticamente com o Zod e retorna 400
        // se o body for inválido (ex.: maxTurns = 50).
        body: createSessionBodySchema,
      },
    },
    async (request, reply) => {
      // Se não veio body, usa os defaults manualmente.
      // (Necessário porque, com .optional(), o Zod não aplica os
      // defaults do schema quando o body inteiro está ausente.)
      const session = await createSessionService(
        request.body ?? { role: 'Desenvolvedor(a) Full-Stack', maxTurns: 10 }
      )

      // 201 Created: devolve a sessão completa, incluindo o sessionId
      // que o cliente usará nas próximas chamadas da entrevista.
      return reply.status(201).send(session)
    }
  )
}
