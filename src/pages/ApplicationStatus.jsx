
import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CheckCircle,
  Clock,
  Circle,
  FileText,
  Calendar,
  Trophy,
  Download
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_STEPS = [
  { key: "Submitted", label: "Application Submitted", icon: CheckCircle },
  { key: "VerificationPending", label: "Document Verification", icon: FileText },
  { key: "ExamScheduled", label: "Exam Scheduled", icon: Calendar },
  { key: "ExamCompleted", label: "Exam Completed", icon: CheckCircle },
  { key: "Ranked", label: "Ranking Published", icon: Trophy }
];

export default function ApplicationStatus() {
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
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

  const { data: applications, isLoading } = useQuery({
    queryKey: ['my-applications', user?.email],
    queryFn: () => base44.entities.Application.filter({ created_by: user?.email }, "-created_date"),
    enabled: !!user,
    initialData: []
  });

  const application = applications?.[0];

  const { data: ranking } = useQuery({
    queryKey: ['my-ranking', application?.id],
    queryFn: async () => {
      if (!application?.id) return null;
      const rankings = await base44.entities.Ranking.filter({ application_id: application.id });
      return rankings[0];
    },
    enabled: !!application?.id
  });

  const getStatusIndex = (status) => {
    return STATUS_STEPS.findIndex(step => step.key === status);
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-slate-900 mb-2">No Application Found</h2>
              <p className="text-slate-600 mb-6">
                You haven't submitted an application yet.
              </p>
              <Button onClick={() => window.location.href = createPageUrl("Apply")}>
                Start Application
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentStatusIndex = getStatusIndex(application.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Application Status
          </h1>
          <p className="text-slate-600">
            Welcome back, {user.full_name || user.email}
          </p>
        </div>

        {/* Application Number Card */}
        <Card className="mb-8 border-none shadow-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white">
          <CardContent className="p-8">
            <div className="text-center">
              <p className="text-blue-100 mb-2">Application Number</p>
              <h2 className="text-5xl font-bold mb-4">#{application.application_number}</h2>
              <div className="flex items-center justify-center gap-2">
                <Badge className="bg-white/20 text-white border-white/30">
                  {application.primary_location}
                </Badge>
                <Badge className="bg-white/20 text-white border-white/30">
                  Submitted {new Date(application.created_date).toLocaleDateString()}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Timeline */}
        <Card className="mb-8 border-none shadow-lg">
          <CardHeader>
            <CardTitle>Application Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {STATUS_STEPS.map((step, index) => {
                const isComplete = index <= currentStatusIndex;
                const isCurrent = index === currentStatusIndex;
                const Icon = step.icon;

                return (
                  <div key={step.key} className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isComplete ? 'bg-green-100' : 'bg-slate-100'
                    }`}>
                      {isComplete ? (
                        <Icon className="w-5 h-5 text-green-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 pt-1">
                      <p className={`font-medium ${isCurrent ? 'text-blue-600' : isComplete ? 'text-green-700' : 'text-slate-500'}`}>
                        {step.label}
                      </p>
                      {isCurrent && (
                        <p className="text-sm text-slate-600 mt-1">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Current step
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Ranking Results - Show if ranked */}
        {application.status === "Ranked" && ranking && (
          <Card className="mb-8 border-none shadow-xl bg-gradient-to-br from-green-50 to-blue-50">
            <CardHeader className="bg-gradient-to-r from-green-600 to-blue-600 text-white">
              <CardTitle className="text-2xl flex items-center gap-2">
                <Trophy className="w-6 h-6" />
                Your Exam Results
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="text-center">
                  <p className="text-sm text-slate-600 mb-2">Your Ranking</p>
                  <div className="bg-white rounded-xl p-6 shadow-lg border-2 border-green-300">
                    <p className="text-6xl font-bold text-green-600">#{ranking.combined_rank}</p>
                    <p className="text-sm text-slate-500 mt-2">Combined Rank</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Based on walk-in order & exam score
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-slate-600 mb-2">Exam Score</p>
                  <div className="bg-white rounded-xl p-6 shadow-lg border-2 border-blue-300">
                    <p className="text-6xl font-bold text-blue-600">{ranking.total_score}</p>
                    <p className="text-sm text-slate-500 mt-2">out of 126 points</p>
                  </div>
                  <Badge className="mt-3 bg-green-600 text-white">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Passing Score
                  </Badge>
                </div>
              </div>

              <Alert className="mt-6 bg-blue-50 border-blue-200">
                <AlertDescription className="text-blue-800">
                  <strong>Congratulations!</strong> You have been placed on the eligible candidates list for {application.primary_location}.
                  Your ranking is valid for 2 years. You will be contacted when apprenticeship opportunities become available.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}

        {/* Next Steps */}
        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {application.status === "Submitted" && (
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Document Verification</h3>
                <p className="text-slate-600 mb-3">
                  Visit one of our locations during walk-in hours to verify your documents:
                </p>
                <ul className="space-y-2 text-sm text-slate-700">
                  <li>• Dates: May 13-17 (same week as application period)</li>
                  <li>• Hours: 10:00 AM - 12:00 PM daily</li>
                  <li>• Bring: Original diploma/GED and photo ID</li>
                </ul>
              </div>
            )}

            {application.status === "ExamScheduled" && (
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Your Exam is Scheduled!</h3>
                <p className="text-slate-600 mb-4">
                  You have been assigned to an exam session. Click below to start your exam.
                </p>
                <Button
                  onClick={() => window.location.href = createPageUrl("TakeExam")}
                  className="bg-blue-600 hover:bg-blue-700 w-full h-12"
                >
                  Start Exam
                </Button>
              </div>
            )}

            {application.status === "ExamCompleted" && (
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Exam Completed</h3>
                <p className="text-slate-600">
                  Thank you for completing the exam! We are reviewing all exam results and will notify you of the outcome within 2 weeks via email.
                </p>
                <Alert className="mt-4 bg-blue-50 border-blue-200">
                  <AlertDescription className="text-blue-800">
                    <strong>What happens next:</strong>
                    <ul className="mt-2 space-y-1 text-sm">
                      <li>• Your exam will be scored by our team</li>
                      <li>• You'll receive an email with your results</li>
                      <li>• If you pass, you'll be placed on the eligible candidates list</li>
                      <li>• Rankings are based on walk-in order and exam score</li>
                    </ul>
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {/* The previous 'Ranked' next steps message is now handled by the new Ranking Results card's Alert. */}

            <Button variant="outline" className="w-full">
              <Download className="w-4 h-4 mr-2" />
              Download Application PDF
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
