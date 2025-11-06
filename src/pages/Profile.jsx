
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { User, Shield, CheckCircle } from "lucide-react";

export default function Profile() {
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);

  const { data: user, isLoading } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const [formData, setFormData] = useState({
    user_type: user?.user_type || "Applicant",
    phone_number: user?.phone_number || "",
    company_name: user?.company_name || ""
  });

  React.useEffect(() => {
    if (user) {
      setFormData({
        user_type: user.user_type || "Applicant",
        phone_number: user.phone_number || "",
        company_name: user.company_name || ""
      });
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      await base44.auth.updateMe(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      // Reload page to update navigation
      setTimeout(() => window.location.reload(), 1000);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate(formData);
  };

  if (isLoading || !user) {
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            My Profile
          </h1>
          <p className="text-slate-600">
            Manage your account settings and role
          </p>
        </div>

        {showSuccess && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Profile updated successfully! Page will refresh...
            </AlertDescription>
          </Alert>
        )}

        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input value={user.full_name || ""} disabled className="bg-slate-100" />
                <p className="text-xs text-slate-500 mt-1">Set by the system</p>
              </div>
              <div>
                <Label>Email</Label>
                <Input value={user.email} disabled className="bg-slate-100" />
                <p className="text-xs text-slate-500 mt-1">Cannot be changed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit}>
          <Card className="mb-6 border-none shadow-lg">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Role & Permissions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <Alert className="mb-6 bg-amber-50 border-amber-200">
                <AlertDescription className="text-amber-900">
                  <strong>For Testing:</strong> Set your role to "Admin" or "Coordinator" to access the admin dashboard and test all administrative features.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="user_type">User Type / Role *</Label>
                  <Select 
                    value={formData.user_type} 
                    onValueChange={(value) => setFormData({...formData, user_type: value})}
                  >
                    <SelectTrigger id="user_type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Applicant">Applicant (Default)</SelectItem>
                      <SelectItem value="Admin">Admin (Full Access)</SelectItem>
                      <SelectItem value="Coordinator">Coordinator (Full Access)</SelectItem>
                      <SelectItem value="VerificationStaff">Verification Staff</SelectItem>
                      <SelectItem value="Proctor">Exam Proctor</SelectItem>
                      <SelectItem value="Employer">Employer</SelectItem>
                      <SelectItem value="UnionHall">Union Hall Staff</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">
                    {formData.user_type === "Applicant" && "Standard applicant account - can submit applications and take exams"}
                    {formData.user_type === "Admin" && "Full administrative access to all system features"}
                    {formData.user_type === "Coordinator" && "Manage applications, exams, dispatch, and indentures"}
                    {formData.user_type === "VerificationStaff" && "Verify applicant documents"}
                    {formData.user_type === "Proctor" && "Monitor and manage exam sessions"}
                    {formData.user_type === "Employer" && "Request apprentices and manage placements"}
                    {formData.user_type === "UnionHall" && "Approve employer dispatch requests"}
                  </p>
                </div>

                <div>
                  <Label htmlFor="phone_number">Phone Number</Label>
                  <Input
                    id="phone_number"
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                    placeholder="(555) 555-5555"
                  />
                </div>

                {formData.user_type === "Employer" && (
                  <div>
                    <Label htmlFor="company_name">Company Name</Label>
                    <Input
                      id="company_name"
                      value={formData.company_name}
                      onChange={(e) => setFormData({...formData, company_name: e.target.value})}
                      placeholder="Company Name"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button 
              type="submit" 
              disabled={updateProfileMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>

        <Card className="mt-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle>Quick Access</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-2">
              <p className="text-sm text-slate-600 mb-3">Based on your current role:</p>
              {(formData.user_type === "Admin" || formData.user_type === "Coordinator") && (
                <div className="space-y-2">
                  <Link to={createPageUrl("AdminDashboard")}>
                    <Button variant="outline" className="w-full justify-start">
                      Admin Dashboard →
                    </Button>
                  </Link>
                  <Link to={createPageUrl("Applications")}>
                    <Button variant="outline" className="w-full justify-start">
                      View All Applications →
                    </Button>
                  </Link>
                  <Link to={createPageUrl("ExamManagement")}>
                    <Button variant="outline" className="w-full justify-start">
                      Manage Exams →
                    </Button>
                  </Link>
                </div>
              )}
              {formData.user_type === "Applicant" && (
                <div className="space-y-2">
                  <Link to={createPageUrl("Apply")}>
                    <Button variant="outline" className="w-full justify-start">
                      Submit Application →
                    </Button>
                  </Link>
                  <Link to={createPageUrl("ApplicationStatus")}>
                    <Button variant="outline" className="w-full justify-start">
                      Check My Status →
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
