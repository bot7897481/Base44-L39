

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  GraduationCap, 
  LayoutDashboard, 
  FileText, 
  Users, 
  ClipboardCheck,
  BookOpen,
  UserCog,
  Building2,
  FileSignature,
  Trophy, // Added Trophy icon
  AlertCircle // Added AlertCircle icon for Quick Actions
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button"; // Import Button component
import { base44 } from "@/api/base44Client";

const publicNav = [
  { title: "Home", url: createPageUrl("Home"), icon: GraduationCap },
  { title: "Apply", url: createPageUrl("Apply"), icon: FileText },
  { title: "My Status", url: createPageUrl("ApplicationStatus"), icon: ClipboardCheck },
];

const staffNav = [
  { title: "Dashboard", url: createPageUrl("AdminDashboard"), icon: LayoutDashboard },
  { title: "Check-In Kiosk", url: createPageUrl("CheckIn"), icon: UserCog },
  { title: "Applications", url: createPageUrl("Applications"), icon: Users },
  { title: "Verification", url: createPageUrl("Verification"), icon: UserCog },
  { title: "Exams", url: createPageUrl("ExamManagement"), icon: BookOpen },
  { title: "Rankings", url: createPageUrl("Rankings"), icon: Trophy },
  { title: "Dispatch", url: createPageUrl("DispatchDashboard"), icon: Building2 },
  { title: "Indentures", url: createPageUrl("Indentures"), icon: FileSignature },
];

const employerNav = [
  { title: "Dashboard", url: createPageUrl("EmployerDashboard"), icon: LayoutDashboard },
  { title: "Request Apprentice", url: createPageUrl("RequestApprentice"), icon: FileText },
];

export default function Layout({ children }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadUser = async () => {
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
          const currentUser = await base44.auth.me();
          setUser(currentUser);
        }
      } catch (error) {
        console.error("Error loading user:", error);
      }
      setLoading(false);
    };
    loadUser();
  }, []);

  const isStaff = user?.user_type === "Admin" || user?.user_type === "Coordinator" || 
                  user?.user_type === "VerificationStaff" || user?.user_type === "Proctor";
  const isEmployer = user?.user_type === "Employer";
  
  const navigationItems = isStaff ? staffNav : isEmployer ? employerNav : publicNav;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-blue-50 to-slate-50">
        <Sidebar className="border-r border-slate-200">
          <SidebarHeader className="border-b border-slate-200 p-6">
            <Link to={createPageUrl("Home")} className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-lg">Local 39</h2>
                <p className="text-xs text-slate-600">Apprenticeship System</p>
              </div>
            </Link>
          </SidebarHeader>
          
          <SidebarContent className="p-2">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                Navigation
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-blue-50 hover:text-blue-700 transition-colors duration-200 rounded-lg mb-1 ${
                          location.pathname === item.url ? 'bg-blue-50 text-blue-700 font-medium' : ''
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {isStaff && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 py-2">
                  Quick Actions
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <div className="px-3 py-2 space-y-2">
                    <Link to={createPageUrl("Verification")}>
                      <Button size="sm" variant="outline" className="w-full justify-start text-amber-700 border-amber-300 hover:bg-amber-50">
                        <AlertCircle className="w-4 h-4 mr-2" />
                        Verify Documents
                      </Button>
                    </Link>
                    <Link to={createPageUrl("Applications")}>
                      <Button size="sm" variant="outline" className="w-full justify-start">
                        <FileText className="w-4 h-4 mr-2" />
                        View All Apps
                      </Button>
                    </Link>
                  </div>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-200 p-4">
            {user ? (
              <Link to={createPageUrl("Profile")}>
                <div className="flex items-center gap-3 hover:bg-slate-50 p-2 rounded-lg transition-colors cursor-pointer">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-700 font-semibold text-sm">
                      {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">
                      {user.full_name || user.email}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{user.user_type || "Applicant"}</p>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="text-sm text-slate-600">
                <p className="mb-2">Not signed in</p>
                <Button size="sm" className="w-full" onClick={() => base44.auth.redirectToLogin()}>
                  Sign In
                </Button>
              </div>
            )}
            {user && (
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full mt-2" 
                onClick={() => base44.auth.logout()}
              >
                Sign Out
              </Button>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors" />
              <h1 className="text-xl font-bold text-slate-900">Local 39</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

