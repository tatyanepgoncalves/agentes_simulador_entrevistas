import 'dotenv/config'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../config/env.ts'
import { schema } from './schema/index.ts'

export const pg = postgres(env.DATABASE_URL, {
  connection: {
    TimeZone: env.DB_TIMEZONE,
  },
})

export const db = drizzle(pg, {
  schema,
  casing: 'snake_case',
})
