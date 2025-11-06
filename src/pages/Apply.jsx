
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle, ArrowRight, ArrowLeft } from "lucide-react";

import PersonalInfo from "../components/application/PersonalInfo";
import LocationPreferences from "../components/application/LocationPreferences";
import Classifications from "../components/application/Classifications";
import EducationEmployment from "../components/application/EducationEmployment";
import MilitaryService from "../components/application/MilitaryService";
import Demographics from "../components/application/Demographics";
import DisabilityAccommodation from "../components/application/DisabilityAccommodation";
import DocumentUpload from "../components/application/DocumentUpload";
import ReviewSubmit from "../components/application/ReviewSubmit";

const SECTIONS = [
  "Personal Information",
  "Location Preferences",
  "Classifications",
  "Education & Employment",
  "Military Service",
  "Demographics",
  "Disability Accommodation",
  "Document Upload",
  "Review & Submit"
];

export default function Apply() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentSection, setCurrentSection] = useState(0);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        
        // Check if user already has an application
        const existingApps = await base44.entities.Application.filter({ created_by: currentUser.email }, "-created_date", 1);
        
        if (existingApps.length > 0) {
          // Redirect to application status if they already have an application
          navigate(createPageUrl("ApplicationStatus"));
          return;
        }
        
        setFormData(prev => ({
          ...prev,
          email: currentUser.email,
          first_name: prev.first_name || currentUser.full_name?.split(' ')[0] || '',
          last_name: prev.last_name || currentUser.full_name?.split(' ').slice(1).join(' ') || ''
        }));
      } catch (error) {
        base44.auth.redirectToLogin(window.location.pathname);
      }
    };
    loadUser();
  }, [navigate]);

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      // Get next application number
      const existingApps = await base44.entities.Application.list("-created_date", 1);
      const nextNumber = existingApps.length > 0 ? (existingApps[0].application_number || 0) + 1 : 1;
      
      return await base44.entities.Application.create({
        ...data,
        application_number: nextNumber,
        status: "Submitted"
      });
    },
    onSuccess: (application) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      
      // Send confirmation email
      base44.integrations.Core.SendEmail({
        to: application.email || user.email,
        subject: "Application Received - Local 39 Apprenticeship",
        body: `Dear ${application.first_name} ${application.last_name},

Thank you for submitting your application for the Local 39 Apprenticeship Program!

Your Application Details:
- Application Number: ${application.application_number}
- Submitted: ${new Date().toLocaleString()}
- Primary Location: ${application.primary_location}

Next Steps:
1. Bring your ORIGINAL documents for verification
2. Visit us during walk-in hours
3. Location addresses will be sent in a follow-up email

If you have questions, contact us at (415) 285-3939.

Thank you,
Local 39 Training Department`
      });
      
      navigate(createPageUrl("ApplicationStatus"));
    }
  });

  const updateFormData = (sectionData) => {
    setFormData(prev => ({ ...prev, ...sectionData }));
  };

  const validateSection = () => {
    // Basic validation - expand as needed
    const newErrors = {};
    
    if (currentSection === 0) {
      if (!formData.first_name) newErrors.first_name = "Required";
      if (!formData.last_name) newErrors.last_name = "Required";
      if (!formData.date_of_birth) newErrors.date_of_birth = "Required";
    }
    
    if (currentSection === 1) {
      if (!formData.primary_location) newErrors.primary_location = "Required";
      const hasLocation = formData.location_sf || formData.location_east_bay || 
                         formData.location_south_bay || formData.location_sacramento ||
                         formData.location_fresno || formData.location_reno;
      if (!hasLocation) newErrors.locations = "Select at least one geographic area";
    }
    
    if (currentSection === 2) {
      const hasClassification = formData.classification_stationary || 
                               formData.classification_wastewater ||
                               formData.classification_water_treatment || 
                               formData.classification_biomedical;
      if (!hasClassification) newErrors.classifications = "Select at least one classification";
    }

    if (currentSection === 7) {
      if (!formData.diploma_url) newErrors.diploma_url = "High school diploma or GED required";
      if (!formData.photo_id_url) newErrors.photo_id_url = "Valid photo ID required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextSection = () => {
    if (validateSection()) {
      setCurrentSection(prev => Math.min(prev + 1, SECTIONS.length - 1));
      window.scrollTo(0, 0);
    }
  };

  const prevSection = () => {
    setCurrentSection(prev => Math.max(prev - 1, 0));
    window.scrollTo(0, 0);
  };

  const handleSubmit = () => {
    if (validateSection()) {
      submitMutation.mutate(formData);
    }
  };

  const progress = ((currentSection + 1) / SECTIONS.length) * 100;

  const renderSection = () => {
    const props = { formData, updateFormData, errors };
    
    switch (currentSection) {
      case 0: return <PersonalInfo {...props} />;
      case 1: return <LocationPreferences {...props} />;
      case 2: return <Classifications {...props} />;
      case 3: return <EducationEmployment {...props} />;
      case 4: return <MilitaryService {...props} />;
      case 5: return <Demographics {...props} />;
      case 6: return <DisabilityAccommodation {...props} />;
      case 7: return <DocumentUpload {...props} />;
      case 8: return <ReviewSubmit formData={formData} />;
      default: return null;
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-6">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <p className="text-slate-600">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Apprenticeship Application
          </h1>
          <p className="text-slate-600">
            Complete all sections to submit your application
          </p>
        </div>

        {/* Progress */}
        <Card className="mb-6 border-none shadow-lg">
          <CardContent className="p-6">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">
                  Section {currentSection + 1} of {SECTIONS.length}: {SECTIONS[currentSection]}
                </span>
                <span className="text-sm font-semibold text-blue-600">
                  {Math.round(progress)}% Complete
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            
            <div className="flex flex-wrap gap-2">
              {SECTIONS.map((section, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSection(index)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    index === currentSection
                      ? 'bg-blue-600 text-white'
                      : index < currentSection
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {index < currentSection && <CheckCircle className="w-3 h-3 inline mr-1" />}
                  {index + 1}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Form Section */}
        <Card className="mb-6 border-none shadow-lg">
          <CardHeader className="border-b border-slate-200">
            <CardTitle className="text-2xl text-slate-900">
              {SECTIONS[currentSection]}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {renderSection()}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <Button
            variant="outline"
            onClick={prevSection}
            disabled={currentSection === 0}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </Button>
          
          {currentSection < SECTIONS.length - 1 ? (
            <Button onClick={nextSection} className="bg-blue-600 hover:bg-blue-700 gap-2">
              Next
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              disabled={submitMutation.isPending}
              className="bg-green-600 hover:bg-green-700 gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              {submitMutation.isPending ? "Submitting..." : "Submit Application"}
            </Button>
          )}
        </div>

        {Object.keys(errors).length > 0 && (
          <Alert variant="destructive" className="mt-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please fix the errors above before continuing
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
