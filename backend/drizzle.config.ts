import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'
import { env } from './src/config/env.ts'

export default defineConfig({
  dbCredentials: {
    url: env.DATABASE_URL || (process.env.DATABASE_URL as string),
  },
  dialect: 'postgresql',
  out: './src/db/migrations/',
  schema: './src/db/schema/*.ts',
})
