import type { Express, Request, Response } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertEmergencyReportSchema, insertOtpSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import { z } from "zod";

// Extend Express Session interface to include userId
declare module "express-session" {
  export interface SessionData {
    userId?: string;
  }
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'photo') {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed for photos'));
      }
    } else if (file.fieldname === 'audio') {
      if (file.mimetype.startsWith('audio/')) {
        cb(null, true);
      } else {
        cb(new Error('Only audio files are allowed for voice recordings'));
      }
    } else {
      cb(new Error('Unexpected field'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Auth routes
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { phone } = req.body;
      
      if (!phone || phone.length !== 10) {
        return res.status(400).json({ message: "Valid 10-digit phone number required" });
      }

      // For demo, always use 123456 as OTP
      const otpCode = "123456";
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      await storage.createOtp({
        phone,
        otp: otpCode,
        expiresAt,
      });

      res.json({ message: "OTP sent successfully", otpCode: otpCode }); // Include in response for demo
    } catch (error) {
      console.error("Send OTP error:", error);
      res.status(500).json({ message: "Failed to send OTP" });
    }
  });

  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { phone, otp, userData } = req.body;
      
      const isValidOtp = await storage.verifyOtp(phone, otp);
      if (!isValidOtp) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }

      // Check if user exists
      let user = await storage.getUserByPhone(phone);
      
      if (!user) {
        // Create new user
        const newUser = insertUserSchema.parse({
          phone,
          userType: userData.userType || 'public',
          name: userData.name,
          email: userData.email,
          officialId: userData.officialId,
          gender: userData.gender,
          dateOfBirth: userData.dateOfBirth,
          state: userData.state,
          district: userData.district,
          city: userData.city,
          department: userData.department,
          isVerified: true,
        });
        user = await storage.createUser(newUser);
      }

      req.session.userId = user.id;
      res.json({ user, message: "Authentication successful" });
    } catch (error) {
      console.error("Verify OTP error:", error);
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logout successful" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ user });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Failed to get user data" });
    }
  });

  // Emergency report routes
  app.post("/api/reports", upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'audio', maxCount: 1 }
  ]), async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const photoUrl = files.photo ? `/uploads/${files.photo[0].filename}` : null;
      const audioUrl = files.audio ? `/uploads/${files.audio[0].filename}` : null;

      const reportData = insertEmergencyReportSchema.parse({
        userId: req.session.userId,
        title: req.body.title || "Emergency Report",
        description: req.body.description,
        category: req.body.category,
        latitude: parseFloat(req.body.latitude),
        longitude: parseFloat(req.body.longitude),
        address: req.body.address,
        photoUrl,
        audioUrl,
        voiceTranscription: req.body.voiceTranscription,
        priority: req.body.priority || "normal",
      });

      const report = await storage.createEmergencyReport(reportData);
      res.json({ report, message: "Emergency report submitted successfully" });
    } catch (error) {
      console.error("Create report error:", error);
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  app.get("/api/reports", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let reports;
      if (user.userType === 'public') {
        reports = await storage.getReportsByUser(user.id);
      } else {
        // For officials, get reports assigned to them or all pending reports
        reports = await storage.getReportsByOfficial(user.id);
        if (reports.length === 0) {
          // If no assigned reports, show all reports for demo
          reports = await storage.getEmergencyReports();
        }
      }

      res.json({ reports });
    } catch (error) {
      console.error("Get reports error:", error);
      res.status(500).json({ message: "Failed to get reports" });
    }
  });

  app.get("/api/reports/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const report = await storage.getEmergencyReportById(req.params.id);
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      res.json({ report });
    } catch (error) {
      console.error("Get report error:", error);
      res.status(500).json({ message: "Failed to get report" });
    }
  });

  app.patch("/api/reports/:id/status", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { status, assignedTo } = req.body;
      const report = await storage.updateReportStatus(req.params.id, status, assignedTo);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      res.json({ report, message: "Report status updated successfully" });
    } catch (error) {
      console.error("Update report status error:", error);
      res.status(500).json({ message: "Failed to update report status" });
    }
  });

  app.post("/api/reports/:id/resolve", upload.single('verificationPhoto'), async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Verification photo required" });
      }

      const verificationData = {
        verificationPhotoUrl: `/uploads/${req.file.filename}`,
        verificationLatitude: parseFloat(req.body.latitude),
        verificationLongitude: parseFloat(req.body.longitude),
      };

      const report = await storage.resolveReport(req.params.id, verificationData);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      res.json({ report, message: "Report resolved successfully" });
    } catch (error) {
      console.error("Resolve report error:", error);
      res.status(500).json({ message: "Failed to resolve report" });
    }
  });

  // Map data routes
  app.get("/api/map/reports", async (req, res) => {
    try {
      const reports = await storage.getEmergencyReports();
      
      // Filter to include only location and basic info for map markers
      const mapData = reports.map(report => ({
        id: report.id,
        reportId: report.reportId,
        title: report.title,
        status: report.status,
        priority: report.priority,
        latitude: report.latitude,
        longitude: report.longitude,
        address: report.address,
        category: report.category,
        createdAt: report.createdAt,
      }));

      res.json({ reports: mapData });
    } catch (error) {
      console.error("Get map reports error:", error);
      res.status(500).json({ message: "Failed to get map data" });
    }
  });

  // Escalation routes
  app.get("/api/escalations/overdue", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const overdueReports = await storage.getOverdueReports();
      res.json({ reports: overdueReports });
    } catch (error) {
      console.error("Get overdue reports error:", error);
      res.status(500).json({ message: "Failed to get overdue reports" });
    }
  });

  // Static file serving for uploads
  app.use('/uploads', express.static('uploads'));

  const httpServer = createServer(app);
  return httpServer;
}
