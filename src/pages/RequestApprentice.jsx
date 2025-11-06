import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Briefcase } from "lucide-react";

export default function RequestApprentice() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Request an Apprentice
          </h1>
          <p className="text-slate-600">
            Submit a request for a qualified apprentice candidate
          </p>
        </div>

        <Alert className="bg-blue-50 border-blue-200">
          <Briefcase className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Apprentice request form is planned for Phase 3 of development.
            For now, please contact the Local 39 office directly to request apprentices.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}