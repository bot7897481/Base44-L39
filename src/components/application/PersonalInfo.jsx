
import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function PersonalInfo({ formData, updateFormData, errors }) {
  const handleChange = (field, value) => {
    updateFormData({ [field]: value });
  };

  // Format phone number as user types (flexible format)
  const handlePhoneChange = (value) => {
    // Remove all non-numeric characters
    const cleaned = value.replace(/\D/g, '');
    handleChange('phone_number', cleaned);
  };

  // Display phone in readable format
  const formatPhoneDisplay = (phone) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6) return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="first_name">First Name *</Label>
          <Input
            id="first_name"
            value={formData.first_name || ''}
            onChange={(e) => handleChange('first_name', e.target.value)}
            className={errors.first_name ? 'border-red-500' : ''}
          />
          {errors.first_name && (
            <p className="text-sm text-red-600 mt-1">{errors.first_name}</p>
          )}
        </div>
        
        <div>
          <Label htmlFor="middle_name">Middle Name</Label>
          <Input
            id="middle_name"
            value={formData.middle_name || ''}
            onChange={(e) => handleChange('middle_name', e.target.value)}
          />
        </div>
        
        <div>
          <Label htmlFor="last_name">Last Name *</Label>
          <Input
            id="last_name"
            value={formData.last_name || ''}
            onChange={(e) => handleChange('last_name', e.target.value)}
            className={errors.last_name ? 'border-red-500' : ''}
          />
          {errors.last_name && (
            <p className="text-sm text-red-600 mt-1">{errors.last_name}</p>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="date_of_birth">Date of Birth *</Label>
          <Input
            id="date_of_birth"
            type="date"
            value={formData.date_of_birth || ''}
            onChange={(e) => handleChange('date_of_birth', e.target.value)}
            className={errors.date_of_birth ? 'border-red-500' : ''}
          />
          <p className="text-xs text-slate-500 mt-1">Must be 18+ by application deadline</p>
        </div>
        
        <div>
          <Label htmlFor="ssn_last_four">Social Security Number (Last 4 Digits) *</Label>
          <Input
            id="ssn_last_four"
            maxLength={4}
            placeholder="1234"
            value={formData.ssn_last_four || ''}
            onChange={(e) => handleChange('ssn_last_four', e.target.value.replace(/\D/g, ''))}
          />
          <p className="text-xs text-slate-500 mt-1">Full SSN will be collected securely later</p>
        </div>
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>US Addresses Only:</strong> This program is only available for US residents. Please enter a valid United States address.
        </AlertDescription>
      </Alert>

      <div>
        <Label htmlFor="address_line1">Street Address *</Label>
        <Input
          id="address_line1"
          value={formData.address_line1 || ''}
          onChange={(e) => handleChange('address_line1', e.target.value)}
          placeholder="123 Main Street"
        />
      </div>

      <div>
        <Label htmlFor="address_line2">Address Line 2</Label>
        <Input
          id="address_line2"
          placeholder="Apt, Suite, Unit, etc."
          value={formData.address_line2 || ''}
          onChange={(e) => handleChange('address_line2', e.target.value)}
        />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="city">City *</Label>
          <Input
            id="city"
            value={formData.city || ''}
            onChange={(e) => handleChange('city', e.target.value)}
            placeholder="San Francisco"
          />
        </div>
        
        <div>
          <Label htmlFor="state">State *</Label>
          <select
            id="state"
            value={formData.state || ''}
            onChange={(e) => handleChange('state', e.target.value)}
            className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white"
          >
            <option value="">Select State</option>
            <option value="AL">Alabama</option>
            <option value="AK">Alaska</option>
            <option value="AZ">Arizona</option>
            <option value="AR">Arkansas</option>
            <option value="CA">California</option>
            <option value="CO">Colorado</option>
            <option value="CT">Connecticut</option>
            <option value="DE">Delaware</option>
            <option value="FL">Florida</option>
            <option value="GA">Georgia</option>
            <option value="HI">Hawaii</option>
            <option value="ID">Idaho</option>
            <option value="IL">Illinois</option>
            <option value="IN">Indiana</option>
            <option value="IA">Iowa</option>
            <option value="KS">Kansas</option>
            <option value="KY">Kentucky</option>
            <option value="LA">Louisiana</option>
            <option value="ME">Maine</option>
            <option value="MD">Maryland</option>
            <option value="MA">Massachusetts</option>
            <option value="MI">Michigan</option>
            <option value="MN">Minnesota</option>
            <option value="MS">Mississippi</option>
            <option value="MO">Missouri</option>
            <option value="MT">Montana</option>
            <option value="NE">Nebraska</option>
            <option value="NV">Nevada</option>
            <option value="NH">New Hampshire</option>
            <option value="NJ">New Jersey</option>
            <option value="NM">New Mexico</option>
            <option value="NY">New York</option>
            <option value="NC">North Carolina</option>
            <option value="ND">North Dakota</option>
            <option value="OH">Ohio</option>
            <option value="OK">Oklahoma</option>
            <option value="OR">Oregon</option>
            <option value="PA">Pennsylvania</option>
            <option value="RI">Rhode Island</option>
            <option value="SC">South Carolina</option>
            <option value="SD">South Dakota</option>
            <option value="TN">Tennessee</option>
            <option value="TX">Texas</option>
            <option value="UT">Utah</option>
            <option value="VT">Vermont</option>
            <option value="VA">Virginia</option>
            <option value="WA">Washington</option>
            <option value="WV">West Virginia</option>
            <option value="WI">Wisconsin</option>
            <option value="WY">Wyoming</option>
            <option value="DC">District of Columbia</option>
          </select>
        </div>
        
        <div>
          <Label htmlFor="zip_code">ZIP Code *</Label>
          <Input
            id="zip_code"
            placeholder="94110"
            value={formData.zip_code || ''}
            onChange={(e) => handleChange('zip_code', e.target.value.replace(/\D/g, '').slice(0, 5))}
            maxLength={5}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="county">County *</Label>
          <Input
            id="county"
            value={formData.county || ''}
            onChange={(e) => handleChange('county', e.target.value)}
            placeholder="San Francisco"
          />
        </div>
        
        <div>
          <Label htmlFor="phone_number">Phone Number *</Label>
          <Input
            id="phone_number"
            type="tel"
            placeholder="(415) 555-1234"
            value={formatPhoneDisplay(formData.phone_number || '')}
            onChange={(e) => handlePhoneChange(e.target.value)}
            maxLength={14}
          />
          <p className="text-xs text-slate-500 mt-1">Enter 10-digit phone number</p>
        </div>
      </div>
    </div>
  );
}
