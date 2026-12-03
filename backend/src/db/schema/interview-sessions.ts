import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const interviewSessions = pgTable('interview_sessions', {
  sessionId: uuid('session_id').defaultRandom().primaryKey(),
  role: text('role').notNull(),
  maxTurns: integer('max_turns').notNull().default(10),
  currentTurn: integer('current_turn').notNull().default(0),
  status: text('status')
    .$type<'ACTIVE' | 'COMPLETED'>()
    .notNull()
    .default('ACTIVE'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
})
