# Marks Master - Student Grading System PRD

## Original Problem Statement
Build a modern web-based Student Grading System with 3 login roles (Admin, Teacher, Student), automatic grade/GPA/CGPA calculation, CRUD management, PDF/Excel export, dark mode, and responsive design.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT with bcrypt password hashing

## User Personas
1. **Admin**: Full system access - manage students, teachers, subjects, view all results
2. **Teacher**: Add/edit marks, view student results
3. **Student**: View own marks, grades, GPA, CGPA, download results

## Core Requirements
- [x] Secure JWT-based login (3 roles)
- [x] Admin dashboard with stats & charts
- [x] CRUD operations: Students, Teachers, Subjects
- [x] Marks entry with auto grade/GPA calculation
- [x] Results page with ranking/merit list
- [x] PDF/Excel export
- [x] Dark mode toggle
- [x] Search functionality
- [x] Responsive design (mobile/tablet/desktop)
- [x] Auto-seed admin on startup

## What's Been Implemented (Feb 2026)
- Complete backend with all CRUD endpoints
- JWT authentication with 3 roles
- Grading: A+ (90-100, GPA 10), A (80-89, 9), B (70-79, 8), C (60-69, 7), D (50-59, 6), E (40-49, 5), F (<40, 0)
- Admin Dashboard with stat cards, grade distribution chart, recent students
- Teacher Dashboard with quick actions, recent marks
- Student Dashboard with profile, marks table, GPA/CGPA, grade pie chart
- All management pages (Students, Teachers, Subjects) with add/edit/delete
- Add Marks page with subject selection and inline marks entry
- Results page with ranking, sorting, search, PDF/Excel/Print export
- Dark mode with class strategy
- Professional UI with Chivo/Manrope fonts, indigo theme

## Default Credentials
- Admin: admin@grading.com / admin123

## Prioritized Backlog
### P0
- None (core complete)

### P1
- Bulk marks upload (CSV import)
- Student result download as PDF from student dashboard
- Performance trend graphs (multi-semester)
- Email notifications for results

### P2
- Teacher assignment to specific subjects/classes
- Semester/term management
- Custom grading scale configuration
- Student photo upload
- Attendance tracking integration
