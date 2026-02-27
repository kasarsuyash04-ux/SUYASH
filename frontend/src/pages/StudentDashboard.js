import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { User, Award, TrendingUp, Trophy, Download, Loader2, Mail, BookOpen } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) loadResult();
  }, [user]);

  const loadResult = async () => {
    try {
      const res = await api.get("/results");
      const myResult = res.data.find((r) => r.student_id === user.id);
      setResult(myResult || null);
    } catch (error) {
      console.error("Failed to load result", error);
    } finally {
      setLoading(false);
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

  const downloadResultPDF = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("Student Result Card", 14, 22);
    doc.setFontSize(11);
    doc.text(`Name: ${result.student_name}`, 14, 34);
    doc.text(`Class: ${result.class_name || "N/A"}`, 14, 42);
    doc.text(`Email: ${result.email}`, 14, 50);
    doc.text(`Rank: #${result.rank} of ${result.total_ranked || "N/A"}`, 120, 34);
    doc.text(`Percentage: ${result.percentage}%`, 120, 42);
    doc.text(`CGPA: ${result.cgpa}`, 120, 50);
    doc.text(`Overall Grade: ${result.grade}`, 120, 58);
    autoTable(doc, {
      startY: 66,
      head: [["Subject", "Marks", "Grade", "GPA"]],
      body: result.subject_marks.map((m) => [m.subject_name, m.marks, m.grade, m.gpa]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [99, 102, 241] },
    });
    const tableEndY = doc.previousAutoTable?.finalY || 120;
    doc.setFontSize(10);
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, tableEndY + 14);
    doc.save(`result-${result.student_name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
    toast.success("Result card downloaded");
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 flex items-center justify-center min-h-[60vh]" data-testid="student-dashboard-loading">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8" data-testid="student-dashboard">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Student Portal</p>
          <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Welcome, {user?.name}</h1>
        </div>
        {result && (
          <Button onClick={downloadResultPDF} data-testid="download-result-btn" className="active:scale-95 transition-transform">
            <Download className="h-4 w-4 mr-2" /> Download Result
          </Button>
        )}
      </div>

      {/* Profile Card */}
      <Card data-testid="student-profile-card">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Name</p>
                <p className="text-sm font-medium mt-0.5">{user?.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Class</p>
                <p className="text-sm font-medium mt-0.5">{user?.class_name || "N/A"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold flex items-center gap-1"><Mail className="h-3 w-3" /> Email</p>
                <p className="text-sm font-medium mt-0.5 truncate">{user?.email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold flex items-center gap-1"><BookOpen className="h-3 w-3" /> Subjects</p>
                <p className="text-sm font-medium mt-0.5">{result?.subject_count || 0}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-5 text-center">
            <div className="mx-auto w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2"><Trophy className="h-5 w-5 text-primary" /></div>
            <p className="text-xs text-muted-foreground font-medium">Rank</p>
            <p className="font-chivo text-2xl font-bold mt-0.5">
              {result?.rank ? `#${result.rank}` : "N/A"}
              {result?.total_ranked && <span className="text-xs font-normal text-muted-foreground">/{result.total_ranked}</span>}
            </p>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-5 text-center">
            <div className="mx-auto w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-2"><Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /></div>
            <p className="text-xs text-muted-foreground font-medium">CGPA</p>
            <p className="font-chivo text-2xl font-bold mt-0.5">{result?.cgpa ?? "N/A"}</p>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-5 text-center">
            <div className="mx-auto w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center mb-2"><TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div>
            <p className="text-xs text-muted-foreground font-medium">Percentage</p>
            <p className="font-chivo text-2xl font-bold mt-0.5">{result?.percentage ? `${result.percentage}%` : "N/A"}</p>
          </CardContent>
        </Card>
        <Card className="hover:-translate-y-1 transition-transform duration-200">
          <CardContent className="p-5 text-center">
            <div className={`mx-auto w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${result?.grade ? "bg-blue-500/10" : "bg-muted"}`}>
              <span className={`font-chivo font-bold text-sm ${result?.grade ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground"}`}>
                {result?.grade || "--"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">Overall Grade</p>
            <p className="font-chivo text-2xl font-bold mt-0.5">
              {result?.grade ? (
                <span className={`inline-block px-3 py-0.5 rounded-full text-sm ${getGradeClass(result.grade)}`}>{result.grade}</span>
              ) : "N/A"}
            </p>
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
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(m.grade)}`}>{m.grade}</span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-medium">{m.gpa}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-muted/30 font-bold">
                      <TableCell>Average</TableCell>
                      <TableCell className="text-right tabular-nums">{result.percentage}%</TableCell>
                      <TableCell className="text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(result.grade)}`}>{result.grade}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{result.cgpa}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No marks recorded yet. Your results will appear here once graded.</p>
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
