
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ArrowLeft,
  FileText,
  MapPin,
  Briefcase,
  GraduationCap,
  CheckCircle,
  XCircle,
  Calendar,
  Mail,
  Phone,
  User,
  Camera,
  Save,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";

export default function ApplicationDetail() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const applicationId = urlParams.get('id');

  const [newStatus, setNewStatus] = useState("");
  const [notes, setNotes] = useState(""); // This variable is not used in the provided outline, keeping it as per original file
  const [diplomaVerified, setDiplomaVerified] = useState(false);
  const [idVerified, setIdVerified] = useState(false);
  const [selectedExamSession, setSelectedExamSession] = useState("");
  const [walkInNumber, setWalkInNumber] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [customDocName, setCustomDocName] = useState("");
  const [uploadingCustomDoc, setUploadingCustomDoc] = useState(false);
  const [retakingPhoto, setRetakingPhoto] = useState(false);

  const { data: application, isLoading } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: async () => {
      const apps = await base44.entities.Application.list();
      return apps.find(a => a.id === applicationId);
    },
    enabled: !!applicationId,
  });

  useEffect(() => {
    if (application) {
      setWalkInNumber(application.walk_in_number?.toString() || "");
      setAdminNotes(application.admin_notes || "");
    }
  }, [application]);

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: examSessions = [] } = useQuery({
    queryKey: ['exam-sessions'],
    queryFn: () => base44.entities.ExamSession.list("-session_date"),
    initialData: []
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status) => {
      await base44.entities.Application.update(applicationId, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      alert('Status updated successfully!');
    },
  });

  const verifyDocumentsMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Application.update(applicationId, {
        status: "Verified",
        verified_at: new Date().toISOString(),
        verified_by: user.email
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });

      // Send email notification
      base44.integrations.Core.SendEmail({
        to: application.created_by,
        subject: "Documents Verified - Local 39 Apprenticeship",
        body: `Dear ${application.first_name} ${application.last_name},

Your documents have been verified successfully!

Next Steps:
You will receive your exam assignment within the next few days.

Thank you,
Local 39 Training Department
(415) 285-3939`
      });

      alert('Documents verified! Email sent to applicant.');
    },
  });

  const assignExamMutation = useMutation({
    mutationFn: async (sessionId) => {
      const session = examSessions.find(s => s.id === sessionId);
      await base44.entities.Application.update(applicationId, {
        status: "ExamScheduled",
        exam_session_id: sessionId
      });
      
      // Send email notification
      await base44.integrations.Core.SendEmail({
        to: application.created_by,
        subject: "Exam Scheduled - Local 39 Apprenticeship",
        body: `Dear ${application.first_name} ${application.last_name},

Your exam has been scheduled!

Exam Details:
- Date: ${format(new Date(session.session_date), 'MMMM d, yyyy')}
- Time: ${session.start_time} - ${session.end_time}
- Location: ${session.location}
- Room: ${session.room_number}

Important Instructions:
- Arrive 15 minutes early
- Bring valid photo ID
- No phones, calculators, or notes allowed

The exam consists of 5 sections (126 total questions, approximately 97 minutes).

To access your exam, log into your applicant portal on exam day.

Good luck!

Local 39 Training Department
(415) 285-3939`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      alert('Exam assigned successfully! Email sent to applicant.');
    }
  });

  const updateWalkInNumberMutation = useMutation({
    mutationFn: async (number) => {
      await base44.entities.Application.update(applicationId, {
        walk_in_number: number !== "" ? parseInt(number) : null // Store null if empty
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      alert('Walk-in number saved successfully!');
    }
  });

  const updateAdminNotesMutation = useMutation({
    mutationFn: async (notes) => {
      await base44.entities.Application.update(applicationId, {
        admin_notes: notes
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      alert('Notes saved successfully!');
    }
  });

  const uploadCustomDocMutation = useMutation({
    mutationFn: async ({ file, docName }) => {
      setUploadingCustomDoc(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const existingDocs = application.custom_documents || [];
      const newDoc = {
        name: docName,
        url: file_url,
        uploaded_at: new Date().toISOString(),
        uploaded_by: user.email
      };
      
      await base44.entities.Application.update(applicationId, {
        custom_documents: [...existingDocs, newDoc]
      });
      setUploadingCustomDoc(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      setCustomDocName("");
      alert('Custom document uploaded successfully!');
    },
    onError: () => {
      setUploadingCustomDoc(false);
      alert('Error uploading document');
    }
  });

  const retakePhotoMutation = useMutation({
    mutationFn: async (file) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.Application.update(applicationId, {
        applicant_photo_url: file_url
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      setRetakingPhoto(false);
      alert('Photo updated successfully!');
    }
  });

  const lockPhotoMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Application.update(applicationId, {
        photo_locked: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', applicationId] });
      alert('Photo locked successfully!');
    }
  });

  const handleSaveWalkInNumber = () => {
    // Only save if it's a valid number or intentionally empty
    if (walkInNumber === "" || (!isNaN(walkInNumber) && parseInt(walkInNumber) >= 0)) {
      updateWalkInNumberMutation.mutate(walkInNumber);
    } else {
      alert("Please enter a valid number or leave it empty.");
    }
  };

  const handleSaveNotes = () => {
    updateAdminNotesMutation.mutate(adminNotes);
  };

  const handleCustomDocUpload = (e) => {
    const file = e.target.files?.[0];
    if (file && customDocName) {
      uploadCustomDocMutation.mutate({ file, docName: customDocName });
    } else if (!customDocName) {
      alert('Please enter a document name first');
    }
    e.target.value = null; // Clear the file input after selection
  };

  const handleRetakePhoto = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      retakePhotoMutation.mutate(file);
    }
    e.target.value = null; // Clear the file input after selection
  };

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

  if (isLoading || !application) {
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
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate(createPageUrl("Applications"))} className="gap-2 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Applications
          </Button>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Application #{String(application.application_number).padStart(5, '0')}
              </h1>
              <p className="text-slate-600 mt-1">
                {application.first_name} {application.middle_name} {application.last_name}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Submitted: {format(new Date(application.created_date), 'MMMM d, yyyy at h:mm a')}
              </p>
            </div>
            <Badge className="text-lg px-4 py-2">
              {application.status || "Submitted"}
            </Badge>
          </div>
        </div>

        {/* Action Required Alert */}
        {application.status === "Submitted" && (
          <Alert className="mb-6 bg-amber-50 border-amber-300">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-900">
              <strong>Action Required:</strong> This application needs document verification. Review the uploaded documents below and mark them as verified or rejected.
            </AlertDescription>
          </Alert>
        )}

        {/* Check-In Status & Photo */}
        {application.checked_in_at && (
          <Card className="mb-6 border-none shadow-lg bg-gradient-to-r from-green-50 to-blue-50">
            <CardHeader className="border-b border-green-200">
              <CardTitle className="flex items-center gap-2 text-green-800">
                <CheckCircle className="w-5 h-5" />
                Applicant Checked In
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Walk-In Number</p>
                  <p className="text-4xl font-bold text-green-700">#{application.walk_in_number}</p>
                  <p className="text-xs text-slate-500 mt-1">Auto-assigned</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Check-In Time</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {format(new Date(application.checked_in_at), 'MMM d, yyyy')}
                  </p>
                  <p className="text-sm text-slate-600">
                    {format(new Date(application.checked_in_at), 'h:mm a')}
                  </p>
                </div>
                {application.applicant_photo_url && (
                  <div>
                    <p className="text-sm text-slate-600 mb-2">Applicant Photo</p>
                    <div className="relative group">
                      <img 
                        src={application.applicant_photo_url} 
                        alt="Applicant"
                        className="w-32 h-32 object-cover rounded-lg border-2 border-green-300"
                      />
                      <a 
                        href={application.applicant_photo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center text-white text-sm"
                      >
                        View Full Size
                      </a>
                    </div>
                    {!application.photo_locked && application.status !== "ExamCompleted" && (
                      <div className="mt-2 space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleRetakePhoto}
                          className="hidden"
                          id="retake-photo"
                        />
                        <label htmlFor="retake-photo">
                          <Button size="sm" variant="outline" className="w-full" disabled={retakePhotoMutation.isPending} asChild>
                            <span>
                              <Camera className="w-3 h-3 mr-1" />
                              {retakePhotoMutation.isPending ? 'Uploading...' : 'Retake Photo'}
                            </span>
                          </Button>
                        </label>
                        <Button 
                          size="sm" 
                          onClick={() => lockPhotoMutation.mutate()}
                          disabled={lockPhotoMutation.isPending}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          Lock Photo
                        </Button>
                      </div>
                    )}
                    {application.photo_locked && (
                      <Badge className="mt-2 bg-green-600">Photo Locked</Badge>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Walk-in Number & Admin Notes */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-purple-50">
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Admin Notes & Manual Overrides
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {!application.checked_in_at && (
              <Alert className="bg-amber-50 border-amber-300">
                <AlertDescription className="text-amber-900">
                  <strong>Not Checked In:</strong> Applicant has not checked in on the iPad kiosk yet. They should use the check-in system first, or you can manually assign a walk-in number below.
                </AlertDescription>
              </Alert>
            )}

            <div>
              <Label htmlFor="walk-in-number">Walk-in Number (Manual Override)</Label>
              <div className="flex gap-3 mt-2">
                <Input
                  id="walk-in-number"
                  type="number"
                  value={walkInNumber}
                  onChange={(e) => setWalkInNumber(e.target.value)}
                  placeholder="Only use if applicant did not check in on iPad"
                  className="max-w-xs"
                />
                <Button 
                  onClick={handleSaveWalkInNumber}
                  disabled={updateWalkInNumberMutation.isPending}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  {updateWalkInNumberMutation.isPending ? "Saving..." : "Save Walk-in Number"}
                </Button>
              </div>
              {application?.walk_in_number && (
                <p className="text-sm text-green-600 mt-2">
                  <CheckCircle className="w-4 h-4 inline mr-1" />
                  Current walk-in number: #{application.walk_in_number}
                  {application.checked_in_at && " (Auto-assigned at check-in)"}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="admin-notes">Admin Notes / Notices</Label>
              <Textarea
                id="admin-notes"
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add any internal notes or notices about this applicant..."
                className="mt-2"
              />
              <div className="flex justify-end mt-3">
                <Button 
                  onClick={handleSaveNotes}
                  disabled={updateAdminNotesMutation.isPending}
                  variant="outline"
                >
                  {updateAdminNotesMutation.isPending ? "Saving..." : "Save Notes"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Update */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-blue-50">
            <CardTitle className="text-lg">Application Status</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Label>Update Status</Label>
                <Select value={newStatus || application.status} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Submitted">Submitted</SelectItem>
                    <SelectItem value="VerificationPending">Verification Pending</SelectItem>
                    <SelectItem value="Verified">Verified</SelectItem>
                    <SelectItem value="ExamScheduled">Exam Scheduled</SelectItem>
                    <SelectItem value="ExamCompleted">Exam Completed</SelectItem>
                    <SelectItem value="Ranked">Ranked</SelectItem>
                    <SelectItem value="Eligible">Eligible</SelectItem>
                    <SelectItem value="Dispatched">Dispatched</SelectItem>
                    <SelectItem value="Indentured">Indentured</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => newStatus && updateStatusMutation.mutate(newStatus)}
                disabled={!newStatus || newStatus === application.status || updateStatusMutation.isPending}
                className="mt-6"
              >
                {updateStatusMutation.isPending ? "Updating..." : "Update Status"}
              </Button>
            </div>
            <div className="mt-4 text-sm text-slate-600">
              <p>Submitted: {format(new Date(application.created_date), 'MMMM d, yyyy at h:mm a')}</p>
              {application.verified_at && (
                <p className="mt-1">Verified: {format(new Date(application.verified_at), 'MMMM d, yyyy at h:mm a')} by {application.verified_by}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Personal Information */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-slate-500">Full Name</p>
                <p className="font-medium text-slate-900">
                  {application.first_name} {application.middle_name} {application.last_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Date of Birth</p>
                <p className="font-medium text-slate-900">
                  {application.date_of_birth ? format(new Date(application.date_of_birth), 'MMMM d, yyyy') : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500">SSN (Last 4)</p>
                <p className="font-medium text-slate-900">***-**-{application.ssn_last_four}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Phone</p>
                <p className="font-medium text-slate-900 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  {application.phone_number}
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-slate-500">Email</p>
                <p className="font-medium text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  {application.created_by}
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-slate-500">Address</p>
                <p className="font-medium text-slate-900">
                  {application.address_line1}
                  {application.address_line2 && `, ${application.address_line2}`}
                  <br />
                  {application.city}, {application.state} {application.zip_code}
                  {application.county && <><br />County: {application.county}</>}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location Preferences */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Location Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="mb-4">
              <p className="text-sm text-slate-500 mb-2">Primary Location</p>
              <Badge className="text-base">{application.primary_location}</Badge>
            </div>
            <div>
              <p className="text-sm text-slate-500 mb-2">Additional Geographic Areas</p>
              <div className="flex flex-wrap gap-2">
                {application.location_sf && <Badge variant="outline">San Francisco</Badge>}
                {application.location_east_bay && <Badge variant="outline">East Bay</Badge>}
                {application.location_south_bay && <Badge variant="outline">South Bay</Badge>}
                {application.location_sacramento && <Badge variant="outline">Sacramento Area</Badge>}
                {application.location_fresno && <Badge variant="outline">Fresno Area</Badge>}
                {application.location_reno && <Badge variant="outline">Reno/Northern Nevada</Badge>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Classifications */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              Classification Interests
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-2">
              {application.classification_stationary && <Badge variant="secondary">Stationary Engineer</Badge>}
              {application.classification_wastewater && <Badge variant="secondary">Wastewater Treatment</Badge>}
              {application.classification_water_treatment && <Badge variant="secondary">Water Treatment</Badge>}
              {application.classification_biomedical && <Badge variant="secondary">Biomedical Equipment</Badge>}
            </div>
          </CardContent>
        </Card>

        {/* Documents Verification */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-amber-50">
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Document Verification
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <Alert className="mb-6 bg-blue-50 border-blue-200">
              <AlertDescription className="text-blue-800">
                <strong>Verification Instructions:</strong> Open each document to review. Ensure the diploma/GED is clearly legible and the ID matches the applicant's information. Check both boxes to enable the "Verify All Documents" button.
              </AlertDescription>
            </Alert>

            <div className="space-y-6">
              {/* Diploma */}
              <div className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-900">High School Diploma / GED</h4>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="diploma-verified"
                      checked={diplomaVerified}
                      onCheckedChange={setDiplomaVerified}
                    />
                    <Label htmlFor="diploma-verified" className="cursor-pointer">
                      Verified
                    </Label>
                  </div>
                </div>
                {application.diploma_url ? (
                  <div>
                    <a
                      href={application.diploma_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      View Document (Opens in New Tab)
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No document uploaded</p>
                )}
              </div>

              {/* Photo ID */}
              <div className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-900">Photo ID</h4>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="id-verified"
                      checked={idVerified}
                      onCheckedChange={setIdVerified}
                    />
                    <Label htmlFor="id-verified" className="cursor-pointer">
                      Verified
                    </Label>
                  </div>
                </div>
                {application.photo_id_url ? (
                  <div>
                    <a
                      href={application.photo_id_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      View Document (Opens in New Tab)
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No document uploaded</p>
                )}
              </div>

              {/* Verification Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <Button
                  onClick={() => verifyDocumentsMutation.mutate()}
                  disabled={!diplomaVerified || !idVerified || verifyDocumentsMutation.isPending}
                  className="bg-green-600 hover:bg-green-700 gap-2"
                  size="lg"
                >
                  <CheckCircle className="w-5 h-5" />
                  {verifyDocumentsMutation.isPending ? "Verifying..." : "Verify All Documents & Approve"}
                </Button>
                {application.status === "Verified" && (
                  <Badge variant="outline" className="px-4 py-2 bg-green-50 text-green-700 border-green-300">
                    <CheckCircle className="w-4 h-4 mr-1 inline" />
                    Documents Verified
                  </Badge>
                )}
              </div>
            </div>

            {/* Custom Documents Section */}
            <div className="mt-8 pt-8 border-t border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-4">Additional Documents</h4>
              
              <div className="space-y-4 mb-4">
                {application.custom_documents?.map((doc, index) => (
                  <div key={index} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-900">{doc.name}</p>
                        <p className="text-xs text-slate-500">
                          Uploaded {format(new Date(doc.uploaded_at), 'MMM d, yyyy')} by {doc.uploaded_by}
                        </p>
                      </div>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4" />
                        View
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6">
                <Label htmlFor="custom-doc-name">Document Name</Label>
                <Input
                  id="custom-doc-name"
                  value={customDocName}
                  onChange={(e) => setCustomDocName(e.target.value)}
                  placeholder="e.g., DD214, Birth Certificate, etc."
                  className="mt-2 mb-3"
                />
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleCustomDocUpload}
                  className="hidden"
                  id="custom-doc-upload"
                />
                <label htmlFor="custom-doc-upload">
                  <Button 
                    variant="outline" 
                    disabled={!customDocName || uploadingCustomDoc}
                    asChild
                  >
                    <span>
                      {uploadingCustomDoc ? 'Uploading...' : 'Upload Custom Document'}
                    </span>
                  </Button>
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Exam Assignment (if verified) */}
        {application.status === "Verified" && (
          <Card className="mb-6 border-none shadow-lg">
            <CardHeader className="bg-green-50">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Exam Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="exam-session-select">Select Exam Session *</Label>
                  <Select value={selectedExamSession} onValueChange={setSelectedExamSession} id="exam-session-select">
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an exam session..." />
                    </SelectTrigger>
                    <SelectContent>
                      {examSessions.filter(s => s.status === "Scheduled").map(session => (
                        <SelectItem key={session.id} value={session.id}>
                          {session.location} - {format(new Date(session.session_date), 'MMM d, yyyy')} at {session.start_time} (Room {session.room_number})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={() => selectedExamSession && assignExamMutation.mutate(selectedExamSession)}
                  disabled={!selectedExamSession || assignExamMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {assignExamMutation.isPending ? "Assigning..." : "Assign Exam & Notify Applicant"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {application.status === "ExamScheduled" && application.exam_session_id && (
          <Card className="mb-6 border-none shadow-lg">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Exam Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <Badge className="bg-blue-100 text-blue-800">Exam Assigned</Badge>
              <p className="text-sm text-slate-600 mt-2">
                This applicant has been assigned to an exam session. They will receive exam details via email.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Education & Employment */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Education & Employment
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-slate-500">Education Level</p>
                <p className="font-medium text-slate-900">{application.education_level || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Years Employed</p>
                <p className="font-medium text-slate-900">{application.years_employed || 'Not specified'}</p>
              </div>
              {application.recent_employer && (
                <>
                  <div>
                    <p className="text-sm text-slate-500">Recent Employer</p>
                    <p className="font-medium text-slate-900">{application.recent_employer}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Job Title</p>
                    <p className="font-medium text-slate-900">{application.job_title || 'N/A'}</p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Demographics */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle>Demographics</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-slate-500">Gender</p>
                <p className="font-medium text-slate-900">{application.gender || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Ethnicity</p>
                <p className="font-medium text-slate-900">{application.ethnicity || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Dependents</p>
                <p className="font-medium text-slate-900">{application.num_dependents ?? 'Not specified'}</p>
              </div>
              {application.is_veteran && (
                <div className="md:col-span-3">
                  <p className="text-sm text-slate-500">Military Service</p>
                  <Badge variant="outline" className="mt-1">Veteran</Badge>
                  {application.military_months_served && (
                    <p className="text-sm text-slate-600 mt-1">
                      {application.military_months_served} months served
                    </p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Contact Applicant */}
        <Card className="border-none shadow-lg">
          <CardHeader className="bg-slate-50">
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Contact Applicant
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex gap-3">
              <a href={`mailto:${application.created_by}`}>
                <Button variant="outline" className="gap-2">
                  <Mail className="w-4 h-4" />
                  Send Email
                </Button>
              </a>
              <a href={`tel:${application.phone_number}`}>
                <Button variant="outline" className="gap-2">
                  <Phone className="w-4 h-4" />
                  Call Applicant
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
