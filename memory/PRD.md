# Marks Master - Student Grading System PRD

## Original Problem Statement
Build a complete Student Grading System with Admin, Teacher, and Student role-based authentication. 3 login roles, CRUD management, auto grade/GPA/CGPA calculation, PDF/Excel export, dark mode, search/filter, rankings.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI + Recharts + jsPDF + XLSX
- **Backend**: FastAPI (Python) with JWT auth
- **Database**: MongoDB
- **Auth**: JWT (24h expiry) + bcrypt password hashing

## User Personas
1. **Admin**: Full system access - manage students/teachers/subjects, view results/reports/rankings
2. **Teacher**: Add/edit marks (individual + bulk), view student results/progress
3. **Student**: View own marks, grades, GPA/CGPA, rank, download result card

## What's Been Implemented (Feb 2026)

### Backend (FastAPI)
- JWT auth with 3 roles (admin, teacher, student) + 24h token expiry
- Auto-seed admin on startup (admin@grading.com / admin123)
- CRUD: Students, Teachers, Subjects
- Individual + Bulk marks save endpoints
- Auto grade/GPA calculation (A+ to F scale)
- Results with global ranking (correct rank even for student view)
- Dashboard stats with grade distribution
- Rankings/merit list
- MongoDB indexes for performance

### Frontend (React)
- **Login Page**: Clean form with role-auto-detect, default credentials hint
- **Admin Dashboard**: 4 clickable stat cards, grade distribution bar chart, top performers with rank/grade badges, recent students table
- **Teacher Dashboard**: Student stats, grading progress tracker (complete/pending), quick actions, recent marks entries, students overview table
- **Student Dashboard**: Profile card (name/class/email/subjects), Rank/CGPA/Percentage/Overall Grade cards, subject marks table with average row, grade breakdown pie chart, PDF result card download
- **Manage Students**: Debounced search, CRUD table, add/edit dialog, delete confirmation, loading states
- **Manage Teachers**: CRUD table, subject assignment via dropdown, add/edit dialog
- **Manage Subjects**: CRUD table, add/edit dialog, delete confirmation (cascading marks delete)
- **Add Marks**: Subject selection dropdown, marks entry table with auto grade/GPA preview, Save individual + Save All Marks bulk button, status badges (Saved/Pending)
- **Results & Rankings**: Search + Class filter + Grade filter, sortable table (rank/name/percentage/CGPA), trophy icons for top 3, detail dialog with subject breakdown, Download Result Card PDF per student, PDF/Excel bulk export, Print
- **Dark Mode**: Full light/dark theme via next-themes with class strategy
- **Responsive**: Mobile hamburger menu (Sheet), tablet/desktop sidebar
- **Loading States**: Spinner on all pages during data fetch

### Grading Scale
| Marks | Grade | GPA |
|-------|-------|-----|
| 90-100 | A+ | 10 |
| 80-89 | A | 9 |
| 70-79 | B | 8 |
| 60-69 | C | 7 |
| 50-59 | D | 6 |
| 40-49 | E | 5 |
| <40 | F | 0 |

## Default Credentials
- Admin: admin@grading.com / admin123

## Prioritized Backlog
### P1
- Bulk CSV marks import
- Multi-semester/term management
- Performance trend graphs across terms
- Email notifications on result publish

### P2
- Custom grading scale configuration
- Student photo upload
- Attendance tracking
- Password reset flow
