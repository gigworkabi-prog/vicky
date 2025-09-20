import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, jsonb, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phone: text("phone").notNull().unique(),
  userType: text("user_type").notNull(), // 'public' or 'official'
  name: text("name"),
  email: text("email"),
  officialId: text("official_id"),
  gender: text("gender"),
  dateOfBirth: text("date_of_birth"),
  state: text("state"),
  district: text("district"),
  city: text("city"),
  department: text("department"),
  isVerified: boolean("is_verified").default(false),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const emergencyReports = pgTable("emergency_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportId: text("report_id").notNull().unique(), // EMP-001 format
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"), // road, power, water, tree, fire, other
  status: text("status").default("pending"), // pending, assigned, in_progress, resolved, escalated
  priority: text("priority").default("normal"), // low, normal, high, urgent
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  address: text("address"),
  photoUrl: text("photo_url"),
  audioUrl: text("audio_url"),
  voiceTranscription: text("voice_transcription"),
  assignedTo: varchar("assigned_to").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  verificationPhotoUrl: text("verification_photo_url"),
  verificationLatitude: real("verification_latitude"),
  verificationLongitude: real("verification_longitude"),
  escalatedAt: timestamp("escalated_at"),
  metadata: jsonb("metadata"), // Additional AI analysis data
  createdAt: timestamp("created_at").default(sql`now()`),
  updatedAt: timestamp("updated_at").default(sql`now()`),
});

export const escalations = pgTable("escalations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportId: varchar("report_id").notNull().references(() => emergencyReports.id),
  escalatedTo: text("escalated_to").notNull(), // email or phone
  escalationType: text("escalation_type").notNull(), // collector, higher_official
  reason: text("reason"),
  status: text("status").default("sent"), // sent, acknowledged
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const otpVerifications = pgTable("otp_verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  phone: text("phone").notNull(),
  otp: text("otp").notNull(),
  isUsed: boolean("is_used").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  reports: many(emergencyReports),
  assignedReports: many(emergencyReports),
}));

export const emergencyReportsRelations = relations(emergencyReports, ({ one, many }) => ({
  user: one(users, {
    fields: [emergencyReports.userId],
    references: [users.id],
  }),
  assignedOfficial: one(users, {
    fields: [emergencyReports.assignedTo],
    references: [users.id],
  }),
  escalations: many(escalations),
}));

export const escalationsRelations = relations(escalations, ({ one }) => ({
  report: one(emergencyReports, {
    fields: [escalations.reportId],
    references: [emergencyReports.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertEmergencyReportSchema = createInsertSchema(emergencyReports).omit({
  id: true,
  reportId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOtpSchema = createInsertSchema(otpVerifications).omit({
  id: true,
  createdAt: true,
});

export const insertEscalationSchema = createInsertSchema(escalations).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type EmergencyReport = typeof emergencyReports.$inferSelect;
export type InsertEmergencyReport = z.infer<typeof insertEmergencyReportSchema>;
export type OtpVerification = typeof otpVerifications.$inferSelect;
export type InsertOtp = z.infer<typeof insertOtpSchema>;
export type Escalation = typeof escalations.$inferSelect;
export type InsertEscalation = z.infer<typeof insertEscalationSchema>;
