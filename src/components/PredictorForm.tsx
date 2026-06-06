/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Sparkles, AlertTriangle, BookOpen, GraduationCap } from 'lucide-react';
import { Student, PredictionResult, mapScoreToCameroonGrade } from '../types';

interface PredictorFormProps {
  onRegisterSuccess: (newStudent: Student) => void;
  isProcessing: boolean;
}

const CAMEROON_COURSES = [
  { code: 'SWE304', title: 'Software Engineering', credit: 4 },
  { code: 'MAT201', title: 'Calculus & Real Analysis', credit: 3 },
  { code: 'EET312', title: 'Analog Electronics', credit: 4 },
  { code: 'CHM201', title: 'Physical Chemistry', credit: 3 },
  { code: 'LMD202', title: 'Academic Methodology', credit: 2 },
  { code: 'COS311', title: 'Database Systems', credit: 6 }
];

export default function PredictorForm({ onRegisterSuccess, isProcessing }: PredictorFormProps) {
  // Input fields state
  const [name, setName] = useState('');
  const [school, setSchool] = useState<'UB' | 'UY1' | 'UD'>('UB');
  const [sex, setSex] = useState<'F' | 'M'>('M');
  const [age, setAge] = useState(20);
  const [studytime, setStudytime] = useState<1 | 2 | 3 | 4>(3);
  const [failures, setFailures] = useState(0);
  const [schoolsup, setSchoolsup] = useState<'yes' | 'no'>('no');
  const [higher, setHigher] = useState<'yes' | 'no'>('yes');
  const [absences, setAbsences] = useState(1);
  
  // Cameroonian parameters
  const [ca_score, setCaScore] = useState<number>(65);
  const [predicted_exam_score, setPredictedExamScore] = useState<number>(55);
  const [courseIndex, setCourseIndex] = useState<number>(0);

  // Local live prediction state
  const [localPred, setLocalPred] = useState<PredictionResult | null>(null);

  // Validation States
  const [caError, setCaError] = useState('');
  const [examError, setExamError] = useState('');

  // Re-calculate live prediction locally/async when fields shift
  useEffect(() => {
    // Validate inputs
    if (ca_score < 0 || ca_score > 100) {
      setCaError('Continuous Assessment must be between 0 and 100');
    } else {
      setCaError('');
    }

    if (predicted_exam_score < 0 || predicted_exam_score > 100) {
      setExamError('Expected Exam score must be between 0 and 100');
    } else {
      setExamError('');
    }

    const assigned = CAMEROON_COURSES[courseIndex];
    const activeData = {
      school,
      sex,
      age,
      studytime,
      failures,
      schoolsup,
      higher,
      absences,
      ca_score,
      predicted_exam_score,
      credit_value: assigned.credit,
      course_code: assigned.code,
      course_title: assigned.title
    };

    // Quick stateless API predictor fetch
    fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activeData)
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then((data) => {
        setLocalPred(data);
      })
      .catch(() => {
        // Fallback calculations using 30/70 formula
        const comb = Math.round((ca_score * 0.3 + predicted_exam_score * 0.7) * 10) / 10;
        const gradeMap = mapScoreToCameroonGrade(comb);
        setLocalPred({
          predicted_total_mark: comb,
          predicted_exam_score,
          letter_grade: gradeMap.letter_grade,
          grade_point: gradeMap.grade_point,
          status: gradeMap.academic_status,
          at_risk: gradeMap.at_risk,
          confidence: 0.8
        });
      });
  }, [school, sex, age, studytime, failures, schoolsup, higher, absences, ca_score, predicted_exam_score, courseIndex]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || caError || examError) return;

    const assigned = CAMEROON_COURSES[courseIndex];
    const payload = {
      name: name.trim(),
      school,
      sex,
      age,
      address: 'U',
      famsize: 'GT3',
      Pstatus: 'T',
      Medu: 3,
      Fedu: 3,
      Mjob: 'other',
      Fjob: 'other',
      reason: 'course',
      guardian: 'mother',
      traveltime: 1,
      studytime,
      failures,
      schoolsup,
      famsup: 'yes',
      paid: 'no',
      activities: 'yes',
      nursery: 'yes',
      higher,
      internet: 'yes',
      romantic: 'no',
      famrel: 4,
      freetime: 3,
      goout: 3,
      Dalc: 1,
      Walc: 1,
      health: 3,
      absences,
      ca_score,
      predicted_exam_score,
      course_code: assigned.code,
      course_title: assigned.title,
      credit_value: assigned.credit
    };

    try {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      let data: any = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (response.ok) {
        onRegisterSuccess(data.student);
        setName(''); // Clear inputs
      } else {
        console.error('Failed to register student:', data?.error || 'Server error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs space-y-6">
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-indigo-600" />
          University Student Admissions & Predictor
        </h3>
        <p className="text-xs text-slate-500 font-semibold mt-0.5">
          Enter course components under LMD rules securely to evaluate credit weights.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Student Name */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Student Full Name</label>
          <input
            type="text"
            required
            placeholder="e.g. Jean-Pierre Ndoumbe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
          />
        </div>

        {/* Cameroon Academic Institution & Course */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">University</label>
            <select
              value={school}
              onChange={(e) => setSchool(e.target.value as any)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs cursor-pointer"
            >
              <option value="UB">University of Buea (UB)</option>
              <option value="UY1">University of Yaoundé I (UY1)</option>
              <option value="UD">University of Douala (UD)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Registered Course</label>
            <select
              value={courseIndex}
              onChange={(e) => setCourseIndex(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs cursor-pointer"
            >
              {CAMEROON_COURSES.map((course, idx) => (
                <option key={course.code} value={idx}>
                  {course.code} ({course.credit} Credits)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Continuous Assessment & Expected Exam Range inputs with validation feedback */}
        <div className="grid grid-cols-2 gap-4 border-b border-indigo-50/60 pb-3">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-0.5 flex justify-between">
              <span>CA Score (30%)</span>
              <span className="text-indigo-600 font-extrabold">{ca_score}/100</span>
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={ca_score}
              onChange={(e) => setCaScore(Math.max(0, Math.min(100, Number(e.target.value))))}
              className={`w-full px-4 py-2.5 text-xs font-semibold border rounded-xl outline-none transition-all shadow-xs ${
                caError ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {caError && <p className="text-[9px] text-rose-600 font-bold">{caError}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-0.5 flex justify-between">
              <span>Expected Exam (70%)</span>
              <span className="text-indigo-600 font-extrabold">{predicted_exam_score}/100</span>
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={predicted_exam_score}
              onChange={(e) => setPredictedExamScore(Math.max(0, Math.min(100, Number(e.target.value))))}
              className={`w-full px-4 py-2.5 text-xs font-semibold border rounded-xl outline-none transition-all shadow-xs ${
                examError ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {examError && <p className="text-[9px] text-rose-600 font-bold">{examError}</p>}
          </div>
        </div>

        {/* Secondary socio-educational factors */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Study Duration (Index 1-4)</label>
            <select
              value={studytime}
              onChange={(e) => setStudytime(Number(e.target.value) as any)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs cursor-pointer"
            >
              <option value={1}>Level 1 (&lt; 2 hours/wk)</option>
              <option value={2}>Level 2 (2 - 5 hours/wk)</option>
              <option value={3}>Level 3 (5 - 10 hours/wk)</option>
              <option value={4}>Level 4 (&gt; 10 hours/wk)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Socio Absences</label>
            <input
              type="number"
              min={0}
              max={30}
              value={absences}
              onChange={(e) => setAbsences(Number(e.target.value))}
              className="w-full px-4 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Megalith failures</label>
            <select
              value={failures}
              onChange={(e) => setFailures(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs cursor-pointer"
            >
              <option value={0}>0 failures</option>
              <option value={1}>1 failure</option>
              <option value={2}>2 failures</option>
              <option value={3}>3+ failures</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Gender</label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as any)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl outline-none text-slate-700 bg-white transition-all shadow-xs cursor-pointer"
            >
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
          </div>
        </div>

        {/* Live Predictor Overlay styled for the Cameroonian GPA system */}
        {localPred && (
          <div className="mt-5 p-4 rounded-xl border flex items-center justify-between bg-slate-50/50 border-indigo-200/55 shadow-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">LMD Pipeline Projection</span>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-spin-slow shrink-0" />
                  <span className="text-xs font-bold text-slate-700">Combined Score:</span>
                  <span className="text-xs font-extrabold text-indigo-700 font-mono">
                    {localPred.predicted_total_mark?.toFixed(1) || '0.0'}%
                  </span>
                </div>
                <div className="text-[10px] font-bold text-slate-400">
                  Grade Point: <span className="text-indigo-600 font-extrabold">{localPred.grade_point?.toFixed(1) || '0.0'} GP</span> (Grade: {localPred.letter_grade || 'F'}) • {localPred.status || 'Fail'}
                </div>
              </div>
            </div>
            <div>
              <span
                className={`text-xs font-semibold px-2.5 py-0.8 rounded-full border ${
                  localPred.at_risk
                    ? 'bg-rose-50 text-rose-700 border-rose-100 flex items-center gap-1 font-bold'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-100 flex items-center gap-1 font-bold'
                }`}
              >
                {localPred.at_risk && <AlertTriangle className="w-3 h-3 text-rose-500" />}
                {localPred.at_risk ? 'At Risk' : 'Academic Pass'}
              </span>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isProcessing || !name.trim() || !!caError || !!examError}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl block shadow-md hover:shadow-indigo-500/15 active:scale-98 transition-all text-xs disabled:opacity-40 cursor-pointer text-center"
        >
          <div className="flex items-center justify-center gap-2">
            <Plus className="w-4 h-4 stroke-[2.2]" />
            Admit & Ingest Student File
          </div>
        </button>
      </form>
    </div>
  );
}
