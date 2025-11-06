
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, MapPin, Briefcase, GraduationCap } from "lucide-react";

export default function ReviewSubmit({ formData }) {
  const [agreedToTerms, setAgreedToTerms] = React.useState(false);

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-900">
            <CheckCircle className="w-5 h-5" />
            Review Your Application
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-blue-800">
            Please review all information carefully before submitting. You can go back to any section 
            to make changes using the section numbers at the top of the page.
          </p>
        </CardContent>
      </Card>

      {/* Personal Info Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-slate-500">Name:</span>
            <p className="font-medium">{formData.first_name} {formData.middle_name} {formData.last_name}</p>
          </div>
          <div>
            <span className="text-slate-500">Date of Birth:</span>
            <p className="font-medium">{formData.date_of_birth}</p>
          </div>
          <div>
            <span className="text-slate-500">Phone:</span>
            <p className="font-medium">{formData.phone_number}</p>
          </div>
          <div>
            <span className="text-slate-500">Email:</span>
            <p className="font-medium">{formData.email}</p>
          </div>
          <div className="md:col-span-2">
            <span className="text-slate-500">Address:</span>
            <p className="font-medium">
              {formData.address_line1} {formData.address_line2}<br />
              {formData.city}, {formData.state} {formData.zip_code}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Locations Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Location Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <span className="text-slate-500 text-sm">Primary Location:</span>
            <p className="font-semibold text-blue-600">{formData.primary_location}</p>
          </div>
          <div>
            <span className="text-slate-500 text-sm">Additional Areas:</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.location_sf && <Badge>San Francisco</Badge>}
              {formData.location_east_bay && <Badge>East Bay</Badge>}
              {formData.location_south_bay && <Badge>South Bay</Badge>}
              {formData.location_sacramento && <Badge>Sacramento</Badge>}
              {formData.location_fresno && <Badge>Fresno</Badge>}
              {formData.location_reno && <Badge>Reno</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Classifications Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Briefcase className="w-5 h-5" />
            Classifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {formData.classification_stationary && <Badge variant="secondary">Stationary Engineer</Badge>}
            {formData.classification_wastewater && <Badge variant="secondary">Wastewater Treatment</Badge>}
            {formData.classification_water_treatment && <Badge variant="secondary">Water Treatment</Badge>}
            {formData.classification_biomedical && <Badge variant="secondary">Biomedical Equipment</Badge>}
          </div>
        </CardContent>
      </Card>

      {/* Documents Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            {formData.diploma_url ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-700">Diploma/GED uploaded</span>
              </>
            ) : (
              <span className="text-red-600">Diploma/GED not uploaded</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {formData.photo_id_url ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-700">Photo ID uploaded</span>
              </>
            ) : (
              <span className="text-red-600">Photo ID not uploaded</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Code of Conduct */}
      <Card className="border-slate-300 bg-slate-50">
        <CardContent className="p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <Checkbox
                id="term1"
                checked={agreedToTerms}
                onCheckedChange={setAgreedToTerms}
              />
              <Label htmlFor="term1" className="cursor-pointer font-normal leading-relaxed">
                I will receive notification of my application number
              </Label>
            </div>
            <div className="flex items-start space-x-3">
              <Checkbox id="term2" checked disabled />
              <Label htmlFor="term2" className="font-normal leading-relaxed text-slate-600">
                I understand that this application process is subject to change
              </Label>
            </div>
            <div className="flex items-start space-x-3">
              <Checkbox id="term3" checked disabled />
              <Label htmlFor="term3" className="font-normal leading-relaxed text-slate-600">
                I agree to complete this process honestly and accurately
              </Label>
            </div>
          </div>

          {!agreedToTerms && (
            <Alert variant="destructive">
              <AlertDescription>
                You must agree to the code of conduct to submit your application
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
