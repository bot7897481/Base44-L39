import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function MilitaryService({ formData, updateFormData }) {
  const isVeteran = formData.is_veteran || false;

  return (
    <div className="space-y-6">
      <div>
        <Label className="mb-3 block">Are you a veteran? *</Label>
        <RadioGroup 
          value={isVeteran ? "yes" : "no"} 
          onValueChange={(value) => updateFormData({ is_veteran: value === "yes" })}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="yes" id="veteran-yes" />
            <Label htmlFor="veteran-yes" className="font-normal cursor-pointer">Yes</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="no" id="veteran-no" />
            <Label htmlFor="veteran-no" className="font-normal cursor-pointer">No</Label>
          </div>
        </RadioGroup>
      </div>

      {isVeteran && (
        <div className="space-y-4 p-5 bg-slate-50 rounded-lg border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-4">Military Service Details</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="military_entered_date">Month and Year Entered</Label>
              <Input
                id="military_entered_date"
                type="month"
                value={formData.military_entered_date?.substring(0, 7) || ''}
                onChange={(e) => updateFormData({ military_entered_date: e.target.value + '-01' })}
              />
            </div>
            
            <div>
              <Label htmlFor="military_separated_date">Month and Year Separated</Label>
              <Input
                id="military_separated_date"
                type="month"
                value={formData.military_separated_date?.substring(0, 7) || ''}
                onChange={(e) => updateFormData({ military_separated_date: e.target.value + '-01' })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="military_months_served">Total Months Served on Active Duty</Label>
            <Input
              id="military_months_served"
              type="number"
              min="0"
              value={formData.military_months_served || ''}
              onChange={(e) => updateFormData({ military_months_served: parseInt(e.target.value) || 0 })}
            />
          </div>
        </div>
      )}
    </div>
  );
}