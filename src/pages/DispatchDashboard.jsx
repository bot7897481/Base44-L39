import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building2, Briefcase } from "lucide-react";

export default function DispatchDashboard() {
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  if (!user || (user.user_type !== "Admin" && user.user_type !== "Coordinator")) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <p className="text-slate-600">Access Denied</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Dispatch Management
          </h1>
          <p className="text-slate-600">
            Manage employer requests and candidate placement
          </p>
        </div>

        <Alert className="mb-6 bg-blue-50 border-blue-200">
          <Briefcase className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Dispatch management system is planned for Phase 3 of development.
            This module will automate matching qualified candidates with employer job openings.
          </AlertDescription>
        </Alert>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Dispatch Requests</CardTitle>
          </CardHeader>
          <CardContent className="p-12 text-center">
            <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No dispatch requests yet</p>
            <p className="text-sm text-slate-500 mt-2">
              Employer portal and dispatch workflow will be available in the next phase
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}