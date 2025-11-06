
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, BookOpen, Trash2, Upload, Download, AlertCircle } from "lucide-react";

const SECTIONS = [
  { number: 1, name: "Reading Comprehension", questions: 25, time: "25 min" },
  { number: 2, name: "Math Computation", questions: 15, time: "9 min" },
  { number: 3, name: "Applied Mathematics", questions: 25, time: "25 min" },
  { number: 4, name: "Language", questions: 25, time: "18 min" },
  { number: 5, name: "Apprenticeship Aptitude", questions: 36, time: "20 min" }
];

export default function QuestionBank() {
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [selectedSection, setSelectedSection] = useState(1);
  const [csvFile, setCsvFile] = useState(null);
  const [importStatus, setImportStatus] = useState("");
  const [newQuestion, setNewQuestion] = useState({
    section_number: 1,
    question_text: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_answer: "",
    difficulty_level: "Medium"
  });

  const { data: questions = [], isLoading } = useQuery({
    queryKey: ['questions'],
    queryFn: () => base44.entities.Question.list(),
    initialData: []
  });

  const addQuestionMutation = useMutation({
    mutationFn: (data) => base44.entities.Question.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      setShowAddDialog(false);
      setNewQuestion({
        section_number: 1,
        question_text: "",
        option_a: "",
        option_b: "",
        option_c: "",
        option_d: "",
        correct_answer: "",
        difficulty_level: "Medium"
      });
      alert("Question added successfully!");
    }
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: (id) => base44.entities.Question.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    }
  });

  const importQuestionsMutation = useMutation({
    mutationFn: async (file) => {
      setImportStatus("Uploading file...");
      
      // Upload the CSV file
      const uploadResult = await base44.integrations.Core.UploadFile({ file });
      
      setImportStatus("Processing CSV data...");
      
      // Extract data from CSV
      const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url: uploadResult.file_url,
        json_schema: {
          type: "object",
          properties: {
            section_number: { type: "number" },
            question_text: { type: "string" },
            option_a: { type: "string" },
            option_b: { type: "string" },
            option_c: { type: "string" },
            option_d: { type: "string" },
            correct_answer: { type: "string" },
            difficulty_level: { type: "string" }
          },
          required: ["section_number", "question_text", "option_a", "option_b", "option_c", "option_d", "correct_answer", "difficulty_level"]
        }
      });

      if (extractResult.status === "error") {
        throw new Error(extractResult.details);
      }

      const questionsData = Array.isArray(extractResult.output) ? extractResult.output : [extractResult.output];
      
      setImportStatus(`Importing ${questionsData.length} questions...`);
      
      // Import questions in batches of 50
      const batchSize = 50;
      for (let i = 0; i < questionsData.length; i += batchSize) {
        const batch = questionsData.slice(i, i + batchSize);
        await base44.entities.Question.bulkCreate(batch.map(q => ({
          ...q,
          is_active: true
        })));
        setImportStatus(`Imported ${Math.min(i + batchSize, questionsData.length)} of ${questionsData.length} questions...`);
      }

      return questionsData.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      setShowImportDialog(false);
      setCsvFile(null);
      setImportStatus("");
      alert(`Successfully imported ${count} questions!`);
    },
    onError: (error) => {
      setImportStatus(`Error: ${error.message}`);
    }
  });

  const handleAddQuestion = () => {
    addQuestionMutation.mutate(newQuestion);
  };

  const handleImportCSV = () => {
    if (csvFile) {
      importQuestionsMutation.mutate(csvFile);
    }
  };

  const downloadTemplate = () => {
    const csv = [
      ["section_number", "question_text", "option_a", "option_b", "option_c", "option_d", "correct_answer", "difficulty_level"].join(","),
      ["1", "Sample question text here", "Option A text", "Option B text", "Option C text", "Option D text", "A", "Medium"].join(","),
      ["2", "What is 5 + 3?", "6", "7", "8", "9", "C", "Easy"].join(",")
    ].join("\n");

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'question_import_template.csv';
    a.click();
    window.URL.revokeObjectURL(url); // Clean up the URL object
  };

  const sectionQuestions = questions.filter(q => q.section_number === selectedSection);
  const currentSection = SECTIONS.find(s => s.number === selectedSection);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
              Question Bank Management
            </h1>
            <p className="text-slate-600">
              Total: {questions.length} questions across all sections
            </p>
          </div>
          <div className="flex gap-3">
            <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Upload className="w-4 h-4" />
                  Import CSV
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Import Questions from CSV</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-900">
                      <strong>CSV Format Required:</strong>
                      <div className="mt-2 text-sm">
                        <p>Columns: <code className="font-mono bg-blue-100 p-1 rounded">section_number</code>, <code className="font-mono bg-blue-100 p-1 rounded">question_text</code>, <code className="font-mono bg-blue-100 p-1 rounded">option_a</code>, <code className="font-mono bg-blue-100 p-1 rounded">option_b</code>, <code className="font-mono bg-blue-100 p-1 rounded">option_c</code>, <code className="font-mono bg-blue-100 p-1 rounded">option_d</code>, <code className="font-mono bg-blue-100 p-1 rounded">correct_answer</code>, <code className="font-mono bg-blue-100 p-1 rounded">difficulty_level</code></p>
                        <p className="mt-1">• <code className="font-mono bg-blue-100 p-1 rounded">section_number</code>: 1-5 (integer)</p>
                        <p>• <code className="font-mono bg-blue-100 p-1 rounded">correct_answer</code>: A, B, C, or D</p>
                        <p>• <code className="font-mono bg-blue-100 p-1 rounded">difficulty_level</code>: Easy, Medium, or Hard</p>
                      </div>
                    </AlertDescription>
                  </Alert>

                  <Button variant="outline" onClick={downloadTemplate} className="w-full gap-2">
                    <Download className="w-4 h-4" />
                    Download CSV Template
                  </Button>

                  <div>
                    <Label htmlFor="csv-file-input">Select CSV File</Label>
                    <Input
                      id="csv-file-input"
                      type="file"
                      accept=".csv"
                      onChange={(e) => setCsvFile(e.target.files[0])}
                      className="mt-2"
                    />
                  </div>

                  {importStatus && (
                    <Alert>
                      <AlertDescription>{importStatus}</AlertDescription>
                    </Alert>
                  )}

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => {
                      setShowImportDialog(false);
                      setCsvFile(null);
                      setImportStatus("");
                    }}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleImportCSV}
                      disabled={!csvFile || importQuestionsMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {importQuestionsMutation.isPending ? "Importing..." : "Import Questions"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
                  <Plus className="w-4 h-4" />
                  Add Single Question
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Question</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Section *</Label>
                      <Select value={newQuestion.section_number.toString()} onValueChange={(val) => setNewQuestion({...newQuestion, section_number: parseInt(val)})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SECTIONS.map(s => (
                            <SelectItem key={s.number} value={s.number.toString()}>
                              Section {s.number}: {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Difficulty *</Label>
                      <Select value={newQuestion.difficulty_level} onValueChange={(val) => setNewQuestion({...newQuestion, difficulty_level: val})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Question Text *</Label>
                    <Textarea
                      rows={3}
                      value={newQuestion.question_text}
                      onChange={(e) => setNewQuestion({...newQuestion, question_text: e.target.value})}
                      placeholder="Enter the question..."
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Option A *</Label>
                      <Input
                        value={newQuestion.option_a}
                        onChange={(e) => setNewQuestion({...newQuestion, option_a: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Option B *</Label>
                      <Input
                        value={newQuestion.option_b}
                        onChange={(e) => setNewQuestion({...newQuestion, option_b: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Option C *</Label>
                      <Input
                        value={newQuestion.option_c}
                        onChange={(e) => setNewQuestion({...newQuestion, option_c: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>Option D *</Label>
                      <Input
                        value={newQuestion.option_d}
                        onChange={(e) => setNewQuestion({...newQuestion, option_d: e.target.value})}
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Correct Answer *</Label>
                    <Select value={newQuestion.correct_answer} onValueChange={(val) => setNewQuestion({...newQuestion, correct_answer: val})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select correct answer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">A</SelectItem>
                        <SelectItem value="B">B</SelectItem>
                        <SelectItem value="C">C</SelectItem>
                        <SelectItem value="D">D</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddQuestion}
                      disabled={!newQuestion.question_text || !newQuestion.option_a || !newQuestion.correct_answer || addQuestionMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {addQuestionMutation.isPending ? "Adding..." : "Add Question"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Section Selector */}
        <Card className="mb-6 border-none shadow-lg">
          <CardContent className="p-6">
            <Label className="mb-3 block">Select Section to View</Label>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {SECTIONS.map(section => {
                const count = questions.filter(q => q.section_number === section.number).length;
                return (
                  <button
                    key={section.number}
                    onClick={() => setSelectedSection(section.number)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      selectedSection === section.number
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-center">
                      <p className="font-bold text-lg mb-1">Section {section.number}</p>
                      <p className="text-xs text-slate-600 mb-2">{section.name}</p>
                      <Badge variant="outline">{count} questions</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Questions List */}
        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>
              Section {selectedSection}: {currentSection?.name} ({sectionQuestions.length} questions)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sectionQuestions.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No questions in this section yet</p>
                <p className="text-sm text-slate-500">Import CSV or add questions manually</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sectionQuestions.map((q, index) => (
                  <div key={q.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">Q{index + 1}</Badge>
                          <Badge>{q.difficulty_level}</Badge>
                          <Badge variant="outline" className="bg-green-50 text-green-700">
                            Answer: {q.correct_answer}
                          </Badge>
                        </div>
                        <p className="font-medium text-slate-900">{q.question_text}</p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => {
                          if (confirm('Delete this question?')) {
                            deleteQuestionMutation.mutate(q.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                    <div className="grid md:grid-cols-2 gap-2 text-sm">
                      <div className={`p-2 rounded ${q.correct_answer === 'A' ? 'bg-green-50 border border-green-200' : 'bg-slate-50'}`}>
                        <strong>A:</strong> {q.option_a}
                      </div>
                      <div className={`p-2 rounded ${q.correct_answer === 'B' ? 'bg-green-50 border border-green-200' : 'bg-slate-50'}`}>
                        <strong>B:</strong> {q.option_b}
                      </div>
                      <div className={`p-2 rounded ${q.correct_answer === 'C' ? 'bg-green-50 border border-green-200' : 'bg-slate-50'}`}>
                        <strong>C:</strong> {q.option_c}
                      </div>
                      <div className={`p-2 rounded ${q.correct_answer === 'D' ? 'bg-green-50 border border-green-200' : 'bg-slate-50'}`}>
                        <strong>D:</strong> {q.option_d}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
