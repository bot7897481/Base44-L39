import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, FileText, Calendar, Trophy, Eye, AlertCircle, CheckCircle } from "lucide-react";

export default function AdminDashboard() {
  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['all-applications'],
    queryFn: () => base44.entities.Application.list("-created_date"),
    initialData: []
  });

  const stats = {
    total: applications.length,
    submitted: applications.filter(a => a.status === "Submitted").length,
    verified: applications.filter(a => a.status === "Verified" || a.status === "ExamScheduled").length,
    examCompleted: applications.filter(a => a.status === "ExamCompleted" || a.status === "Ranked").length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Admin Dashboard
          </h1>
          <p className="text-slate-600">
            Overview of the apprenticeship program
          </p>
        </div>

        {/* Quick Action Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Link to={createPageUrl("Applications")}>
            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow cursor-pointer bg-blue-50 border-l-4 border-l-blue-600">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-blue-600 font-semibold mb-1">REVIEW</p>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">All Applications</h3>
                    <p className="text-sm text-slate-600">View and manage all submitted applications</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 w-full">
                    View All Applications →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("Verification")}>
            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow cursor-pointer bg-amber-50 border-l-4 border-l-amber-600">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-amber-600 font-semibold mb-1">ACTION REQUIRED</p>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Verification Queue</h3>
                    <p className="text-sm text-slate-600">
                      {stats.submitted} applications pending document verification
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-amber-600 flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="mt-4">
                  <Button size="sm" className="bg-amber-600 hover:bg-amber-700 w-full">
                    Start Verifying →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("Rankings")}>
            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow cursor-pointer bg-green-50 border-l-4 border-l-green-600">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-green-600 font-semibold mb-1">VIEW</p>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Rankings</h3>
                    <p className="text-sm text-slate-600">View ranked candidates by location</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="mt-4">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 w-full">
                    View Rankings →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Workflow Guide */}
        <Card className="mb-8 border-none shadow-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white">
          <CardHeader>
            <CardTitle className="text-white">Application Review Workflow</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold">1</span>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Applicant Submits</h4>
                  <p className="text-sm text-blue-100">Application submitted online with documents</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold">2</span>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">You Verify Documents</h4>
                  <p className="text-sm text-blue-100">Review uploaded diploma and ID, mark as verified</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold">3</span>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Assign Exam</h4>
                  <p className="text-sm text-blue-100">System assigns exam session (coming in Phase 2)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold">4</span>
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Applicant Takes Exam</h4>
                  <p className="text-sm text-blue-100">Automatic scoring and ranking</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {[
            { label: "Total Applications", value: stats.total, icon: FileText, color: "blue" },
            { label: "Pending Verification", value: stats.submitted, icon: AlertCircle, color: "amber" },
            { label: "Verified", value: stats.verified, icon: CheckCircle, color: "green" },
            { label: "Exams Completed", value: stats.examCompleted, icon: Trophy, color: "purple" }
          ].map((stat, index) => (
            <Card key={index} className="border-none shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">{stat.label}</p>
                    <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-full bg-${stat.color}-100 flex items-center justify-center`}>
                    <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Applications */}
        <Card className="border-none shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Applications</CardTitle>
            <Link to={createPageUrl("Applications")}>
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {applications.slice(0, 10).map((app) => (
                <Link key={app.id} to={createPageUrl("ApplicationDetail") + `?id=${app.id}`}>
                  <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-mono font-semibold text-slate-900">
                          #{String(app.application_number).padStart(5, '0')}
                        </span>
                        <span className="font-medium text-slate-900">
                          {app.first_name} {app.last_name}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">
                        {app.primary_location} • {new Date(app.created_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={
                        app.status === "Submitted" ? "secondary" :
                        app.status === "Verified" ? "default" :
                        "outline"
                      }>
                        {app.status}
                      </Badge>
                      <Button size="sm" variant="ghost">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
              {applications.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No applications yet</p>
                  <p className="text-sm text-slate-500 mt-2">Applications will appear here once submitted</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}