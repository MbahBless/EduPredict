/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Sparkles, Brain, GraduationCap, Copy, Printer, Check, ListChecks, HeartHandshake } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { InterventionReport } from '../types';

interface InterventionModalProps {
  report: InterventionReport | null;
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
}

export default function InterventionModal({ report, isOpen, onClose, isLoading }: InterventionModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!report) return;
    const finalMark = report.predicted_total_mark !== undefined ? `${report.predicted_total_mark}%` : `${Math.round(report.predictedG3 * 5)}%`;
    const letter = report.letter_grade || (report.predictedG3 >= 10 ? 'C' : 'F');
    const gp = report.grade_point !== undefined ? report.grade_point.toFixed(1) : (report.predictedG3 >= 10 ? '2.0' : '0.0');

    const textToCopy = `
=== EduPredict Academic Advisory Report (Cameroon LMD) ===
Student Name: ${report.studentName}
Predicted Total Mark: ${finalMark} (Grade Code: ${letter})
Grade Point Score: ${gp} GP (4.0 Scale)
Model Risk Category: ${report.riskStatus}

Risk Indicators:
${report.riskFactors.map(f => `- ${f}`).join('\n')}

Key Student Strengths:
${report.strengths.map(s => `- ${s}`).join('\n')}

Suggested Cognitive Learning Style:
${report.suggestedLearningStyle}

Ideal Peer Mentor Profile:
${report.peerMentorshipCompatibility}

Remediation Action Plan:
${report.remediationPlan}
    `.trim();

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Convert raw markdown strings from Gemini into stylized paragraphs and bullets safely
  const renderMarkdownText = (rawStr: string) => {
    return rawStr.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('### ')) {
        return <h4 key={idx} className="text-sm font-bold text-gray-800 mt-4 mb-2 tracking-wide uppercase">{trimmed.replace('### ', '')}</h4>;
      }
      if (trimmed.startsWith('## ')) {
        return <h3 key={idx} className="text-base font-bold text-indigo-700 mt-5 mb-2.5 border-b pb-1 border-indigo-50/50">{trimmed.replace('## ', '')}</h3>;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <li key={idx} className="text-xs text-gray-600 leading-relaxed list-none pl-4 relative mb-1.5">
            <span className="absolute left-0 top-1.5 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            {trimmed.substring(2)}
          </li>
        );
      }
      if (trimmed === '') return <div key={idx} className="h-2" />;
      return <p key={idx} className="text-xs text-gray-600 leading-relaxed mb-2.5 font-medium">{trimmed}</p>;
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" id="intervention-modal-root">
          {/* Backdrop screen */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-900/60 backdrop-blur-2xs"
          />

          <div className="flex min-h-full items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl transform rounded-2xl bg-white p-8 shadow-2xl transition-all border border-slate-200 flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between border-b pb-4 border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100/50">
                    <Sparkles className="w-5 h-5 animate-spin-slow" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">EduPredict AI Academic Counsel</h2>
                    <p className="text-xs text-slate-500 font-medium">Automated pedagogical evaluation & smart remediation plans</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Loader */}
              {isLoading && (
                <div className="py-24 flex flex-col items-center justify-center space-y-4">
                  <div className="relative flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                      className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full"
                    />
                    <Sparkles className="w-5 h-5 text-indigo-500 absolute animate-pulse" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Brewing Strategic Interventions...</p>
                    <p className="text-xs text-slate-400 max-w-xs font-medium leading-relaxed">
                      Gemini to process school marks, absences, and study hours to deliver a custom action plan.
                    </p>
                  </div>
                </div>
              )}

              {/* Data Display */}
              {!isLoading && report && (
                <div className="flex-1 overflow-y-auto py-6 pr-2 space-y-6 scrollbar-thin">
                  {/* Student Highlight card */}
                  <div className="bg-gradient-to-r from-indigo-50 to-indigo-100/30 p-5 rounded-xl border border-indigo-100 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider pl-0.5">Active Subject</span>
                      <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{report.studentName}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 font-semibold">Calculated final performance predicted via Multi-Regression pipeline</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-center bg-white px-3.5 py-2.5 rounded-xl border border-indigo-100/60 animate-fade-in">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">LMD Course Mark</span>
                        <span className="text-xl font-extrabold text-indigo-700 tracking-tight">
                          {report.predicted_total_mark !== undefined ? `${report.predicted_total_mark}%` : `${Math.round(report.predictedG3 * 5)}%`}
                        </span>
                        <span className="text-[9px] text-slate-500 font-bold block leading-none mt-1">Grade {report.letter_grade || (report.predictedG3 >= 10 ? 'C' : 'F')}</span>
                      </div>

                      <div className="text-center bg-white px-3.5 py-2.5 rounded-xl border border-indigo-100/60 font-mono">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Grade Point</span>
                        <span className="text-xl font-extrabold text-indigo-700 tracking-tight">
                          {report.grade_point !== undefined ? report.grade_point.toFixed(1) : (report.predictedG3 >= 12 ? '3.0' : report.predictedG3 >= 10 ? '2.0' : '0.0')}
                        </span>
                        <span className="text-[9px] text-slate-500 font-bold block leading-none mt-1">GP (4.0 Scale)</span>
                      </div>

                      <div className="text-center bg-white px-3.5 py-2.5 rounded-xl border border-indigo-100/60">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Risk Status</span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full mt-2.5 block text-center leading-none ${
                            report.riskStatus === 'At Risk'
                              ? 'bg-rose-50 text-rose-700 border border-rose-100/60'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-105/60'
                          }`}
                        >
                          {report.riskStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Multidimensional analytical sections */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Key Risk Factors */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
                      <h4 className="text-[10px] font-bold text-rose-600 uppercase tracking-wider pl-1 mb-3 flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 stroke-[2]" />
                        Risk Drivers
                      </h4>
                      <ul className="space-y-2.5">
                        {report.riskFactors.length > 0 ? (
                          report.riskFactors.map((factor, i) => (
                            <li key={i} className="text-xs text-slate-700 font-medium pl-4 relative">
                              <span className="absolute left-0 top-1.5 w-1.5 h-1.5 bg-rose-400 rounded-full" />
                              {factor}
                            </li>
                          ))
                        ) : (
                          <li className="text-xs text-slate-400 italic">No principal risk drivers identified.</li>
                        )}
                      </ul>
                    </div>

                    {/* Socio-Academic Strengths */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
                      <h4 className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider pl-1 mb-3 flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 stroke-[2]" />
                        Inherent Strengths
                      </h4>
                      <ul className="space-y-2.5">
                        {report.strengths.length > 0 ? (
                          report.strengths.map((str, i) => (
                            <li key={i} className="text-xs text-slate-700 font-medium pl-4 relative">
                              <span className="absolute left-0 top-1.5 w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                              {str}
                            </li>
                          ))
                        ) : (
                          <li className="text-xs text-slate-400 italic">No inherent educational boosters mapped.</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Cognitive Styles and Mentorship mappings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Style Advice */}
                    <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex items-start gap-4">
                      <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl shrink-0 mt-0.5 border border-indigo-100/30">
                        <Brain className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-[10px] font-bold text-slate-800 uppercase tracking-wider pl-0.5 mb-1 bg-gradient-to-r from-slate-900 to-indigo-900 bg-clip-text text-transparent">
                          Suggested Learning Style
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                          {report.suggestedLearningStyle}
                        </p>
                      </div>
                    </div>

                    {/* Mentorship pairing advice */}
                    <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex items-start gap-4">
                      <div className="p-2 bg-pink-50 text-pink-700 rounded-xl shrink-0 mt-0.5 border border-pink-100/30">
                        <HeartHandshake className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-[10px] font-bold text-slate-800 uppercase tracking-wider pl-0.5 mb-1 bg-gradient-to-r from-slate-900 to-pink-900 bg-clip-text text-transparent">
                          Ideal Peer Mentor Profile
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                          {report.peerMentorshipCompatibility}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Step-by-Step Action plan */}
                  <div className="border-t pt-5 border-slate-200 space-y-3">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ListChecks className="w-4.5 h-4.5 stroke-[2] text-indigo-600 animate-pulse" />
                      Structured Remediation Action Plan
                    </h4>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs font-medium space-y-1">
                      {renderMarkdownText(report.remediationPlan)}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom control bar with Copy and Print capabilities */}
              {!isLoading && (
                <div className="flex flex-wrap items-center justify-between border-t border-slate-200 pt-5 gap-3 mt-auto">
                  <div className="text-[10px] text-slate-400 font-semibold font-mono tracking-wider">
                    REMEDIATION PROTOCOL: CAMEROON-LMD-ADVISORY
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleCopy}
                      className="text-xs font-bold text-slate-700 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 px-4 py-2 rounded-xl border border-slate-200 hover:border-slate-300 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-indigo-700" />
                          Copied Advisory!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Report
                        </>
                      )}
                    </button>
                    <button
                      onClick={handlePrint}
                      className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Advisory
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
