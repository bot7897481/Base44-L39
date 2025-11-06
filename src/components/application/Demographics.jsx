import React from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

const ETHNICITIES = [
  "White (Not of Hispanic Origin)",
  "Black (Not of Hispanic Origin)",
  "Hispanic",
  "Asian Indian",
  "Chinese",
  "Filipino",
  "Japanese",
  "Korean",
  "Vietnamese",
  "Other Asian",
  "Guamanian",
  "Samoan",
  "Hawaiian",
  "Other Pacific Islander",
  "American Indian or Alaskan Native",
  "Decline to State"
];

export default function Demographics({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <Alert className="bg-amber-50 border-amber-200">
        <Info className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800">
          These questions are required by California Labor Code for compliance reporting. 
          Your responses are confidential and used for statistical purposes only.
        </AlertDescription>
      </Alert>

      <div>
        <Label className="mb-3 block">Gender *</Label>
        <RadioGroup 
          value={formData.gender || ''} 
          onValueChange={(value) => updateFormData({ gender: value })}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Male" id="gender-male" />
            <Label htmlFor="gender-male" className="font-normal cursor-pointer">Male</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Female" id="gender-female" />
            <Label htmlFor="gender-female" className="font-normal cursor-pointer">Female</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Decline to State" id="gender-decline" />
            <Label htmlFor="gender-decline" className="font-normal cursor-pointer">Decline to State</Label>
          </div>
        </RadioGroup>
      </div>

      <div>
        <Label htmlFor="ethnicity">Ethnicity *</Label>
        <Select 
          value={formData.ethnicity || ''} 
          onValueChange={(value) => updateFormData({ ethnicity: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select ethnicity" />
          </SelectTrigger>
          <SelectContent>
            {ETHNICITIES.map(ethnicity => (
              <SelectItem key={ethnicity} value={ethnicity}>{ethnicity}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-slate-500 mt-1">Per California Labor Code requirements</p>
      </div>

      <div>
        <Label htmlFor="num_dependents">Number of Dependents *</Label>
        <Select 
          value={formData.num_dependents?.toString() || ''} 
          onValueChange={(value) => updateFormData({ num_dependents: parseInt(value) })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select number" />
          </SelectTrigger>
          <SelectContent>
            {[0, 1, 2, 3, 4, 5, 6].map(num => (
              <SelectItem key={num} value={num.toString()}>
                {num === 6 ? "6+" : num}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}