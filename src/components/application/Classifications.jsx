import React from "react";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Briefcase } from "lucide-react";

const CLASSIFICATIONS = [
  { 
    value: "classification_stationary", 
    label: "Stationary Engineer",
    description: "Operate and maintain building mechanical systems, boilers, HVAC"
  },
  { 
    value: "classification_wastewater", 
    label: "Wastewater Treatment Plant Operator",
    description: "Manage wastewater treatment processes and facility operations"
  },
  { 
    value: "classification_water_treatment", 
    label: "Water Treatment Plant Operator",
    description: "Ensure clean water supply through treatment and distribution systems"
  },
  { 
    value: "classification_biomedical", 
    label: "Biomedical Equipment Technician",
    description: "Install, maintain, and repair critical medical equipment"
  }
];

export default function Classifications({ formData, updateFormData, errors }) {
  return (
    <div className="space-y-6">
      <div>
        <Label className="mb-3 block text-lg">Classification Interests (Select at least one) *</Label>
        <p className="text-sm text-slate-600 mb-6">
          Choose which apprenticeship classifications you're interested in pursuing
        </p>
        
        <div className="space-y-4">
          {CLASSIFICATIONS.map((classification) => (
            <div 
              key={classification.value} 
              className="flex items-start space-x-4 p-5 border-2 border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50/50 transition-all duration-200"
            >
              <Checkbox
                id={classification.value}
                checked={formData[classification.value] || false}
                onCheckedChange={(checked) => updateFormData({ [classification.value]: checked })}
                className="mt-1"
              />
              <Label 
                htmlFor={classification.value}
                className="cursor-pointer flex-1 font-normal"
              >
                <div className="flex items-start gap-3">
                  <Briefcase className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900 mb-1">{classification.label}</div>
                    <div className="text-sm text-slate-600">{classification.description}</div>
                  </div>
                </div>
              </Label>
            </div>
          ))}
        </div>
        
        {errors.classifications && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{errors.classifications}</AlertDescription>
          </Alert>
        )}
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <Briefcase className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          You can select multiple classifications. During dispatch, employers will request specific 
          classifications, and you'll only be considered for positions matching your selections.
        </AlertDescription>
      </Alert>
    </div>
  );
}