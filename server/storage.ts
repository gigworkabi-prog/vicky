import { 
  users, 
  emergencyReports, 
  otpVerifications, 
  escalations,
  type User, 
  type InsertUser, 
  type EmergencyReport, 
  type InsertEmergencyReport,
  type OtpVerification,
  type InsertOtp,
  type Escalation,
  type InsertEscalation
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, gte } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // OTP management
  createOtp(otp: InsertOtp): Promise<OtpVerification>;
  verifyOtp(phone: string, otp: string): Promise<boolean>;
  
  // Emergency reports
  createEmergencyReport(report: InsertEmergencyReport): Promise<EmergencyReport>;
  getEmergencyReports(): Promise<EmergencyReport[]>;
  getEmergencyReportById(id: string): Promise<EmergencyReport | undefined>;
  getReportsByUser(userId: string): Promise<EmergencyReport[]>;
  getReportsByOfficial(officialId: string): Promise<EmergencyReport[]>;
  updateReportStatus(id: string, status: string, assignedTo?: string): Promise<EmergencyReport | undefined>;
  resolveReport(id: string, verificationData: {
    verificationPhotoUrl: string;
    verificationLatitude: number;
    verificationLongitude: number;
  }): Promise<EmergencyReport | undefined>;
  
  // Escalations
  createEscalation(escalation: InsertEscalation): Promise<Escalation>;
  getOverdueReports(): Promise<EmergencyReport[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createOtp(insertOtp: InsertOtp): Promise<OtpVerification> {
    // Expire any existing OTPs for this phone
    await db
      .update(otpVerifications)
      .set({ isUsed: true })
      .where(and(
        eq(otpVerifications.phone, insertOtp.phone),
        eq(otpVerifications.isUsed, false)
      ));

    const [otp] = await db
      .insert(otpVerifications)
      .values(insertOtp)
      .returning();
    return otp;
  }

  async verifyOtp(phone: string, otp: string): Promise<boolean> {
    const [verification] = await db
      .select()
      .from(otpVerifications)
      .where(and(
        eq(otpVerifications.phone, phone),
        eq(otpVerifications.otp, otp),
        eq(otpVerifications.isUsed, false),
        gte(otpVerifications.expiresAt, new Date())
      ));

    if (verification) {
      // Mark OTP as used
      await db
        .update(otpVerifications)
        .set({ isUsed: true })
        .where(eq(otpVerifications.id, verification.id));
      return true;
    }
    return false;
  }

  async createEmergencyReport(insertReport: InsertEmergencyReport): Promise<EmergencyReport> {
    // Generate unique report ID
    const reportCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(emergencyReports);
    
    const reportId = `EMP-${String(reportCount[0].count + 1).padStart(3, '0')}`;

    const [report] = await db
      .insert(emergencyReports)
      .values({
        ...insertReport,
        reportId,
      })
      .returning();
    return report;
  }

  async getEmergencyReports(): Promise<EmergencyReport[]> {
    return await db
      .select()
      .from(emergencyReports)
      .orderBy(desc(emergencyReports.createdAt));
  }

  async getEmergencyReportById(id: string): Promise<EmergencyReport | undefined> {
    const [report] = await db
      .select()
      .from(emergencyReports)
      .where(eq(emergencyReports.id, id));
    return report || undefined;
  }

  async getReportsByUser(userId: string): Promise<EmergencyReport[]> {
    return await db
      .select()
      .from(emergencyReports)
      .where(eq(emergencyReports.userId, userId))
      .orderBy(desc(emergencyReports.createdAt));
  }

  async getReportsByOfficial(officialId: string): Promise<EmergencyReport[]> {
    return await db
      .select()
      .from(emergencyReports)
      .where(eq(emergencyReports.assignedTo, officialId))
      .orderBy(desc(emergencyReports.createdAt));
  }

  async updateReportStatus(id: string, status: string, assignedTo?: string): Promise<EmergencyReport | undefined> {
    const updateData: any = { 
      status, 
      updatedAt: new Date() 
    };
    
    if (assignedTo) {
      updateData.assignedTo = assignedTo;
    }

    const [report] = await db
      .update(emergencyReports)
      .set(updateData)
      .where(eq(emergencyReports.id, id))
      .returning();
    return report || undefined;
  }

  async resolveReport(id: string, verificationData: {
    verificationPhotoUrl: string;
    verificationLatitude: number;
    verificationLongitude: number;
  }): Promise<EmergencyReport | undefined> {
    const [report] = await db
      .update(emergencyReports)
      .set({
        status: "resolved",
        resolvedAt: new Date(),
        updatedAt: new Date(),
        ...verificationData,
      })
      .where(eq(emergencyReports.id, id))
      .returning();
    return report || undefined;
  }

  async createEscalation(insertEscalation: InsertEscalation): Promise<Escalation> {
    const [escalation] = await db
      .insert(escalations)
      .values(insertEscalation)
      .returning();
    return escalation;
  }

  async getOverdueReports(): Promise<EmergencyReport[]> {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    return await db
      .select()
      .from(emergencyReports)
      .where(and(
        sql`${emergencyReports.createdAt} < ${threeDaysAgo}`,
        sql`${emergencyReports.status} IN ('pending', 'assigned', 'in_progress')`
      ));
  }
}

export const storage = new DatabaseStorage();
