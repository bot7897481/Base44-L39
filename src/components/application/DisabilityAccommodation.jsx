import React from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Heart } from "lucide-react";

export default function DisabilityAccommodation({ formData, updateFormData }) {
  const hasDisability = formData.has_disability || false;

  return (
    <div className="space-y-6">
      <Alert className="bg-blue-50 border-blue-200">
        <Heart className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          Local 39 is committed to providing reasonable accommodations for applicants with disabilities. 
          Your information will be kept confidential.
        </AlertDescription>
      </Alert>

      <div>
        <Label className="mb-3 block">Do you have a disability that requires accommodation? *</Label>
        <RadioGroup 
          value={hasDisability ? "yes" : "no"} 
          onValueChange={(value) => updateFormData({ has_disability: value === "yes" })}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="disability-yes" />
            <Label htmlFor="disability-yes" className="font-normal cursor-pointer">Yes</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="disability-no" />
            <Label htmlFor="disability-no" className="font-normal cursor-pointer">No</Label>
          </div>
        </RadioGroup>
      </div>

      {hasDisability && (
        <div>
          <Label htmlFor="disability_description">Please describe the accommodation you need *</Label>
          <Textarea
            id="disability_description"
            rows={5}
            placeholder="Describe the type of accommodation you require for the examination and training program..."
            value={formData.disability_description || ''}
            onChange={(e) => updateFormData({ disability_description: e.target.value })}
            className="mt-2"
          />
          <p className="text-sm text-slate-500 mt-2">
            Examples: Extended time for exam, separate testing room, screen reader, etc.
          </p>
        </div>
      )}
    </div>
  );
}