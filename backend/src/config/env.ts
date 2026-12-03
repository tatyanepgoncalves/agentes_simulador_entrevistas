import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().default(3333),
  HOST: z.coerce.string().default('0.0.0.0'),
  DATABASE_URL: z.string(),
  N8N_WEBHOOK_URL: z.string(),
  DB_TIMEZONE: z.string().default('America/Sao_Paulo'),
  DB_TZ: z.string().default('America/Sao_Paulo'),
})

export const env = envSchema.parse(process.env)
