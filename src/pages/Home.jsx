
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  GraduationCap, 
  Calendar, 
  FileText, 
  Users, 
  CheckCircle,
  Clock,
  Download,
  Play
} from "lucide-react";

export default function Home() {
  const [timeUntilOpen, setTimeUntilOpen] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  // Example: Applications open May 13, 2026 at midnight
  const applicationOpenDate = new Date("2026-05-13T00:00:00");

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const diff = applicationOpenDate - now;
      
      if (diff > 0) {
        setTimeUntilOpen({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((diff % (1000 * 60)) / 1000)
        });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const applicationsAreOpen = new Date() >= applicationOpenDate;

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=1200')] bg-cover bg-center opacity-10"></div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <GraduationCap className="w-5 h-5" />
              <span className="text-sm font-medium">Join the Next Generation of Stationary Engineers</span>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              Local 39 Stationary Engineers
              <br />
              <span className="text-blue-300">Apprenticeship Program</span>
            </h1>
            
            <p className="text-lg md:text-xl text-blue-100 mb-12 max-w-3xl mx-auto">
              Start your career in one of the most respected trades. 4-year comprehensive training program 
              across San Francisco, Sacramento, Fresno, and Reno.
            </p>

            {applicationsAreOpen ? (
              <div className="flex flex-col items-center gap-6">
                <Link to={createPageUrl("Apply")} className="w-full max-w-md">
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 font-bold px-12 h-16 text-xl w-full shadow-2xl">
                    <FileText className="w-6 h-6 mr-3" />
                    Apply Now
                  </Button>
                </Link>
                <Link to={createPageUrl("ApplicationStatus")} className="w-full max-w-md">
                  <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 font-semibold px-8 h-14 text-lg w-full">
                    Check Application Status
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                <Card className="max-w-2xl mx-auto bg-white/95 backdrop-blur-sm border-none shadow-2xl">
                  <CardHeader className="text-center pb-4">
                    <CardTitle className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
                      <Calendar className="w-7 h-7 text-blue-600" />
                      Applications Open Soon
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center mb-6">
                      <p className="text-lg text-slate-700 font-semibold mb-2">
                        May 13, 2026 at 12:00 AM
                      </p>
                      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto mt-6">
                        {[
                          { label: "Days", value: timeUntilOpen.days },
                          { label: "Hours", value: timeUntilOpen.hours },
                          { label: "Minutes", value: timeUntilOpen.minutes },
                          { label: "Seconds", value: timeUntilOpen.seconds }
                        ].map((item) => (
                          <div key={item.label} className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-4 shadow-lg">
                            <div className="text-3xl font-bold text-white">{item.value}</div>
                            <div className="text-xs text-blue-100 mt-1">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <Link to={createPageUrl("Apply")} className="w-full">
                        <Button className="bg-blue-600 hover:bg-blue-700 w-full h-14 text-lg font-bold shadow-lg" size="lg">
                          <FileText className="w-5 h-5 mr-2" />
                          Apply Now
                        </Button>
                      </Link>
                      <Button variant="outline" className="w-full h-12" size="lg">
                        Create Account Early
                      </Button>
                      <Button variant="ghost" className="w-full text-slate-600 hover:text-slate-900" size="sm">
                        <Download className="w-4 h-4 mr-2" />
                        Download Announcement PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Program Overview */}
      <div className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Four Apprenticeship Classifications
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Choose from multiple career paths in the stationary engineering field
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Stationary Engineer",
                description: "Operate and maintain building mechanical systems",
                icon: "🏭"
              },
              {
                title: "Wastewater Treatment",
                description: "Manage wastewater treatment facilities",
                icon: "💧"
              },
              {
                title: "Water Treatment",
                description: "Ensure clean water supply systems",
                icon: "🚰"
              },
              {
                title: "Biomedical Equipment",
                description: "Maintain critical medical equipment",
                icon: "⚕️"
              }
            ].map((classification, index) => (
              <Card key={index} className="hover:shadow-xl transition-shadow duration-300 border-slate-200">
                <CardContent className="p-6 text-center">
                  <div className="text-5xl mb-4">{classification.icon}</div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2">{classification.title}</h3>
                  <p className="text-sm text-slate-600">{classification.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Program Details */}
      <div className="py-20 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Clock,
                title: "4-Year Program",
                description: "7,200 hours of comprehensive training combining on-the-job experience with classroom instruction"
              },
              {
                icon: Users,
                title: "Four Locations",
                description: "Training centers in San Francisco, Sacramento, Fresno, and Reno to serve you"
              },
              {
                icon: CheckCircle,
                title: "Competitive Selection",
                description: "Merit-based selection through comprehensive examination and ranking system"
              }
            ].map((feature, index) => (
              <div key={index} className="bg-white rounded-xl p-8 shadow-lg border border-slate-200">
                <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <feature.icon className="w-7 h-7 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="py-20 px-6 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-12 text-center">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            {[
              {
                q: "Who can apply?",
                a: "Applicants must be at least 18 years old by the application deadline and have a high school diploma or GED certificate."
              },
              {
                q: "How does the exam work?",
                a: "The exam consists of 5 sections (126 total questions) covering reading, mathematics, language, and apprenticeship aptitude. You need a score of 72 or higher to pass."
              },
              {
                q: "How are candidates ranked?",
                a: "Passing candidates are ranked by exam score (higher is better), with application submission time as the tie-breaker (earlier is better)."
              },
              {
                q: "What happens after I pass?",
                a: "You'll be placed on an eligible list for 2 years. Employers request apprentices, and we match candidates based on rank, location, and classification preferences."
              }
            ].map((faq, index) => (
              <Card key={index} className="border-slate-200">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-900">{faq.q}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="py-16 px-6 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4">Have Questions?</h2>
          <p className="text-slate-300 mb-6">
            Contact the Local 39 Training Department
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Phone:</span>
              <a href="tel:4152853939" className="text-blue-400 hover:text-blue-300">(415) 285-3939</a>
            </div>
            <div className="hidden sm:block text-slate-600">•</div>
            <div>
              <span className="font-semibold">Address:</span>
              <span className="ml-2">560 Barneveld Avenue, San Francisco, CA 94124</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
