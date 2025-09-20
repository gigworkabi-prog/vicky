# Disaster Management and Resolution App

## Overview

This is a full-stack emergency reporting and disaster management system that connects citizens with government officials for rapid disaster response. The application allows public users to report emergencies through photos and voice recordings, while government officials can manage and resolve these reports through a dedicated dashboard. The system features automatic AI-powered categorization, GPS verification, and escalation mechanisms to ensure timely response to critical situations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library with Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **State Management**: TanStack Query for server state management and data fetching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript for full-stack type safety
- **Session Management**: Express sessions with configurable storage
- **File Handling**: Multer middleware for photo and audio uploads with validation
- **API Design**: RESTful endpoints with proper error handling and response formatting

### Database Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless adapter
- **Schema**: Comprehensive schema covering users, emergency reports, OTP verification, and escalations
- **Migrations**: Automated migration system using Drizzle Kit

### Key Features & Data Models

#### User Management
- Dual user types: public citizens and government officials
- Phone-based OTP authentication system
- Role-based access control with different dashboard capabilities
- Government officials require additional verification with official ID numbers

#### Emergency Reporting System
- Multi-modal input: photo capture, voice recording, and GPS coordinates
- Automatic location detection with fallback mechanisms
- Report categorization (road, power, water, tree, fire, other)
- Unique report ID generation (EMP-001 format)
- Status tracking (pending, assigned, in_progress, resolved, escalated)

#### AI Integration Points
- Voice-to-text transcription for accessibility
- Image analysis for automatic problem categorization
- Language translation capabilities for Tamil-English conversion
- Intelligent routing to appropriate government departments

#### Verification & Resolution
- GPS-based verification system for report resolution
- Photo evidence requirement for closure
- Proximity validation (5-10 meter radius) for verification authenticity
- Automatic escalation after 3-day threshold

### Mobile & Offline Support
- Progressive Web App capabilities with offline functionality
- Location services integration with permission handling
- Network status monitoring with graceful degradation
- Offline data storage with sync capabilities
- Mobile-first responsive design

### File Management
- Local file storage in uploads directory
- Image and audio file validation and size limits
- Static file serving for uploaded content
- File type restrictions for security

### Development & Deployment
- Hot module replacement in development
- Build optimization with esbuild for production
- Environment-based configuration
- TypeScript strict mode for code quality
- Path aliases for clean imports

## External Dependencies

### Core Framework Dependencies
- **React 18**: Frontend framework with modern hooks
- **Express.js**: Backend web framework
- **TypeScript**: Type safety across the stack
- **Vite**: Fast build tool and development server

### Database & ORM
- **Neon Database**: Serverless PostgreSQL provider
- **Drizzle ORM**: Type-safe database toolkit
- **Drizzle Kit**: Migration and schema management

### UI & Styling
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Accessible component primitives
- **Lucide React**: Modern icon library
- **shadcn/ui**: Pre-built component system

### Data Fetching & State
- **TanStack Query**: Server state management
- **Wouter**: Lightweight routing library

### File Handling & Media
- **Multer**: File upload middleware
- **React Leaflet**: Interactive map components
- **Leaflet**: Open-source map library

### Authentication & Security
- **Express Session**: Session management
- **Zod**: Schema validation library
- **React Hook Form**: Form handling with validation

### Communication Services
- **SendGrid**: Email service for notifications
- **OTP Verification**: Phone-based authentication system

### Development Tools
- **TSX**: TypeScript execution for development
- **ESBuild**: Fast JavaScript bundler
- **PostCSS**: CSS processing with Autoprefixer
- **Replit Plugins**: Development environment enhancements