import 'dotenv/config'
import { app } from './app.ts'
import { env } from './config/env.ts'

app.listen({ host: env.HOST, port: env.PORT }).then(() => {
  console.log(`Server running on port http://localhost:${env.PORT}`)
})
