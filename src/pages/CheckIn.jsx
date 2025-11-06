
import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Camera, CheckCircle, User, Search, Hash } from "lucide-react";

export default function CheckIn() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [photoTaken, setPhotoTaken] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);

  const { data: applications = [] } = useQuery({
    queryKey: ['submitted-applications'],
    queryFn: () => base44.entities.Application.filter({ status: "Submitted" }, "-created_date"),
    initialData: []
  });

  const checkInMutation = useMutation({
    mutationFn: async ({ applicationId, photoUrl }) => {
      // Get next walk-in number based on existing check-ins
      const checkedInApps = await base44.entities.Application.list();
      const checkedIn = checkedInApps.filter(a => a.checked_in_at);
      const nextWalkInNumber = checkedIn.length + 1;

      await base44.entities.Application.update(applicationId, {
        walk_in_number: nextWalkInNumber,
        checked_in_at: new Date().toISOString(),
        applicant_photo_url: photoUrl,
        photo_locked: true // Lock photo immediately after check-in
      });

      return nextWalkInNumber;
    },
    onSuccess: (walkInNumber) => {
      setShowSuccess(true);
      setSelectedApplication(null);
      setPhotoTaken(false);
      setPhotoFile(null);
      setCameraActive(false);
      
      // Show success for 5 seconds then reset
      setTimeout(() => {
        setShowSuccess(false);
        setSearchQuery("");
      }, 5000);
    }
  });

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user", width: 1280, height: 720 } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      alert("Camera access denied. Please enable camera permissions.");
    }
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    if (canvas && video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        setPhotoFile(blob);
        setPhotoTaken(true);
        
        // Stop camera
        const stream = video.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach(track => track.stop());
        setCameraActive(false);
      }, 'image/jpeg', 0.95);
    }
  };

  const retakePhoto = () => {
    setPhotoTaken(false);
    setPhotoFile(null);
    startCamera();
  };

  const handleCheckIn = async () => {
    if (!photoFile) {
      alert("Please take a photo first");
      return;
    }

    // Upload photo
    const { file_url } = await base44.integrations.Core.UploadFile({ file: photoFile });
    
    // Complete check-in
    checkInMutation.mutate({
      applicationId: selectedApplication.id,
      photoUrl: file_url
    });
  };

  const filteredApplications = applications.filter(app => {
    if (!searchQuery) return false;
    const query = searchQuery.toLowerCase();
    return (
      app.application_number?.toString().includes(query) ||
      `${app.first_name} ${app.last_name}`.toLowerCase().includes(query) ||
      app.created_by?.toLowerCase().includes(query)
    );
  });

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-6">
        <Card className="max-w-2xl w-full border-none shadow-2xl">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
            <h1 className="text-4xl font-bold text-slate-900 mb-4">Check-In Complete!</h1>
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
              <p className="text-slate-600 mb-2">Your Walk-In Number:</p>
              <p className="text-7xl font-bold text-blue-600">
                #{checkInMutation.data}
              </p>
            </div>
            <p className="text-lg text-slate-700 mb-2">
              Please proceed to the verification desk with your documents
            </p>
            <p className="text-sm text-slate-500">
              Bring: Original diploma/GED and photo ID
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (selectedApplication && !photoTaken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center p-6">
        <Card className="max-w-4xl w-full border-none shadow-2xl">
          <CardHeader className="bg-blue-600 text-white">
            <CardTitle className="text-2xl">Take Your Photo</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <Alert className="mb-6">
              <Camera className="h-4 w-4" />
              <AlertDescription>
                Position yourself in the center of the frame. Make sure your face is clearly visible and well-lit.
              </AlertDescription>
            </Alert>

            <div className="bg-slate-900 rounded-xl overflow-hidden mb-6 aspect-video flex items-center justify-center">
              {!cameraActive ? (
                <Button 
                  onClick={startCamera}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 h-16 px-8 text-lg"
                >
                  <Camera className="w-6 h-6 mr-2" />
                  Start Camera
                </Button>
              ) : (
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedApplication(null);
                  if (cameraActive && videoRef.current) {
                    const stream = videoRef.current.srcObject;
                    const tracks = stream.getTracks();
                    tracks.forEach(track => track.stop());
                  }
                  setCameraActive(false);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={capturePhoto}
                disabled={!cameraActive}
                className="flex-1 bg-blue-600 hover:bg-blue-700 h-12 text-lg"
              >
                <Camera className="w-5 h-5 mr-2" />
                Capture Photo
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (selectedApplication && photoTaken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-6">
        <Card className="max-w-2xl w-full border-none shadow-2xl">
          <CardHeader className="bg-blue-600 text-white">
            <CardTitle className="text-2xl">Confirm Your Photo</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <div className="mb-6">
              <canvas 
                ref={canvasRef}
                className="w-full rounded-xl border-4 border-blue-200"
              />
            </div>

            <Alert className="mb-6 bg-blue-50 border-blue-200">
              <AlertDescription className="text-blue-800">
                <strong>Review your photo:</strong> Make sure your face is clearly visible. If not satisfied, click "Retake Photo".
              </AlertDescription>
            </Alert>

            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={retakePhoto}
                className="flex-1"
              >
                Retake Photo
              </Button>
              <Button
                onClick={handleCheckIn}
                disabled={checkInMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700 h-12 text-lg"
              >
                {checkInMutation.isPending ? "Checking In..." : "Complete Check-In"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-6">
      <Card className="max-w-3xl w-full border-none shadow-2xl">
        <CardHeader className="bg-blue-600 text-white p-8">
          <div className="text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-12 h-12 text-white" />
            </div>
            <CardTitle className="text-3xl mb-2">Document Verification Check-In</CardTitle>
            <p className="text-blue-100">Welcome to Local 39 Apprenticeship</p>
          </div>
        </CardHeader>
        <CardContent className="p-8">
          <Alert className="mb-8 bg-amber-50 border-amber-300">
            <AlertDescription className="text-amber-900">
              <strong>Before you start:</strong> Have your application number or email ready. You will take a photo for identification purposes.
            </AlertDescription>
          </Alert>

          <div className="mb-8">
            <Label htmlFor="search" className="text-lg mb-3 block">Find Your Application</Label>
            <div className="relative">
              <Search className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
              <Input
                id="search"
                placeholder="Enter your application number, name, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg"
                autoFocus
              />
            </div>
          </div>

          {filteredApplications.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 font-medium">Select your application:</p>
              {filteredApplications.map((app) => (
                <button
                  key={app.id}
                  onClick={() => setSelectedApplication(app)}
                  className="w-full p-6 border-2 border-slate-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Hash className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-bold text-xl text-slate-900">
                        {app.first_name} {app.last_name}
                      </p>
                      <p className="text-slate-600">
                        Application #{app.application_number} • {app.created_by}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {searchQuery && filteredApplications.length === 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                No application found. Please check your application number or email and try again.
              </AlertDescription>
            </Alert>
          )}

          <div className="mt-8 pt-8 border-t border-slate-200 text-center text-sm text-slate-500">
            <p>Need help? Ask a staff member at the front desk.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
