# CampusConnect AI

AI-Powered Campus & Career Growth Platform for college students.

CampusConnect AI brings student profiles, campus events, placement drives, resume analysis, skill gaps, recommendations, notifications, and admin analytics into one product focused on better campus and career decisions.

## Tech Stack

- React + Vite + TypeScript frontend
- Express + TypeScript backend
- Prisma ORM with SQLite for local demo data
- JWT authentication and role-based authorization
- Deterministic AI-style recommendation, resume, and skill-gap engines built from real profile data

## Quick Start

```bash
npm install
npm run db:push
npm run seed
npm run dev
```

The frontend runs on `http://localhost:5173` and the backend on `http://localhost:4000`.

## Demo Accounts

- Student: `student@campusconnect.ai` / `password123`
- Organizer: `organizer@campusconnect.ai` / `password123`
- Placement Admin: `placement@campusconnect.ai` / `password123`
- Super Admin: `admin@campusconnect.ai` / `password123`
