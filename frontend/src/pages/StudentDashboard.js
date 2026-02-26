import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { User, Award, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const GRADE_COLORS = {
  "A+": "#16a34a", A: "#22c55e", B: "#3b82f6",
  C: "#eab308", D: "#f97316", E: "#ef4444", F: "#dc2626",
};

function getGradeClass(grade) {
  const map = { "A+": "grade-aplus", A: "grade-a", B: "grade-b", C: "grade-c", D: "grade-d", E: "grade-e", F: "grade-f" };
  return map[grade] || "";
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (user?.id) loadResult();
  }, [user]);

  const loadResult = async () => {
    try {
      const res = await api.get(`/results/${user.id}`);
      setResult(res.data);
    } catch (error) {
      console.error("Failed to load result", error);
    }
  };

  const gradeData = result?.subject_marks
    ? Object.entries(
        result.subject_marks.reduce((acc, m) => {
          acc[m.grade] = (acc[m.grade] || 0) + 1;
          return acc;
        }, {})
      ).map(([grade, count]) => ({ grade, count, fill: GRADE_COLORS[grade] || "#94a3b8" }))
    : [];

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="student-dashboard">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Student Portal</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Welcome, {user?.name}</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/10 text-primary"><User className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Class</p>
              <p className="font-chivo text-xl font-bold">{user?.class_name || "N/A"}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Award className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">CGPA</p>
              <p className="font-chivo text-xl font-bold">{result?.cgpa ?? "N/A"}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400"><TrendingUp className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-muted-foreground">Percentage</p>
              <p className="font-chivo text-xl font-bold">{result?.percentage ? `${result.percentage}%` : "N/A"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8" data-testid="student-marks-table">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Subject Marks</CardTitle>
          </CardHeader>
          <CardContent>
            {result?.subject_marks?.length > 0 ? (
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-xs uppercase tracking-wider font-bold">Subject</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-right">Marks</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Grade</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-right">GPA</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.subject_marks.map((m) => (
                      <TableRow key={m.subject_id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium">{m.subject_name}</TableCell>
                        <TableCell className="text-right tabular-nums">{m.marks}</TableCell>
                        <TableCell className="text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(m.grade)}`}>
                            {m.grade}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-medium">{m.gpa}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No marks recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4" data-testid="grade-pie-chart">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">Grade Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {gradeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={gradeData} dataKey="count" nameKey="grade" cx="50%" cy="50%" outerRadius={80} label={({ grade }) => grade}>
                    {gradeData.map((entry, index) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No data available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
