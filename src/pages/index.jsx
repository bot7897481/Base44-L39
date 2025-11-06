import Layout from "./Layout.jsx";

import Home from "./Home";

import Apply from "./Apply";

import ApplicationStatus from "./ApplicationStatus";

import AdminDashboard from "./AdminDashboard";

import Applications from "./Applications";

import ApplicationDetail from "./ApplicationDetail";

import Verification from "./Verification";

import Rankings from "./Rankings";

import ExamManagement from "./ExamManagement";

import DispatchDashboard from "./DispatchDashboard";

import Indentures from "./Indentures";

import EmployerDashboard from "./EmployerDashboard";

import RequestApprentice from "./RequestApprentice";

import QuestionBank from "./QuestionBank";

import TakeExam from "./TakeExam";

import Profile from "./Profile";

import CheckIn from "./CheckIn";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Home: Home,
    
    Apply: Apply,
    
    ApplicationStatus: ApplicationStatus,
    
    AdminDashboard: AdminDashboard,
    
    Applications: Applications,
    
    ApplicationDetail: ApplicationDetail,
    
    Verification: Verification,
    
    Rankings: Rankings,
    
    ExamManagement: ExamManagement,
    
    DispatchDashboard: DispatchDashboard,
    
    Indentures: Indentures,
    
    EmployerDashboard: EmployerDashboard,
    
    RequestApprentice: RequestApprentice,
    
    QuestionBank: QuestionBank,
    
    TakeExam: TakeExam,
    
    Profile: Profile,
    
    CheckIn: CheckIn,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Home />} />
                
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/Apply" element={<Apply />} />
                
                <Route path="/ApplicationStatus" element={<ApplicationStatus />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/Applications" element={<Applications />} />
                
                <Route path="/ApplicationDetail" element={<ApplicationDetail />} />
                
                <Route path="/Verification" element={<Verification />} />
                
                <Route path="/Rankings" element={<Rankings />} />
                
                <Route path="/ExamManagement" element={<ExamManagement />} />
                
                <Route path="/DispatchDashboard" element={<DispatchDashboard />} />
                
                <Route path="/Indentures" element={<Indentures />} />
                
                <Route path="/EmployerDashboard" element={<EmployerDashboard />} />
                
                <Route path="/RequestApprentice" element={<RequestApprentice />} />
                
                <Route path="/QuestionBank" element={<QuestionBank />} />
                
                <Route path="/TakeExam" element={<TakeExam />} />
                
                <Route path="/Profile" element={<Profile />} />
                
                <Route path="/CheckIn" element={<CheckIn />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}