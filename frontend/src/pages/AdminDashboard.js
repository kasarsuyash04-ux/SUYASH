import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, GraduationCap, BookOpen, FileText, Loader2, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const GRADE_ORDER = ["A+", "A", "B", "C", "D", "E", "F"];

function getGradeClass(grade) {
  const map = { "A+": "grade-aplus", A: "grade-a", B: "grade-b", C: "grade-c", D: "grade-d", E: "grade-e", F: "grade-f" };
  return map[grade] || "";
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [statsRes, studentsRes, resultsRes] = await Promise.all([
        api.get("/dashboard/stats"),
        api.get("/students"),
        api.get("/results"),
      ]);
      setStats(statsRes.data);
      setStudents(studentsRes.data);
      setResults(resultsRes.data);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    } finally {
      setLoading(false);
    }
  };

  const gradeDist = stats?.grade_distribution
    ? GRADE_ORDER.filter((g) => stats.grade_distribution[g]).map((grade) => ({
        grade,
        count: stats.grade_distribution[grade] || 0,
      }))
    : [];

  const statCards = [
    { title: "Students", value: stats?.total_students ?? 0, icon: Users, color: "text-blue-600 dark:text-blue-400", path: "/students" },
    { title: "Teachers", value: stats?.total_teachers ?? 0, icon: GraduationCap, color: "text-emerald-600 dark:text-emerald-400", path: "/teachers" },
    { title: "Subjects", value: stats?.total_subjects ?? 0, icon: BookOpen, color: "text-amber-600 dark:text-amber-400", path: "/subjects" },
    { title: "Marks Entered", value: stats?.total_marks ?? 0, icon: FileText, color: "text-purple-600 dark:text-purple-400", path: "/marks" },
  ];

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[60vh]" data-testid="admin-dashboard-loading">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="admin-dashboard">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Overview</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <Card
            key={card.title}
            className="hover:-translate-y-1 transition-transform duration-200 cursor-pointer"
            onClick={() => navigate(card.path)}
            data-testid={`stat-${card.title.toLowerCase().replace(/\s/g, "-")}`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{card.title}</p>
                  <p className="font-chivo text-3xl font-bold tracking-tighter mt-1">{card.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-muted ${card.color}`}>
                  <card.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7" data-testid="grade-distribution-chart">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Grade Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {gradeDist.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={gradeDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="grade" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "13px",
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                No grade data yet. Start adding marks to see distribution.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5" data-testid="top-performers">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-chivo">Top Performers</CardTitle>
            {results.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => navigate("/results")} data-testid="view-all-results-btn">
                View All <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {results.length > 0 ? (
              <div className="space-y-1">
                {results.slice(0, 6).map((r) => (
                  <div key={r.student_id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-chivo text-sm font-bold text-muted-foreground tabular-nums w-5">#{r.rank}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{r.student_name}</p>
                        <p className="text-xs text-muted-foreground">{r.class_name || "N/A"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-chivo font-bold tabular-nums">{r.percentage}%</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(r.grade)}`}>{r.grade}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No results yet. Add marks to see performers.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card data-testid="recent-students-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-chivo">Recent Students</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate("/students")} data-testid="view-all-students-btn">
            Manage <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </CardHeader>
        <CardContent>
          {students.length > 0 ? (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Name</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Email</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Class</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.slice(0, 5).map((s) => (
                    <TableRow key={s.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-muted-foreground">{s.email}</TableCell>
                      <TableCell><Badge variant="secondary">{s.class_name || "N/A"}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No students added yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
