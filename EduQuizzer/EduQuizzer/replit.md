# Overview

This is a Korean language learning web application that provides an interactive question bank system for studying Korean grammar, literature, and non-fiction texts. The application features a comprehensive question practice system with analytics, error tracking, daily goal setting, and **PDF-based mock exam integration** that allows users to upload real Korean SAT exam files and practice with authentic questions. Students can upload both question and answer PDF files to create structured practice sessions with automatic grading and performance tracking.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React + TypeScript SPA** - Single-page application using React with TypeScript for type safety
- **Wouter routing** - Lightweight client-side routing for navigation between dashboard, practice, and error notebook
- **Shadcn/ui component library** - Pre-built UI components with Radix UI primitives for consistent design
- **Tailwind CSS** - Utility-first CSS framework with custom Korean education theme colors
- **TanStack Query** - Server state management for API calls, caching, and synchronization

## Backend Architecture
- **Express.js REST API** - Node.js server handling authentication, questions, and user progress
- **Session-based authentication** - Express sessions with bcrypt password hashing for security
- **In-memory storage with interface** - IStorage interface with MemStorage implementation for development, designed to be easily swapped for database storage
- **RESTful endpoints** - Organized API routes for auth, questions, user answers, study sessions, and analytics

## Data Storage Solutions
- **PostgreSQL with Drizzle ORM** - Production database setup with Neon integration for scalable data storage
- **PDF document management** - Database schema supporting PDF file metadata, exam information, and document linking
- **Modular storage interface** - Abstract storage layer with DatabaseStorage implementation replacing in-memory storage
- **Schema-driven design** - Zod schemas defining data structures for users, questions, answers, sessions, goals, and PDF documents

## Authentication and Authorization
- **Session management** - Express session middleware with secure cookie configuration
- **Password security** - Bcrypt hashing for password storage and verification
- **Protected routes** - Middleware-based authentication checking for API endpoints
- **User registration and login** - Complete auth flow with validation and error handling

## External Dependencies
- **Neon Database** - Serverless PostgreSQL database for production data storage
- **Drizzle Kit** - Database migrations and schema management
- **React Hook Form** - Form handling with validation
- **Recharts** - Data visualization for learning analytics and weak area charts
- **Date-fns** - Date manipulation and formatting utilities
- **Vite development server** - Fast development build tool with HMR support

## PDF Mock Exam Integration
- **Multi-file upload system** - Multer-based PDF upload handling with file validation and storage management
- **Automatic exam processing** - Intelligent filename parsing to extract exam year, month, and subject information
- **Question generation** - Automatic creation of structured question placeholders for uploaded exam PDFs
- **Exam selection interface** - Tabbed dashboard with PDF upload and exam selection components
- **Session-based exam practice** - Practice page integration detecting selected PDF exams from sessionStorage
- **Document metadata tracking** - Complete audit trail of uploaded files with exam information and upload timestamps

The architecture supports a scalable Korean education platform with real-time progress tracking, comprehensive analytics, PDF-based mock exam integration, and an extensible question management system. The modular design allows for easy expansion of question types and learning categories while maintaining clean separation between frontend presentation and backend data management.