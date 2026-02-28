import { pgSchema, uuid, text, varchar } from "drizzle-orm/pg-core";

const authSchema = pgSchema('auth');

export const users = authSchema.table('users', {
  id: uuid('id').primaryKey(),
  email: text('email'),
  phone: varchar('phone', { length: 256 }),
});
