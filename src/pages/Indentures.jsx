import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileSignature, FileText } from "lucide-react";

export default function Indentures() {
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
            Indenture Agreements
          </h1>
          <p className="text-slate-600">
            Manage apprenticeship indenture agreements and signatures
          </p>
        </div>

        <Alert className="mb-6 bg-blue-50 border-blue-200">
          <FileSignature className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Indenture processing system with digital signatures is planned for Phase 4 of development.
            This module will automate the three-party signature workflow for apprenticeship agreements.
          </AlertDescription>
        </Alert>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Indenture Agreements</CardTitle>
          </CardHeader>
          <CardContent className="p-12 text-center">
            <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No indentures yet</p>
            <p className="text-sm text-slate-500 mt-2">
              Indenture generation and signing workflow will be available in the next phase
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}