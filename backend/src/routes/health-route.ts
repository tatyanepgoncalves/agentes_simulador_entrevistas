// Importa apenas o TIPO do plugin (não entra no JavaScript final).
// Esse tipo permite que o Fastify trabalhe com schemas Zod, dando validação e inferência de tipos nas rotas.
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'

// Plugin do Fastify que agrupa a rota de health check.
// Para ativá-lo, registre-o no servidor: app.register(healthRoute)
export const healthRoute: FastifyPluginCallbackZod = (app) => {
  // Rota GET /health
  // Usada por monitoramento, load balancers e orquestradores (Docker,
  // Kubernetes etc.) para confirmar que a API está no ar.
  app.get('/health', () => ({
    // Não precisa de `reply.send()` nem de `return reply`: o Fastify
    // serializa o objeto retornado como JSON e responde com status 200.
    status: 'ok',
  }))
}
