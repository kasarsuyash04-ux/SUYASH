import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PenLine, BarChart3, Users, BookOpen, Loader2, CheckCircle2, Clock } from "lucide-react";

function getGradeClass(grade) {
  const map = { "A+": "grade-aplus", A: "grade-a", B: "grade-b", C: "grade-c", D: "grade-d", E: "grade-e", F: "grade-f" };
  return map[grade] || "";
}

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [allMarks, setAllMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [studentsRes, subjectsRes, marksRes] = await Promise.all([
        api.get("/students"),
        api.get("/subjects"),
        api.get("/marks"),
      ]);
      setStudents(studentsRes.data);
      setSubjects(subjectsRes.data);
      setAllMarks(marksRes.data);
    } catch (error) {
      console.error("Failed to load data", error);
    } finally {
      setLoading(false);
    }
  };

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s.name]));
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s.name]));
  const totalPossible = students.length * subjects.length;
  const gradedCount = allMarks.length;
  const recentMarks = [...allMarks].sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "")).slice(0, 8);

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[60vh]" data-testid="teacher-dashboard-loading">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="teacher-dashboard">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Welcome back</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">{user?.name}</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400"><Users className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="font-chivo text-2xl font-bold">{students.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><BookOpen className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Subjects</p>
              <p className="font-chivo text-2xl font-bold">{subjects.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400"><CheckCircle2 className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Graded</p>
              <p className="font-chivo text-2xl font-bold">{gradedCount}<span className="text-sm text-muted-foreground font-normal">/{totalPossible}</span></p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400"><Clock className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="font-chivo text-2xl font-bold">{Math.max(0, totalPossible - gradedCount)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" onClick={() => navigate("/marks")} data-testid="goto-add-marks">
              <PenLine className="h-4 w-4 mr-2" /> Add / Edit Marks
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/results")} data-testid="goto-results">
              <BarChart3 className="h-4 w-4 mr-2" /> View Results & Rankings
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Recent Marks Entries</CardTitle>
          </CardHeader>
          <CardContent>
            {recentMarks.length > 0 ? (
              <div className="space-y-1">
                {recentMarks.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{studentMap[m.student_id] || "Student"}</p>
                      <p className="text-xs text-muted-foreground">{subjectMap[m.subject_id] || "Subject"}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-medium tabular-nums">{m.marks}/100</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(m.grade)}`}>{m.grade}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No marks entered yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {students.length > 0 && (
        <Card data-testid="students-overview-table">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Students Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Student</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Class</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Subjects Graded</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => {
                    const studentMarkCount = allMarks.filter((m) => m.student_id === s.id).length;
                    const isComplete = studentMarkCount >= subjects.length && subjects.length > 0;
                    return (
                      <TableRow key={s.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell><Badge variant="secondary">{s.class_name || "N/A"}</Badge></TableCell>
                        <TableCell className="text-center tabular-nums">{studentMarkCount}/{subjects.length}</TableCell>
                        <TableCell className="text-center">
                          {isComplete ? (
                            <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800">Complete</Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-600 dark:text-amber-400">Pending</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
