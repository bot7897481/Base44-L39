import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, FileText, CheckCircle, X, Loader2 } from "lucide-react";

export default function DocumentUpload({ formData, updateFormData, errors }) {
  const [uploading, setUploading] = useState({ diploma: false, id: false });

  const handleFileUpload = async (file, fieldName) => {
    setUploading(prev => ({ ...prev, [fieldName]: true }));
    
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      updateFormData({ [fieldName === 'diploma' ? 'diploma_url' : 'photo_id_url']: file_url });
    } catch (error) {
      console.error("Upload error:", error);
      alert("Error uploading file. Please try again.");
    }
    
    setUploading(prev => ({ ...prev, [fieldName]: false }));
  };

  const DocumentUploadBox = ({ label, fieldName, fileUrl, accept, maxSize, required }) => (
    <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 hover:border-blue-400 transition-colors">
      <Label className="block mb-3 font-semibold text-slate-900">
        {label} {required && "*"}
      </Label>
      
      {fileUrl ? (
        <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">File uploaded successfully</p>
              <a 
                href={fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-green-600 hover:text-green-700"
              >
                View uploaded file
              </a>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => updateFormData({ [fieldName === 'diploma' ? 'diploma_url' : 'photo_id_url']: '' })}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <div className="text-center">
          <input
            type="file"
            accept={accept}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                if (file.size > maxSize) {
                  alert(`File too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
                  return;
                }
                handleFileUpload(file, fieldName);
              }
            }}
            className="hidden"
            id={`upload-${fieldName}`}
          />
          <label 
            htmlFor={`upload-${fieldName}`}
            className="cursor-pointer block"
          >
            <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
              {uploading[fieldName] ? (
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              ) : (
                <Upload className="w-8 h-8 text-blue-600" />
              )}
            </div>
            <p className="font-medium text-slate-900 mb-1">
              {uploading[fieldName] ? "Uploading..." : "Click to upload"}
            </p>
            <p className="text-sm text-slate-500">
              PDF, JPG, or PNG • Max {maxSize / 1024 / 1024}MB
            </p>
          </label>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <Alert className="bg-blue-50 border-blue-200">
        <FileText className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          You must upload digital copies of your documents now. You'll bring the ORIGINAL documents 
          for verification during walk-in hours.
        </AlertDescription>
      </Alert>

      <DocumentUploadBox
        label="High School Diploma or GED Certificate"
        fieldName="diploma"
        fileUrl={formData.diploma_url}
        accept=".pdf,.jpg,.jpeg,.png"
        maxSize={10 * 1024 * 1024}
        required
      />

      {errors.diploma_url && (
        <p className="text-sm text-red-600">{errors.diploma_url}</p>
      )}

      <DocumentUploadBox
        label="Valid Photo ID (Driver's License, Passport, or State ID)"
        fieldName="id"
        fileUrl={formData.photo_id_url}
        accept=".pdf,.jpg,.jpeg,.png"
        maxSize={5 * 1024 * 1024}
        required
      />

      {errors.photo_id_url && (
        <p className="text-sm text-red-600">{errors.photo_id_url}</p>
      )}

      <Alert>
        <AlertDescription className="text-slate-700">
          <strong>Important:</strong> Documents must be clearly legible. Ensure all text is readable 
          and the entire document is visible in the scan or photo.
        </AlertDescription>
      </Alert>
    </div>
  );
}