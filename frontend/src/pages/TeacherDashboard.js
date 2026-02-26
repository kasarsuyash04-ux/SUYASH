import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PenLine, BarChart3, Users, BookOpen } from "lucide-react";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [recentMarks, setRecentMarks] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [studentsRes, subjectsRes, marksRes] = await Promise.all([
        api.get("/students"),
        api.get("/subjects"),
        api.get("/marks"),
      ]);
      setStudents(studentsRes.data);
      setSubjects(subjectsRes.data);
      setRecentMarks(marksRes.data.slice(-10).reverse());
    } catch (error) {
      console.error("Failed to load data", error);
    }
  };

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s.name]));
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s.name]));

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="teacher-dashboard">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Welcome back</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">{user?.name}</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="font-chivo text-2xl font-bold">{students.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Subjects</p>
              <p className="font-chivo text-2xl font-bold">{subjects.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <PenLine className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Marks Entered</p>
              <p className="font-chivo text-2xl font-bold">{recentMarks.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-chivo">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" onClick={() => navigate("/marks")} data-testid="goto-add-marks">
              <PenLine className="h-4 w-4 mr-2" /> Add Marks
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/results")} data-testid="goto-results">
              <BarChart3 className="h-4 w-4 mr-2" /> View Results
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Recent Marks</CardTitle>
          </CardHeader>
          <CardContent>
            {recentMarks.length > 0 ? (
              <div className="space-y-2">
                {recentMarks.slice(0, 6).map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{studentMap[m.student_id] || "Student"}</p>
                      <p className="text-xs text-muted-foreground">{subjectMap[m.subject_id] || "Subject"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium tabular-nums">{m.marks}</span>
                      <Badge variant="secondary">{m.grade}</Badge>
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
    </div>
  );
}
