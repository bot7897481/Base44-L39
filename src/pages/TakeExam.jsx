
import React, { useState, useEffect } from "react";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Clock, Flag, ArrowLeft, ArrowRight, CheckCircle, AlertCircle } from "lucide-react";

const SECTIONS = [
  { number: 1, name: "Reading Comprehension", totalQuestions: 25, timeMinutes: 25 },
  { number: 2, name: "Math Computation", totalQuestions: 15, timeMinutes: 9 },
  { number: 3, name: "Applied Mathematics", totalQuestions: 25, timeMinutes: 25 },
  { number: 4, name: "Language", totalQuestions: 25, timeMinutes: 18 },
  { number: 5, name: "Apprenticeship Aptitude", totalQuestions: 36, timeMinutes: 20 }
];

export default function TakeExam() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [examAttempt, setExamAttempt] = useState(null);
  const [currentSection, setCurrentSection] = useState(1);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [responses, setResponses] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [showRules, setShowRules] = useState(true);
  const [randomizedQuestions, setRandomizedQuestions] = useState({}); // Store randomized questions per section

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (error) {
        base44.auth.redirectToLogin(window.location.pathname);
      }
    };
    loadUser();
  }, []);

  const { data: application } = useQuery({
    queryKey: ['my-application', user?.email],
    queryFn: async () => {
      const apps = await base44.entities.Application.filter({ created_by: user.email }, "-created_date", 1);
      return apps[0];
    },
    enabled: !!user
  });

  const { data: allQuestions = [] } = useQuery({
    queryKey: ['all-questions'],
    queryFn: () => base44.entities.Question.list(),
    initialData: []
  });

  // Randomize and select questions for current section
  const currentSectionInfo = SECTIONS.find(s => s.number === currentSection);
  
  // The questions for the current section are expected to be in randomizedQuestions
  // after startExamMutation successfully completes.
  const sectionQuestions = randomizedQuestions[currentSection] || [];
  const currentQuestion = sectionQuestions[currentQuestionIndex];

  // Timer
  useEffect(() => {
    if (showRules || !currentSectionInfo) return;
    
    // Initialize timeRemaining for a new section if it's 0 (or not set)
    if (timeRemaining === 0) {
      setTimeRemaining(currentSectionInfo.timeMinutes * 60);
    }

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleSubmitSection();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentSection, showRules, currentSectionInfo, timeRemaining]); // Added timeRemaining to dependencies for clarity

  const startExamMutation = useMutation({
    mutationFn: async () => {
      // Randomize all questions when exam starts
      const randomized = {};
      SECTIONS.forEach(section => {
        const availableQuestions = allQuestions.filter(q => q.section_number === section.number);
        // Shuffle and select the required number
        const shuffled = [...availableQuestions].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, section.totalQuestions);
        randomized[section.number] = selected;
      });
      
      setRandomizedQuestions(randomized);
      
      const attempt = await base44.entities.ExamAttempt.create({
        application_id: application.id,
        exam_session_id: application.exam_session_id,
        started_at: new Date().toISOString(),
        status: "InProgress",
        current_section: 1
      });
      return attempt;
    },
    onSuccess: (attempt) => {
      setExamAttempt(attempt);
      setShowRules(false);
    }
  });

  const saveResponseMutation = useMutation({
    mutationFn: async ({ questionId, answer }) => {
      const question = allQuestions.find(q => q.id === questionId); // Use allQuestions here to find the original question for its correct answer
      await base44.entities.ExamResponse.create({
        exam_attempt_id: examAttempt.id,
        question_id: questionId,
        section_number: currentSection,
        question_number: currentQuestionIndex + 1,
        selected_answer: answer,
        is_correct: question.correct_answer === answer,
        answered_at: new Date().toISOString(),
        flagged: flaggedQuestions.has(questionId)
      });
    }
  });

  const handleAnswerSelect = (answer) => {
    setResponses({
      ...responses,
      [currentQuestion.id]: answer
    });
    saveResponseMutation.mutate({ questionId: currentQuestion.id, answer });
  };

  const handleSubmitSection = async () => {
    // Ensure all answers for the current section are saved before moving on
    // This is a simplified check; a more robust solution might wait for all pending mutations
    // or store responses locally and submit them in a batch.
    // For this implementation, we assume `saveResponseMutation` is quick enough.

    if (currentSection < 5) {
      // Move to next section
      setCurrentSection(prev => prev + 1);
      setCurrentQuestionIndex(0);
      setTimeRemaining(0); // Reset timer to trigger recalculation for next section
      setResponses({}); // Clear responses for the new section
      setFlaggedQuestions(new Set()); // Clear flagged questions for the new section
    } else {
      // Complete exam - calculate scores
      await completeExam();
    }
  };

  const completeExam = async () => {
    const examResponses = await base44.entities.ExamResponse.filter({ exam_attempt_id: examAttempt.id });
    
    const scores = {
      reading_score: examResponses.filter(r => r.section_number === 1 && r.is_correct).length,
      math_computation_score: examResponses.filter(r => r.section_number === 2 && r.is_correct).length,
      applied_math_score: examResponses.filter(r => r.section_number === 3 && r.is_correct).length,
      language_score: examResponses.filter(r => r.section_number === 4 && r.is_correct).length,
      aptitude_score: examResponses.filter(r => r.section_number === 5 && r.is_correct).length,
    };
    
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);

    await base44.entities.ExamAttempt.update(examAttempt.id, {
      ...scores,
      total_score: totalScore,
      completed_at: new Date().toISOString(),
      status: "Completed"
    });

    await base44.entities.Application.update(application.id, {
      status: "ExamCompleted"
    });

    // Create ranking entry (admin will review and calculate combined rank later)
    if (totalScore >= 72) {
      await base44.entities.Ranking.create({
        application_id: application.id,
        exam_attempt_id: examAttempt.id,
        location: application.primary_location,
        total_score: totalScore,
        application_number: application.application_number,
        combined_rank: 999, // Will be calculated by admin after walk-in number is entered
        is_passing: true,
        is_eligible: true,
        expires_at: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString()
      });
    } else {
      // Still create ranking entry for failed exams for record keeping
      await base44.entities.Ranking.create({
        application_id: application.id,
        exam_attempt_id: examAttempt.id,
        location: application.primary_location,
        total_score: totalScore,
        application_number: application.application_number,
        is_passing: false,
        is_eligible: false
      });
    }

    // Don't show score - just thank them
    alert("Thank you for completing the exam! We will review your results and notify you of the outcome within 2 weeks.");
    window.location.href = createPageUrl("ApplicationStatus");
  };

  if (!user || !application) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <p className="text-slate-600">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (application.status !== "ExamScheduled" && application.status !== "ExamCompleted") {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <p className="text-slate-900 font-semibold mb-2">Exam Not Available</p>
            <p className="text-slate-600">You haven't been assigned an exam yet.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showRules) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6 flex items-center justify-center">
        <Card className="max-w-3xl border-none shadow-xl">
          <CardHeader className="bg-blue-600 text-white">
            <CardTitle className="text-2xl">Local 39 Apprenticeship Examination</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Exam Rules and Instructions</h2>
            
            <div className="space-y-4 mb-8">
              <Alert>
                <AlertDescription>
                  <strong>Exam Structure:</strong> 5 sections, 126 total questions, approximately 97 minutes
                </AlertDescription>
              </Alert>

              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-900">
                  <strong>Randomized Questions:</strong> Each applicant receives a unique set of randomized questions to ensure fairness.
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                {SECTIONS.map(section => (
                  <div key={section.number} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="font-medium">Section {section.number}: {section.name}</span>
                    <Badge>{section.totalQuestions} questions • {section.timeMinutes} min</Badge>
                  </div>
                ))}
              </div>

              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important Rules:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Each section is timed - you cannot return once submitted</li>
                    <li>Timer will auto-submit when it reaches 0:00</li>
                    <li>No calculators, phones, or notes allowed</li>
                    <li>You can flag questions to review later within the same section</li>
                    <li>Questions are randomized for each test taker</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </div>

            <div className="flex items-center gap-3 mb-6">
              <Checkbox id="agree-rules" />
              <Label htmlFor="agree-rules" className="cursor-pointer">
                I have read and understand the exam rules. I am ready to begin.
              </Label>
            </div>

            <Button 
              onClick={() => startExamMutation.mutate()}
              disabled={startExamMutation.isPending}
              className="w-full bg-blue-600 hover:bg-blue-700 h-14 text-lg font-semibold"
            >
              {startExamMutation.isPending ? "Starting..." : "Begin Exam"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentQuestion) {
    // This case should ideally not be hit if randomizedQuestions are populated correctly and there are questions
    // but good for a fallback.
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <p className="text-slate-900 font-semibold mb-2">No Questions Available</p>
            <p className="text-slate-600">There are no questions in this section yet. Please contact the administrator.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const timerColor = timeRemaining < 60 ? 'text-red-600' : timeRemaining < 300 ? 'text-yellow-600' : 'text-green-600';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <Card className="mb-4 border-none shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">Section {currentSection}: {currentSectionInfo.name}</h2>
                <p className="text-sm text-slate-600">Question {currentQuestionIndex + 1} of {sectionQuestions.length}</p>
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${timerColor}`}>
                  <Clock className="w-5 h-5 inline mr-1" />
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </div>
                <p className="text-xs text-slate-500">Time Remaining</p>
              </div>
            </div>
            <Progress value={(currentQuestionIndex / sectionQuestions.length) * 100} className="mt-3" />
          </CardContent>
        </Card>

        {/* Question */}
        <Card className="mb-4 border-none shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Question {currentQuestionIndex + 1}</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const newFlagged = new Set(flaggedQuestions);
                  if (newFlagged.has(currentQuestion.id)) {
                    newFlagged.delete(currentQuestion.id);
                  } else {
                    newFlagged.add(currentQuestion.id);
                  }
                  setFlaggedQuestions(newFlagged);
                }}
                className={flaggedQuestions.has(currentQuestion.id) ? 'bg-yellow-100' : ''}
              >
                <Flag className="w-4 h-4 mr-2" />
                {flaggedQuestions.has(currentQuestion.id) ? 'Flagged' : 'Flag for Review'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <p className="text-lg mb-6 leading-relaxed">{currentQuestion.question_text}</p>
            
            <RadioGroup 
              value={responses[currentQuestion.id] || ''} 
              onValueChange={handleAnswerSelect}
            >
              <div className="space-y-3">
                {['A', 'B', 'C', 'D'].map(option => (
                  <div 
                    key={option}
                    className={`flex items-start space-x-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      responses[currentQuestion.id] === option 
                        ? 'border-blue-600 bg-blue-50' 
                        : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                    }`}
                    onClick={() => handleAnswerSelect(option)}
                  >
                    <RadioGroupItem value={option} id={`option-${option}`} className="mt-1" />
                    <Label htmlFor={`option-${option}`} className="flex-1 cursor-pointer font-normal text-base">
                      <strong>{option}.</strong> {currentQuestion[`option_${option.toLowerCase()}`]}
                    </Label>
                  </div>
                ))}
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Navigation */}
        <Card className="mb-4 border-none shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="outline"
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>

              {currentQuestionIndex < sectionQuestions.length - 1 ? (
                <Button
                  onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmitSection}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {currentSection < 5 ? 'Submit Section & Continue' : 'Submit Exam'}
                  <CheckCircle className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>

            {/* Question Navigator */}
            <div className="pt-4 border-t border-slate-200">
              <p className="text-sm text-slate-600 mb-2">Question Navigator:</p>
              <div className="flex flex-wrap gap-2">
                {sectionQuestions.map((q, index) => {
                  const isAnswered = responses[q.id];
                  const isFlagged = flaggedQuestions.has(q.id);
                  const isCurrent = index === currentQuestionIndex;
                  
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`w-10 h-10 rounded-lg font-semibold transition-all ${
                        isCurrent 
                          ? 'bg-blue-600 text-white ring-2 ring-blue-300' 
                          : isFlagged
                          ? 'bg-yellow-200 text-yellow-900 border-2 border-yellow-400'
                          : isAnswered
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
                  Answered
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-4 h-4 bg-yellow-200 border border-yellow-400 rounded"></div>
                  Flagged
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-4 h-4 bg-blue-600 rounded"></div>
                  Current
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
