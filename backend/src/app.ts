import fastifyCors from '@fastify/cors'
import fastify from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import {
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod'
import { DomainError } from './error.ts'
import { getBulletinPdfRoute } from './routes/bulletin/get-bulletin-pdf-route.ts'
import { getBulletinRoute } from './routes/bulletin/get-bulletin-route.ts'
import { healthRoute } from './routes/health-route.ts'
import { addTurnRoute } from './routes/session/add-turn-route.ts'
import { createSessionRoute } from './routes/session/create-session-route.ts'
import { finishSessionRoute } from './routes/session/finish-session-route.ts'
import { getSessionRoute } from './routes/session/get-session-route.ts'

export const app = fastify({
  logger: false,
}).withTypeProvider<ZodTypeProvider>()

app.setSerializerCompiler(serializerCompiler)
app.setValidatorCompiler(validatorCompiler)

app.register(fastifyCors, {
  origin: "*",
  methods: ['GET', 'HEAD', 'POST', 'PATCH'],
})

app.setErrorHandler((error, _request, reply) => {
  if (error instanceof DomainError) {
    console.error('❌ ERRO CAPTURADO:', error)
    return reply.status(404).send({ message: error.message })
  }

  if (hasZodFastifySchemaValidationErrors(error)) {
    return reply.status(400).send({
      message: 'Dados de entrada inválidos.',
      issues: error.validation,
    })
  }

  return reply.status(500).send({ message: 'Erro interno do servidor.' })
})

app.register(healthRoute)
app.register(createSessionRoute)
app.register(getSessionRoute)
app.register(addTurnRoute)
app.register(finishSessionRoute)
app.register(getBulletinRoute)
app.register(getBulletinPdfRoute)
