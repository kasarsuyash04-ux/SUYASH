import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, GraduationCap, BookOpen, FileText } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const GRADE_ORDER = ["A+", "A", "B", "C", "D", "E", "F"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, studentsRes] = await Promise.all([
        api.get("/dashboard/stats"),
        api.get("/students"),
      ]);
      setStats(statsRes.data);
      setStudents(studentsRes.data);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    }
  };

  const gradeDist = stats?.grade_distribution
    ? GRADE_ORDER.filter((g) => stats.grade_distribution[g]).map((grade) => ({
        grade,
        count: stats.grade_distribution[grade] || 0,
      }))
    : [];

  const statCards = [
    { title: "Students", value: stats?.total_students ?? 0, icon: Users, color: "text-blue-600 dark:text-blue-400" },
    { title: "Teachers", value: stats?.total_teachers ?? 0, icon: GraduationCap, color: "text-emerald-600 dark:text-emerald-400" },
    { title: "Subjects", value: stats?.total_subjects ?? 0, icon: BookOpen, color: "text-amber-600 dark:text-amber-400" },
    { title: "Marks Entered", value: stats?.total_marks ?? 0, icon: FileText, color: "text-purple-600 dark:text-purple-400" },
  ];

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="admin-dashboard">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Overview</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <Card key={card.title} className="hover:-translate-y-1 transition-transform duration-200" data-testid={`stat-${card.title.toLowerCase()}`}>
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
        <Card className="lg:col-span-8" data-testid="grade-distribution-chart">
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
                No grade data yet. Start adding marks to see the distribution.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4" data-testid="recent-students-list">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Recent Students</CardTitle>
          </CardHeader>
          <CardContent>
            {students.length > 0 ? (
              <div className="space-y-1">
                {students.slice(0, 8).map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.email}</p>
                    </div>
                    <Badge variant="secondary" className="ml-2 shrink-0">{s.class_name || "N/A"}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No students added yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
