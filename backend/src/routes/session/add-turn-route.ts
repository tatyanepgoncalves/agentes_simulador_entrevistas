import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import {
  addTurnBodySchema,
  addTurnParamsSchema,
} from '../../schemas/session/add-turn-schema.ts'
import { addTurnService } from '../../services/session/add-turn-service.ts'

// Plugin que registra a rota de adição de turnos.
export const addTurnRoute: FastifyPluginCallbackZod = (app) => {
  // POST /sessions/:sessionId/turns -> registra uma rodada da entrevista
  app.post(
    '/sessions/:sessionId/turns',
    {
      schema: {
        // sessionId precisa ser um UUID válido
        params: addTurnParamsSchema,
        // body com askedBy, question, answer e thought
        body: addTurnBodySchema,
      },
    },
    async (request, reply) => {
      // Delega toda a regra de negócio ao service
      const result = await addTurnService(
        request.params.sessionId,
        request.body
      )
      // 201 Created: um novo turno foi criado
      return reply.status(201).send(result)
    }
  )
}
