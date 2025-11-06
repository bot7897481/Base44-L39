import React from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MapPin } from "lucide-react";

const LOCATIONS = [
  { value: "location_sf", label: "San Francisco" },
  { value: "location_east_bay", label: "East Bay" },
  { value: "location_south_bay", label: "South Bay" },
  { value: "location_sacramento", label: "Sacramento Area" },
  { value: "location_fresno", label: "Fresno Area" },
  { value: "location_reno", label: "Reno/Northern Nevada" }
];

export default function LocationPreferences({ formData, updateFormData, errors }) {
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="primary_location">Primary Training Location *</Label>
        <Select 
          value={formData.primary_location || ''} 
          onValueChange={(value) => updateFormData({ primary_location: value })}
        >
          <SelectTrigger className={errors.primary_location ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select your primary location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="San Francisco">San Francisco</SelectItem>
            <SelectItem value="Sacramento">Sacramento</SelectItem>
            <SelectItem value="Fresno">Fresno</SelectItem>
            <SelectItem value="Reno">Reno</SelectItem>
          </SelectContent>
        </Select>
        {errors.primary_location && (
          <p className="text-sm text-red-600 mt-1">{errors.primary_location}</p>
        )}
        <p className="text-sm text-slate-500 mt-1">This will be your main training center</p>
      </div>

      <div>
        <Label className="mb-3 block">Additional Geographic Areas (Select at least one) *</Label>
        <p className="text-sm text-slate-600 mb-4">
          These are areas where you're willing to accept apprenticeship positions
        </p>
        
        <div className="grid md:grid-cols-2 gap-4">
          {LOCATIONS.map((location) => (
            <div key={location.value} className="flex items-center space-x-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
              <Checkbox
                id={location.value}
                checked={formData[location.value] || false}
                onCheckedChange={(checked) => updateFormData({ [location.value]: checked })}
              />
              <Label 
                htmlFor={location.value}
                className="flex items-center gap-2 cursor-pointer flex-1 font-normal"
              >
                <MapPin className="w-4 h-4 text-blue-600" />
                {location.label}
              </Label>
            </div>
          ))}
        </div>
        
        {errors.locations && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{errors.locations}</AlertDescription>
          </Alert>
        )}
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <MapPin className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          Your primary location determines which ranking list you appear on. Additional geographic areas 
          determine which job opportunities you're eligible for during dispatch.
        </AlertDescription>
      </Alert>
    </div>
  );
}