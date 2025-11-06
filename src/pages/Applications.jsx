
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Download, Eye, ArrowUpDown, AlertCircle } from "lucide-react"; // Added AlertCircle
import { format } from "date-fns";

export default function Applications() {
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState("application_number");
  const [sortDirection, setSortDirection] = useState("desc");

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['all-applications'],
    queryFn: () => base44.entities.Application.list(`-${sortField}`),
    initialData: []
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const filteredApplications = applications.filter(app => {
    const matchesSearch = !searchQuery || 
      `${app.first_name} ${app.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.application_number?.toString().includes(searchQuery);
    
    const matchesLocation = locationFilter === "all" || app.primary_location === locationFilter;
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;

    return matchesSearch && matchesLocation && matchesStatus;
  });

  const handleExport = () => {
    const csv = [
      ["App #", "Name", "Email", "Phone", "Submitted", "Location", "Status"].join(","),
      ...filteredApplications.map(app => [
        app.application_number,
        `${app.first_name} ${app.last_name}`,
        app.created_by,
        app.phone_number,
        format(new Date(app.created_date), 'M/d/yyyy h:mm a'),
        app.primary_location,
        app.status
      ].join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `applications_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  // Calculate stats for the badge
  const stats = {
    submitted: applications.filter(app => app.status === "Submitted").length,
  };

  if (!user || (user.user_type !== "Admin" && user.user_type !== "Coordinator" && user.user_type !== "VerificationStaff")) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <p className="text-slate-600 mb-4">Access Denied</p>
            <p className="text-sm text-slate-500">You need admin privileges to view this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8"> {/* Added outer div for spacing */}
          <div className="flex items-center justify-between mb-4"> {/* Existing flex container */}
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                Applications Management
              </h1>
              <p className="text-slate-600">
                Review and manage all submitted applications
              </p>
            </div>
            <Button onClick={handleExport} variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Export to CSV
            </Button>
          </div>

          {/* Help Banner */}
          <Card className="bg-blue-50 border-blue-200 mb-6">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-blue-900 mb-1">How to Review Applications</h3>
                  <p className="text-sm text-blue-800">
                    Click on any application to view full details and verify documents. Applications marked as "Submitted" need document verification.
                    Once verified, applicants will be assigned exam sessions.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6 border-none shadow-lg">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search by name or application number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  <SelectItem value="San Francisco">San Francisco</SelectItem>
                  <SelectItem value="Sacramento">Sacramento</SelectItem>
                  <SelectItem value="Fresno">Fresno</SelectItem>
                  <SelectItem value="Reno">Reno</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Submitted">Submitted</SelectItem>
                  <SelectItem value="VerificationPending">Verification Pending</SelectItem>
                  <SelectItem value="Verified">Verified</SelectItem>
                  <SelectItem value="ExamScheduled">Exam Scheduled</SelectItem>
                  <SelectItem value="ExamCompleted">Exam Completed</SelectItem>
                  <SelectItem value="Ranked">Ranked</SelectItem>
                  <SelectItem value="Eligible">Eligible</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>All Applications ({filteredApplications.length})</span>
              {/* Added badge for applications needing verification */}
              <Badge variant="outline" className="text-base">
                {stats.submitted} need verification
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-slate-600">Loading applications...</p>
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-600">No applications found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">App #</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredApplications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-mono font-semibold">
                          #{String(app.application_number).padStart(5, '0')}
                        </TableCell>
                        <TableCell className="font-medium">
                          {app.first_name} {app.last_name}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {app.created_by}
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(app.created_date), 'M/d/yy h:mm a')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{app.primary_location}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={
                            app.status === "Verified" ? "default" :
                            app.status === "Submitted" ? "secondary" :
                            "outline"
                          }>
                            {app.status || "Submitted"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Link to={createPageUrl("ApplicationDetail") + `?id=${app.id}`}>
                            <Button size="sm" variant="ghost">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
