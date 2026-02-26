import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Search, Download, FileText, FileSpreadsheet, Printer, Trophy, ChevronDown, ChevronUp } from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";

function getGradeClass(grade) {
  const map = { "A+": "grade-aplus", A: "grade-a", B: "grade-b", C: "grade-c", D: "grade-d", E: "grade-e", F: "grade-f" };
  return map[grade] || "";
}

export default function Results() {
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [sortField, setSortField] = useState("rank");
  const [sortDir, setSortDir] = useState("asc");

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const res = await api.get("/results");
      setResults(res.data);
    } catch (error) {
      toast.error("Failed to load results");
    }
  };

  const filtered = results
    .filter((r) =>
      r.student_name.toLowerCase().includes(search.toLowerCase()) ||
      r.class_name.toLowerCase().includes(search.toLowerCase()) ||
      r.email.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === "number") return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      return sortDir === "asc" ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
    });

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDir === "asc" ? <ChevronUp className="h-3 w-3 inline ml-1" /> : <ChevronDown className="h-3 w-3 inline ml-1" />;
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Student Results Report", 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30);
    doc.autoTable({
      startY: 36,
      head: [["Rank", "Name", "Class", "Subjects", "Percentage", "Grade", "CGPA"]],
      body: filtered.map((r) => [r.rank, r.student_name, r.class_name || "N/A", r.subject_count, `${r.percentage}%`, r.grade, r.cgpa]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [99, 102, 241] },
    });
    doc.save("student-results.pdf");
    toast.success("PDF exported");
  };

  const exportExcel = () => {
    const data = filtered.map((r) => ({
      Rank: r.rank,
      Name: r.student_name,
      Class: r.class_name || "N/A",
      Email: r.email,
      "Total Marks": r.total_marks,
      Subjects: r.subject_count,
      "Percentage (%)": r.percentage,
      Grade: r.grade,
      GPA: r.gpa,
      CGPA: r.cgpa,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Results");
    XLSX.writeFile(wb, "student-results.xlsx");
    toast.success("Excel exported");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 md:p-8 space-y-6" data-testid="results-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Reports</p>
          <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Results</h1>
        </div>
        <div className="flex gap-2 no-print flex-wrap">
          <Button variant="outline" size="sm" onClick={exportPDF} data-testid="export-pdf-btn">
            <FileText className="h-4 w-4 mr-1" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel} data-testid="export-excel-btn">
            <FileSpreadsheet className="h-4 w-4 mr-1" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint} data-testid="print-btn">
            <Printer className="h-4 w-4 mr-1" /> Print
          </Button>
        </div>
      </div>

      <Card className="no-print">
        <CardContent className="pt-6">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, class, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background"
              data-testid="search-results-input"
            />
          </div>
        </CardContent>
      </Card>

      <Card data-testid="results-table-card">
        <CardContent className="pt-6">
          {filtered.length > 0 ? (
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs uppercase tracking-wider font-bold cursor-pointer select-none" onClick={() => toggleSort("rank")}>
                      Rank <SortIcon field="rank" />
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold cursor-pointer select-none" onClick={() => toggleSort("student_name")}>
                      Student <SortIcon field="student_name" />
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold">Class</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-right cursor-pointer select-none" onClick={() => toggleSort("percentage")}>
                      Percentage <SortIcon field="percentage" />
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Grade</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-right cursor-pointer select-none" onClick={() => toggleSort("cgpa")}>
                      CGPA <SortIcon field="cgpa" />
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-wider font-bold text-center no-print">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.student_id} className="hover:bg-muted/50 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {r.rank <= 3 && <Trophy className={`h-4 w-4 ${r.rank === 1 ? "text-yellow-500" : r.rank === 2 ? "text-gray-400" : "text-amber-600"}`} />}
                          <span className="font-chivo font-bold tabular-nums">#{r.rank}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{r.student_name}</p>
                          <p className="text-xs text-muted-foreground">{r.email}</p>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="secondary">{r.class_name || "N/A"}</Badge></TableCell>
                      <TableCell className="text-right font-chivo font-bold tabular-nums">{r.percentage}%</TableCell>
                      <TableCell className="text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(r.grade)}`}>
                          {r.grade}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-chivo font-bold tabular-nums">{r.cgpa}</TableCell>
                      <TableCell className="text-center no-print">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedStudent(r)} data-testid={`view-detail-${r.student_id}`}>
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <Download className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No results found. Add marks to generate results.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-lg" data-testid="student-detail-dialog">
          <DialogHeader>
            <DialogTitle className="font-chivo">
              {selectedStudent?.student_name} - Detailed Result
            </DialogTitle>
            <DialogDescription>Subject-wise breakdown of marks, grades, and GPA.</DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-muted text-center">
                  <p className="text-xs text-muted-foreground">Percentage</p>
                  <p className="font-chivo text-xl font-bold">{selectedStudent.percentage}%</p>
                </div>
                <div className="p-3 rounded-lg bg-muted text-center">
                  <p className="text-xs text-muted-foreground">Grade</p>
                  <p className="font-chivo text-xl font-bold">{selectedStudent.grade}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted text-center">
                  <p className="text-xs text-muted-foreground">CGPA</p>
                  <p className="font-chivo text-xl font-bold">{selectedStudent.cgpa}</p>
                </div>
              </div>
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
                    {selectedStudent.subject_marks?.map((m) => (
                      <TableRow key={m.subject_id}>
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
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
