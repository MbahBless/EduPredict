/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Users,
  Percent,
  Calculator,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Server,
  ArrowRight,
  LogOut,
  FileDown
} from 'lucide-react';
import { motion } from 'motion/react';

// Modular Components
import MetricCard from './components/MetricCard';
import PredictorForm from './components/PredictorForm';
import CsvUploader from './components/CsvUploader';
import StudentTable from './components/StudentTable';
import ChartSection from './components/ChartSection';
import InterventionModal from './components/InterventionModal';
import AuthView from './components/AuthView';

// PDF Generator Utility
import { generateArchitecturePDF } from './lib/pdfGenerator';

// Shared Types
import { Student, ModelMetrics, InterventionReport, User } from './types';

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [modelStats, setModelStats] = useState<ModelMetrics | null>(null);
  const [selectedReport, setSelectedReport] = useState<InterventionReport | null>(null);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const cached = localStorage.getItem('edupredict_user_session');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const checkSession = async () => {
    try {
      const resp = await fetch('/api/auth/me');
      if (resp.ok) {
        const data = await resp.json();
        if (data?.user) {
          setCurrentUser(data.user);
          localStorage.setItem('edupredict_user_session', JSON.stringify(data.user));
        }
      } else {
        setCurrentUser(null);
        localStorage.removeItem('edupredict_user_session');
      }
    } catch (err) {
      console.error('Active secure session check failed:', err);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('edupredict_user_session', JSON.stringify(user));
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Server logout error:', err);
    }
    setCurrentUser(null);
    setIsDropdownOpen(false);
    localStorage.removeItem('edupredict_user_session');
  };

  
  // UI Loading/Toggling flags
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isExplainLoading, setIsExplainLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync dataset on startup
  const fetchDataset = async () => {
    setIsDataLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/students');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setStudents(data);
        } else {
          throw new Error('Server returned non-JSON data index.');
        }
      } else {
        throw new Error('Could not pull active student directories.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failure connecting to Express backend.');
    } finally {
      setIsDataLoading(false);
    }
  };

  // Pull mathematical model statistics (R2, precision metrics)
  const fetchModelMetrics = async () => {
    setIsModelLoading(true);
    try {
      const res = await fetch('/api/metrics');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setModelStats(data);
        }
      }
    } catch (err) {
      console.error('Failed caching prediction parameter weights.', err);
    } finally {
      setIsModelLoading(false);
    }
  };

  useEffect(() => {
    fetchDataset();
    fetchModelMetrics();
  }, []);

  // Post student records modification handler
  const handleDatasetUpdate = () => {
    fetchDataset();
    fetchModelMetrics();
  };

  // Reset core seed data
  const handleResetSeed = async () => {
    if (!window.confirm('This action will reset the student registry to the default seed pool. Do you wish to proceed?')) {
      return;
    }
    try {
      const response = await fetch('/api/reset', { method: 'POST' });
      if (response.ok) {
        handleDatasetUpdate();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Perform Gemini Advisor Report lookup
  const handleTriggerExplain = async (student: Student) => {
    setIsModalOpen(true);
    setIsExplainLoading(true);
    setSelectedReport(null);

    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student)
      });
      
      let data: any = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const textFallback = await response.text();
        console.warn('Non-JSON response from explain endpoint:', textFallback);
      }
      
      if (response.ok) {
        setSelectedReport(data);
      } else {
        // Build mock fallback gracefully when api key is not entered
        const studentGP = student.predicted_grade_point !== undefined ? student.predicted_grade_point : (student.G3 >= 10 ? 2.0 : 0.0);
        const studentMark = student.predicted_total_mark !== undefined ? student.predicted_total_mark : Math.round(student.G3 * 5);
        const studentLetter = student.letter_grade || (student.G3 >= 14 ? 'B' : student.G3 >= 10 ? 'C' : 'F');

        const fallbackPlan: InterventionReport = {
          studentName: student.name,
          predictedG3: student.G3,
          predicted_total_mark: studentMark,
          letter_grade: studentLetter,
          grade_point: studentGP,
          riskStatus: studentGP < 2.0 ? 'At Risk' : 'On Track',
          riskFactors: [
            student.failures > 0 ? `Detected ${student.failures} previous course failures.` : 'Reviewing general academic parameters.',
            student.absences > 8 ? `High absenteeism noticed (${student.absences} lecture absences).` : 'Attendance tracks normally.',
            student.studytime <= 2 ? `Low weekly study index: Level ${student.studytime}.` : 'Adequate preparation indices.'
          ],
          strengths: [
            student.higher === 'yes' ? 'Strong aspiration for higher LMD academic cycles.' : 'Desire for advancement.',
            student.schoolsup === 'no' ? 'Self-reliant on standard credit loads.' : 'Utilizes institutional support.',
            'Understands course context and standing.'
          ],
          suggestedLearningStyle: student.studytime >= 3 ? 'Deep Individual Collaborative Track' : 'Vark Visual Active Learning Tracker',
          peerMentorshipCompatibility: studentGP < 2.0 ? 'Requires guidance from High-Performing Peer Leader' : 'Good candidate for mentor assignment',
          remediationPlan: `
## Action Program (LMD Cameroon)

- **Immediate Action**: Enroll in peer mentorship tutorial groups at ${student.school || 'UB'} campus.
- **Weekly Tracking**: Re-allocate 4 study hours to focus on continuous assessment (CA) components.
- **Support Protocol**: Focus on mock exams to bolster the 70% final examination.
          `.trim()
        };
        setSelectedReport(fallbackPlan);
        if (data.error && data.error.includes('GEMINI_API_KEY')) {
          setErrorMsg('The Gemini API key is missing. Please add it via the Settings secrets panel in the AI Studio UI to enable live organic reports.');
        }
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsExplainLoading(false);
    }
  };

  // Calculations for KPI Cards under Cameroonian GPA Rules
  const totalStudents = students.length;
  const atRiskCount = students.filter(s => {
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    return gp < 2.0;
  }).length;

  const totalCreditValues = students.reduce((sum, s) => sum + (s.credit_value || 3), 0);
  const classGPA = totalCreditValues > 0
    ? Number((students.reduce((sum, s) => sum + ((s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0)) * (s.credit_value || 3)), 0) / totalCreditValues).toFixed(2))
    : 0.0;

  const averageMark = totalStudents > 0
    ? Number((students.reduce((sum, s) => sum + (s.predicted_total_mark !== undefined ? s.predicted_total_mark : s.G3 * 5), 0) / totalStudents).toFixed(1))
    : 0;

  const averageAbsences = totalStudents > 0
    ? Number((students.reduce((sum, s) => sum + s.absences, 0) / totalStudents).toFixed(1))
    : 0;

  const riskPercentage = totalStudents > 0 
    ? Number(((atRiskCount / totalStudents) * 100).toFixed(1)) 
    : 0;

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#ebdff3]/10 text-slate-800 font-sans">
        {/* Top Guest Navigation Bar */}
        <header className="bg-white/90 border-b border-slate-200 px-6 py-4 sticky top-0 z-45 backdrop-blur-md shadow-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setIsLoginMode(true)}
              className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
            >
              <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-sm shadow-indigo-500/10 border border-indigo-500/20 transition-transform group-hover:scale-105">
                <Sparkles className="w-5.5 h-5.5 stroke-[1.8]" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                  EduPredict
                  <span className="text-[9px] uppercase font-bold tracking-widest bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200">
                    Data Mining Suite
                  </span>
                </h1>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Student Performance Prediction & Academic Intervention System
                </p>
              </div>
            </button>

            {/* Guest State Routing Controller */}
            <div className="flex items-center gap-3">
              <button
                id="nav-guest-login"
                onClick={() => setIsLoginMode(true)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  isLoginMode 
                    ? 'bg-indigo-50 text-indigo-600 border-indigo-200 shadow-3xs' 
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Login
              </button>
              <button
                id="nav-guest-signup"
                onClick={() => setIsLoginMode(false)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  !isLoginMode 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/10' 
                    : 'bg-slate-50 text-indigo-600 border-slate-200 hover:bg-indigo-100'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>
        </header>

        {/* Center aligned Auth Forms */}
        <AuthView 
          onAuthSuccess={handleAuthSuccess} 
          isLogin={isLoginMode} 
          setIsLogin={setIsLoginMode} 
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#ebdff3]/10 text-slate-800 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Top Banner section */}
      <header className="bg-white/90 border-b border-slate-200 px-6 py-4 sticky top-0 z-45 backdrop-blur-md shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={fetchDataset}
            className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
          >
            <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-sm shadow-indigo-500/10 border border-indigo-500/20 transition-transform group-hover:scale-105">
              <Sparkles className="w-5.5 h-5.5 stroke-[1.8]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                EduPredict
                <span className="text-[9px] uppercase font-bold tracking-widest bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200">
                  Data Mining Suite
                </span>
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                A Web-Based Student Performance Prediction and Analysis System utilizing machine learning regression
              </p>
            </div>
          </button>

          <div className="flex items-center gap-3 relative">
            {/* Authenticated State Dropdown menu and user statistics */}
            <div className="relative">
              <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-2.5 bg-slate-50 border border-slate-100 hover:bg-slate-100/75 p-1.5 pr-3.5 rounded-2xl shadow-3xs transition-all cursor-pointer outline-none"
                id="nav-user-dropdown-toggle"
              >
                <img 
                  src={currentUser.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.name)}`} 
                  alt={currentUser.name} 
                  className="w-8 h-8 rounded-xl border border-slate-200 shadow-3xs shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-bold text-slate-800 leading-tight">{currentUser.name}</p>
                  <p className="text-[9.5px]/none text-slate-400 font-bold tracking-tight mt-1">{currentUser.email}</p>
                </div>
              </button>

              {/* Secure user settings action dropdown menu */}
              {isDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-64 bg-white border border-slate-100 rounded-2xl shadow-xl py-3.5 p-4 space-y-3 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
                  <div className="border-b border-slate-100 pb-2.5">
                    <p className="text-xs font-bold text-slate-800 leading-tight">{currentUser.name}</p>
                    <p className="text-[10px] text-slate-400 font-semibold truncate mt-0.5">{currentUser.email}</p>
                    <span className="inline-flex mt-1.5 text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100/50">
                      Academic Administrator
                    </span>
                  </div>
                  
                  <button
                    id="nav-user-logout"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-rose-50 hover:text-rose-600 text-slate-500 rounded-xl transition-all cursor-pointer font-bold text-xs"
                  >
                    <span>Sign out of console</span>
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={generateArchitecturePDF}
              className="flex items-center gap-2 px-3.5 py-2.5 border border-slate-200 bg-indigo-50/50 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-indigo-700 font-bold rounded-xl active:scale-95 transition-all outline-none cursor-pointer text-xs shrink-0"
              title="Download Systems Architecture Defense Paper (PDF)"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Project Defense PDF</span>
            </button>

            <button
              onClick={handleDatasetUpdate}
              className="p-2.5 border border-slate-200 bg-white hover:border-indigo-500 hover:text-indigo-600 text-slate-500 rounded-xl hover:bg-slate-50/50 active:scale-95 transition-all outline-none cursor-pointer shrink-0"
              title="Refresh database records"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main administrative client body */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        
        {/* Error / Key Notification drawer */}
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3.5 text-xs font-semibold text-amber-900 shadow-3xs"
          >
            <AlertTriangle className="w-5 h-5 stroke-[2.2] text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-bold">Credential Information</p>
              <p className="text-amber-800 leading-relaxed font-semibold">{errorMsg}</p>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-amber-600 hover:text-amber-900 border border-amber-200 hover:bg-amber-100 bg-white/40 px-2.5 py-1 rounded-lg text-[10px] font-bold"
            >
              Acknowledge
            </button>
          </motion.div>
        )}

        {/* Top level KPIs statistical cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Monitored Students"
            value={isDataLoading ? '...' : totalStudents}
            description="Active database ledger cohort size"
            icon={Users}
            colorClass="text-indigo-600 bg-indigo-50 border border-indigo-100/50"
          />
          <MetricCard
            title="Cumulative Class GPA"
            value={isDataLoading ? '...' : `${classGPA.toFixed(2)}`}
            description="LMD credit-weighted average GPA"
            icon={Calculator}
            trend={totalStudents > 0 ? { value: `Mean Mark = ${Math.round(averageMark)}%`, positive: classGPA >= 2.0 } : undefined}
            colorClass="text-indigo-600 bg-indigo-50 border border-indigo-100/50"
          />
          <MetricCard
            title="Class Academic Risk"
            value={isDataLoading ? '...' : `${riskPercentage}%`}
            description="Ratio of students with course GP < 2.0"
            icon={Percent}
            trend={totalStudents > 0 ? { value: `${atRiskCount} At Risk`, positive: riskPercentage < 25 } : undefined}
            colorClass="text-rose-600 bg-rose-50 border border-rose-100/50"
          />
          <MetricCard
            title="Absolute Absences"
            value={isDataLoading ? '...' : `${averageAbsences}`}
            description="Mean class absences per student"
            icon={TrendingUp}
            colorClass="text-amber-600 bg-amber-50 border border-amber-100/50"
          />
        </div>

        {/* Analytical Model Diagnostic Panel */}
        {modelStats && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 p-6 rounded-2xl border border-slate-800 text-white shadow-lg flex flex-wrap items-center justify-between gap-6"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  Model General Diagnostics
                </span>
              </div>
              <h3 className="text-base font-bold tracking-tight text-slate-100">
                Ordinary Least Squares & Logistic Gradient Descent Core
              </h3>
              <p className="text-xs text-slate-300 max-w-xl font-medium leading-relaxed">
                Both models are dynamically retrained inside our custom JS pipeline upon any record modification. Real precision metrics:
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="text-center bg-slate-800/60 border border-slate-700/50 px-4.5 py-3 rounded-xl min-w-24">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Classifier Acc</span>
                <span className="text-lg font-extrabold font-mono text-slate-50 mt-1 block">
                  {Number((modelStats.classification.accuracy * 100).toFixed(0))}%
                </span>
              </div>
              <div className="text-center bg-slate-800/60 border border-slate-700/50 px-4.5 py-3 rounded-xl min-w-24">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Regr R² Score</span>
                <span className="text-lg font-extrabold font-mono text-slate-50 mt-1 block">
                  {Number(modelStats.regression.r2.toFixed(2))}
                </span>
              </div>
              <div className="text-center bg-slate-800/60 border border-slate-700/50 px-4.5 py-3 rounded-xl min-w-24">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Root MSE</span>
                <span className="text-lg font-extrabold font-mono text-slate-50 mt-1 block">
                  {Number(modelStats.regression.rmse.toFixed(2))}
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Primary Layout Area: 2 major columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Register Form and CSV Import */}
          <div className="lg:col-span-1 space-y-8 h-fit lg:sticky lg:top-28">
            <PredictorForm
              onRegisterSuccess={handleDatasetUpdate}
              isProcessing={isDataLoading}
            />
            
            <CsvUploader
              onUploadSuccess={handleDatasetUpdate}
              onReset={handleResetSeed}
              isProcessing={isDataLoading}
            />
          </div>

          {/* Right Column: Performance Graphs and registries */}
          <div className="lg:col-span-2 space-y-8 flex flex-col">
            
            {/* Visual Charts section */}
            {!isDataLoading && students.length > 0 && (
              <ChartSection students={students} />
            )}

            {/* Main Listings ledger */}
            <div className="flex-1 min-h-[460px]">
              <StudentTable
                students={students}
                onSelectStudent={handleTriggerExplain}
                isLoadingExplain={isExplainLoading}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Advisory Modal representing Gemini results */}
      <InterventionModal
        report={selectedReport}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isLoading={isExplainLoading}
      />
    </div>
  );
}
