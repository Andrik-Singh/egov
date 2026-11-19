import { defineRelations } from 'drizzle-orm'
import * as auth from './auth-schema.js'
import * as buisness from './business-schema.js'
export const schema = {
  ...auth,
  ...buisness
}
export const relations = defineRelations(schema, (r) => ({
  user: {
    sessions: r.many.session(),
    accounts: r.many.account(),
  },

  session: {
    user: r.one.user({
      from: r.session.userId,
      to: r.user.id,
    }),
  },

  account: {
    user: r.one.user({
      from: r.account.userId,
      to: r.user.id,
    }),
  },
}))
export * from "./auth-schema";
export * from "./business-schema";
