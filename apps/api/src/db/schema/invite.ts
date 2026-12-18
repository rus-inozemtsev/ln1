import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";
import { user } from "@/db/schema/user";
import { inviteExpiry } from "@/lib/invite-expiry";

/**
 * A pending invitation of `email` into an organization; accepting or declining deletes it.
 * `userId` is the account with that email once it exists and the email is verified.
 */
export const invite = pgTable(
  "invite",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    // Secret in the emailed link: whoever opens it may take the invite, whatever their account's email.
    token: text("token")
      .notNull()
      .$defaultFn(() =>
        Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString(
          "base64url"
        )
      ),
    invitedById: text("invited_by_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // When the invite email last went out; resending waits a minute after it.
    sentAt: timestamp("sent_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    // 7 days from the last sent email; after it the link no longer opens.
    expiresAt: timestamp("expires_at", { withTimezone: true })
      .$defaultFn(() => inviteExpiry())
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("invite_organizationId_email_idx").on(
      table.organizationId,
      table.email
    ),
    index("invite_userId_idx").on(table.userId),
  ]
);
