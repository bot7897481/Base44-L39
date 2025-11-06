import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EDUCATION_LEVELS = [
  "8th Grade or Less",
  "9th Grade",
  "10th Grade",
  "11th Grade",
  "12th Grade or GED",
  "1 Year of College",
  "2 Years of College",
  "3 Years of College",
  "4+ Years of College"
];

const YEARS_EMPLOYED = [
  "None",
  "Less than 1",
  "1 But Less Than 2 Years",
  "2 But Less Than 3 Years",
  "3 But Less Than 4 Years",
  "4 But Less Than 5 Years",
  "5 Years or More"
];

export default function EducationEmployment({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="education_level">Highest Education Level *</Label>
          <Select 
            value={formData.education_level || ''} 
            onValueChange={(value) => updateFormData({ education_level: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select education level" />
            </SelectTrigger>
            <SelectContent>
              {EDUCATION_LEVELS.map(level => (
                <SelectItem key={level} value={level}>{level}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="years_employed">Years of Employment *</Label>
          <Select 
            value={formData.years_employed || ''} 
            onValueChange={(value) => updateFormData({ years_employed: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select years employed" />
            </SelectTrigger>
            <SelectContent>
              {YEARS_EMPLOYED.map(years => (
                <SelectItem key={years} value={years}>{years}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6 mt-8">
        <h3 className="font-semibold text-slate-900 mb-4">Employment History (Optional)</h3>
        
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="recent_employer">Most Recent Employer</Label>
              <Input
                id="recent_employer"
                value={formData.recent_employer || ''}
                onChange={(e) => updateFormData({ recent_employer: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="job_title">Job Title</Label>
              <Input
                id="job_title"
                value={formData.job_title || ''}
                onChange={(e) => updateFormData({ job_title: e.target.value })}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="employment_start_date">Start Date</Label>
              <Input
                id="employment_start_date"
                type="date"
                value={formData.employment_start_date || ''}
                onChange={(e) => updateFormData({ employment_start_date: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="employment_end_date">End Date</Label>
              <Input
                id="employment_end_date"
                type="date"
                value={formData.employment_end_date || ''}
                onChange={(e) => updateFormData({ employment_end_date: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="job_duties">Job Duties</Label>
            <Textarea
              id="job_duties"
              rows={4}
              placeholder="Describe your responsibilities..."
              value={formData.job_duties || ''}
              onChange={(e) => updateFormData({ job_duties: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}