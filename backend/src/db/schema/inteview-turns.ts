import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type { ThoughtPayload } from '../../schemas/session/add-turn-schema.ts'
import { interviewSessions } from './interview-sessions.ts'

export const interviewTurns = pgTable('interview_turns', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => interviewSessions.sessionId, { onDelete: 'cascade' }),
  turn: integer('turn').notNull(),
  askedBy: text('asked_by').notNull(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  thought: jsonb('thought').$type<ThoughtPayload>().notNull(),
  transitionSpeech: text('transition_speech'),
  finalVerdict: text('final_verdict'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
})
