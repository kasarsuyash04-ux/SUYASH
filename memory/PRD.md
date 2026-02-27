# Marks Master - Student Grading System PRD

## Original Problem Statement
Build a complete Student Grading System with separate login for Admin, Teacher, and Student roles. CRUD management, auto grade/GPA/CGPA calculation, PDF/Excel export, dark mode, search/filter, rankings.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI + Recharts + jsPDF + XLSX
- **Backend**: FastAPI (Python) with JWT auth + role validation
- **Database**: MongoDB
- **Auth**: JWT (24h expiry) + bcrypt + role-based portal validation

## What's Been Implemented (Feb 2026)

### Separate Role-Based Login System
- `/login` → Role selection page (3 cards: Admin/Teacher/Student)
- `/login/admin` → Admin Portal (indigo theme, shield icon, default credentials hint)
- `/login/teacher` → Teacher Portal (emerald theme, graduation cap icon)
- `/login/student` → Student Portal (amber theme, user icon)
- Backend validates role match on login — cross-role login is rejected with descriptive 403 error
- "Back to role selection" link on each portal
- Logout returns to role selection page

### Backend (FastAPI)
- JWT auth with 3 roles + 24h token expiry + role validation
- Auto-seed admin (admin@grading.com / admin123)
- CRUD: Students, Teachers, Subjects
- Individual + Bulk marks save (POST /api/marks/bulk)
- Auto grade/GPA calculation (A+ to F scale)
- Results with global ranking
- Dashboard stats with grade distribution
- Rankings/merit list

### Frontend (React + Shadcn)
- **Admin Dashboard**: Clickable stat cards, grade chart, top performers, recent students
- **Teacher Dashboard**: Stats, grading progress tracker, quick actions, students overview
- **Student Dashboard**: Profile card, Rank/CGPA/Percentage/Grade cards, marks table, pie chart, PDF download
- **CRUD Pages**: Students (debounced search), Teachers (subject assignment), Subjects
- **Add Marks**: Subject dropdown, marks entry with Save All bulk, auto grade preview
- **Results**: Search + Class/Grade filters, sortable, trophies, detail dialog, PDF/Excel/Print export
- **Dark Mode**, Loading States, Responsive (mobile hamburger sidebar)

## Default Credentials
- Admin: admin@grading.com / admin123

## Prioritized Backlog
### P1
- Bulk CSV marks import
- Multi-semester/term management
- Password reset flow

### P2
- Custom grading scale config
- Student photo upload
- Attendance tracking
