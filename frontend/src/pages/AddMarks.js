import { useState, useEffect } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Save, Check } from "lucide-react";

function getGrade(marks) {
  if (marks >= 90) return { grade: "A+", gpa: 10 };
  if (marks >= 80) return { grade: "A", gpa: 9 };
  if (marks >= 70) return { grade: "B", gpa: 8 };
  if (marks >= 60) return { grade: "C", gpa: 7 };
  if (marks >= 50) return { grade: "D", gpa: 6 };
  if (marks >= 40) return { grade: "E", gpa: 5 };
  return { grade: "F", gpa: 0 };
}

function getGradeClass(grade) {
  const map = { "A+": "grade-aplus", A: "grade-a", B: "grade-b", C: "grade-c", D: "grade-d", E: "grade-e", F: "grade-f" };
  return map[grade] || "";
}

export default function AddMarks() {
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [existingMarks, setExistingMarks] = useState({});
  const [marksInput, setMarksInput] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (selectedSubject) loadExistingMarks();
  }, [selectedSubject]);

  const loadInitial = async () => {
    try {
      const [subjectsRes, studentsRes] = await Promise.all([
        api.get("/subjects"),
        api.get("/students"),
      ]);
      setSubjects(subjectsRes.data);
      setStudents(studentsRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    }
  };

  const loadExistingMarks = async () => {
    try {
      const res = await api.get("/marks", { params: { subject_id: selectedSubject } });
      const map = {};
      const inputMap = {};
      res.data.forEach((m) => {
        map[m.student_id] = m;
        inputMap[m.student_id] = String(m.marks);
      });
      setExistingMarks(map);
      setMarksInput(inputMap);
    } catch (error) {
      console.error("Failed to load marks", error);
    }
  };

  const handleSave = async (studentId) => {
    const val = marksInput[studentId];
    const marks = parseFloat(val);
    if (isNaN(marks) || marks < 0 || marks > 100) {
      toast.error("Marks must be between 0 and 100");
      return;
    }
    setSavingId(studentId);
    try {
      const existing = existingMarks[studentId];
      if (existing) {
        await api.put(`/marks/${existing.id}`, { marks });
      } else {
        await api.post("/marks", { student_id: studentId, subject_id: selectedSubject, marks });
      }
      toast.success("Marks saved");
      await loadExistingMarks();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save marks");
    } finally {
      setSavingId(null);
    }
  };

  const handleInputChange = (studentId, value) => {
    setMarksInput((prev) => ({ ...prev, [studentId]: value }));
  };

  return (
    <div className="p-6 md:p-8 space-y-6" data-testid="add-marks-page">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-bold text-muted-foreground">Grading</p>
        <h1 className="font-chivo text-3xl font-bold tracking-tight mt-1">Add Marks</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-chivo">Select Subject</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedSubject} onValueChange={setSelectedSubject}>
            <SelectTrigger className="max-w-sm" data-testid="subject-select">
              <SelectValue placeholder="Choose a subject..." />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedSubject && (
        <Card data-testid="marks-entry-table">
          <CardHeader>
            <CardTitle className="text-lg font-chivo">
              Enter Marks - {subjects.find((s) => s.id === selectedSubject)?.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {students.length > 0 ? (
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-xs uppercase tracking-wider font-bold">Student</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold">Class</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold w-28">Marks (0-100)</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Grade</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-center">GPA</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-center">Status</TableHead>
                      <TableHead className="text-xs uppercase tracking-wider font-bold text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => {
                      const val = marksInput[student.id] || "";
                      const numVal = parseFloat(val);
                      const gradeInfo = !isNaN(numVal) && numVal >= 0 && numVal <= 100 ? getGrade(numVal) : null;
                      const hasExisting = !!existingMarks[student.id];

                      return (
                        <TableRow key={student.id} className="hover:bg-muted/50 transition-colors">
                          <TableCell className="font-medium">{student.name}</TableCell>
                          <TableCell className="text-muted-foreground">{student.class_name || "N/A"}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              value={val}
                              onChange={(e) => handleInputChange(student.id, e.target.value)}
                              className="w-20 text-center tabular-nums bg-background"
                              placeholder="--"
                              data-testid={`marks-input-${student.id}`}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            {gradeInfo ? (
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getGradeClass(gradeInfo.grade)}`}>
                                {gradeInfo.grade}
                              </span>
                            ) : <span className="text-muted-foreground text-sm">--</span>}
                          </TableCell>
                          <TableCell className="text-center tabular-nums font-medium">
                            {gradeInfo ? gradeInfo.gpa : "--"}
                          </TableCell>
                          <TableCell className="text-center">
                            {hasExisting ? (
                              <Badge variant="secondary" className="text-xs"><Check className="h-3 w-3 mr-1" />Saved</Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => handleSave(student.id)}
                              disabled={savingId === student.id || !val}
                              data-testid={`save-marks-${student.id}`}
                              className="active:scale-95 transition-transform"
                            >
                              <Save className="h-3.5 w-3.5 mr-1" />
                              {savingId === student.id ? "..." : "Save"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No students found. Add students first.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
