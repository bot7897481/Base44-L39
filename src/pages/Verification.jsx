import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, CheckCircle, Clock, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Verification() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['verification-queue'],
    queryFn: () => base44.entities.Application.filter({
      status: "Submitted"
    }, "-created_date"),
    initialData: []
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const filteredApplications = applications.filter(app => 
    !searchQuery || 
    `${app.first_name} ${app.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.application_number?.toString().includes(searchQuery)
  );

  if (!user || (user.user_type !== "Admin" && user.user_type !== "Coordinator" && user.user_type !== "VerificationStaff")) {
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
            Document Verification Queue
          </h1>
          <p className="text-slate-600">
            {filteredApplications.length} applications pending verification
          </p>
        </div>

        <Card className="mb-6 border-none shadow-lg">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by name or application number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {isLoading ? (
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-slate-600">Loading applications...</p>
              </CardContent>
            </Card>
          ) : filteredApplications.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <p className="text-slate-900 font-semibold text-lg mb-2">All Caught Up!</p>
                <p className="text-slate-600">No applications pending verification</p>
              </CardContent>
            </Card>
          ) : (
            filteredApplications.map((app) => (
              <Card key={app.id} className="border-none shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-mono font-bold text-lg text-slate-900">
                          #{String(app.application_number).padStart(5, '0')}
                        </span>
                        <h3 className="text-xl font-semibold text-slate-900">
                          {app.first_name} {app.last_name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          Submitted {new Date(app.created_date).toLocaleDateString()}
                        </span>
                        <Badge variant="outline">{app.primary_location}</Badge>
                      </div>
                      <div className="mt-3 flex gap-2">
                        {app.diploma_url && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Diploma uploaded
                          </Badge>
                        )}
                        {app.photo_id_url && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            ID uploaded
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Link to={createPageUrl("ApplicationDetail") + `?id=${app.id}`}>
                      <Button className="bg-blue-600 hover:bg-blue-700">
                        Verify Documents
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}