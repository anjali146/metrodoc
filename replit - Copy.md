# KMRL Document Management System

## Overview

This is an AI-powered Document Management System built specifically for Kochi Metro Rail Limited (KMRL). The application provides intelligent document processing with OCR capabilities, automatic Malayalam-English translation, smart categorization by department, and role-based access control. The system features a modern React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React with TypeScript**: Modern component-based architecture using functional components and hooks
- **UI Framework**: shadcn/ui component library built on Radix UI primitives with Tailwind CSS styling
- **Routing**: Wouter for client-side routing with protected routes
- **State Management**: TanStack Query for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Express.js Server**: RESTful API server with TypeScript support
- **Authentication**: Replit Auth integration with OpenID Connect for secure user authentication
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **File Upload**: Multer middleware for handling multipart file uploads
- **API Structure**: Role-based access control with user, document, alert, and dashboard endpoints

### Database Design
- **PostgreSQL Database**: Primary data store using Neon serverless PostgreSQL
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Structure**:
  - Users table with role-based permissions (admin, hr, legal, safety, engineering, procurement)
  - Documents table with status tracking (uploading, processing, processed, failed, archived)
  - Processing logs for AI workflow tracking
  - Alerts system for notifications
  - Sessions table for authentication state

### AI Processing Pipeline
- **OpenAI Integration**: GPT-5 model for OCR, translation, summarization, and classification
- **Document Processing Workflow**:
  1. OCR text extraction from images and PDFs
  2. Language detection and Malayalam-English translation
  3. Automatic summarization and key point extraction
  4. Smart department classification with confidence scoring
- **Processing Status Tracking**: Real-time status updates through the processing pipeline

### File Storage
- **Local File System**: Document storage in uploads directory with organized file naming
- **File Type Support**: PDF, Word documents, images, WhatsApp exports, and email files
- **Security**: File validation and size limits (50MB per file)

## External Dependencies

### Authentication & Security
- **Replit Auth**: OpenID Connect authentication provider
- **Session Storage**: PostgreSQL-based session management

### Database & ORM
- **Neon Database**: Serverless PostgreSQL hosting
- **Drizzle ORM**: Type-safe database toolkit with migration support

### AI & Processing
- **OpenAI API**: GPT-5 model for document processing capabilities
- **Multer**: File upload handling middleware

### UI & Styling
- **shadcn/ui**: Component library built on Radix UI primitives
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Unstyled, accessible UI primitives
- **TanStack Query**: Data fetching and state management

### Development Tools
- **TypeScript**: Type safety across frontend and backend
- **Vite**: Frontend build tool and development server
- **ESBuild**: Backend bundling for production deployment
- **Drizzle Kit**: Database migration and schema management tool