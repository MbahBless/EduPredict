/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, GraduationCap, ArrowUpDown, Sparkles, Filter, ChevronLeft, ChevronRight, BookOpen, FileDown } from 'lucide-react';
import { Student } from '../types';
import { generateRegistryReportPDF } from '../lib/pdfGenerator';

interface StudentTableProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
  isLoadingExplain: boolean;
}

export default function StudentTable({ students, onSelectStudent, isLoadingExplain }: StudentTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterUniversity, setFilterUniversity] = useState<'ALL' | 'UB' | 'UY1' | 'UD'>('ALL');
  const [filterRisk, setFilterRisk] = useState<'ALL' | 'AT_RISK' | 'GOOD_STANDING'>('ALL');
  const [sortField, setSortField] = useState<'name' | 'ca_score' | 'predicted_exam_score' | 'predicted_total_mark' | 'predicted_grade_point' | 'absences'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Search and Filter records
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.course_code && student.course_code.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesUniversity = filterUniversity === 'ALL' || student.school === filterUniversity;
    
    // In Cameroonian system, passing mark is 50% (GP >= 2.0). < 2.0 (under 50%) is "At Risk" (Fail or Conditional Fail)
    const isAtRisk = (student.predicted_grade_point ?? 0) < 2.0;
    const matchesRisk =
      filterRisk === 'ALL' ||
      (filterRisk === 'AT_RISK' && isAtRisk) ||
      (filterRisk === 'GOOD_STANDING' && !isAtRisk);

    return matchesSearch && matchesUniversity && matchesRisk;
  });

  // Sort records
  const sortedStudents = [...filteredStudents].sort((a, b) => {
    let valA = a[sortField as keyof Student];
    let valB = b[sortField as keyof Student];

    if (valA === undefined) valA = 0;
    if (valB === undefined) valB = 0;

    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    } else if (typeof valA === 'number' && typeof valB === 'number') {
      return sortAsc ? valA - valB : valB - valA;
    }
    return 0;
  });

  // Paginate records
  const totalItems = sortedStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStudents = sortedStudents.slice(startIndex, startIndex + itemsPerPage);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setCurrentPage(1);
  };

  const changePage = (direction: 'next' | 'prev') => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getUniversityName = (code: string) => {
    switch (code) {
      case 'UB': return 'Univ of Buea';
      case 'UY1': return 'Univ of Yaoundé I';
      case 'UD': return 'Univ of Douala';
      default: return 'Cameroon Univ';
    }
  };

  return (
    <div className="backdrop-blur-md bg-gradient-to-br from-white/70 via-white/55 to-white/40 rounded-2xl border border-white/80 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Table search & filter controls */}
      <div className="p-6 border-b border-white/60 flex flex-wrap gap-4 items-center justify-between bg-white/20 backdrop-blur-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="w-5 h-5 stroke-[1.8] text-indigo-600" />
            LMD Academic Performance Registry (Cameroon)
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Active credit monitoring tracking {totalItems} filtered student course records (GPA 30/70 compose)
          </p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {/* Download Registry Report Button */}
          <button
            onClick={() => generateRegistryReportPDF(sortedStudents)}
            className="flex items-center gap-1.5 border border-indigo-200 bg-indigo-50/75 hover:bg-indigo-600 text-indigo-700 hover:text-white backdrop-blur-xs px-3.5 py-2.5 rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer mr-1"
            title="Download Roster & Remediation Insights PDF"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>Download Registry (PDF)</span>
          </button>

          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="Search name, ID, course..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-4 py-2.5 text-xs font-semibold border border-white/70 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none rounded-xl flex-1 placeholder-slate-400 text-slate-800 bg-white/50 backdrop-blur-xs transition-all w-48 sm:w-64 shadow-xs"
            />
          </div>

          {/* School filter */}
          <div className="flex items-center gap-1.5 border border-white/70 bg-white/45 backdrop-blur-xs px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 shadow-sm">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterUniversity}
              onChange={(e) => {
                setFilterUniversity(e.target.value as any);
                setCurrentPage(1);
              }}
              className="outline-none bg-transparent cursor-pointer pr-1"
            >
              <option value="ALL">All Universities</option>
              <option value="UB">University of Buea</option>
              <option value="UY1">University of Yaoundé I</option>
              <option value="UD">University of Douala</option>
            </select>
          </div>

          {/* Risk filter */}
          <div className="flex items-center gap-1.5 border border-white/70 bg-white/45 backdrop-blur-xs px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 shadow-sm">
            <select
              value={filterRisk}
              onChange={(e) => {
                setFilterRisk(e.target.value as any);
                setCurrentPage(1);
              }}
              className="outline-none bg-transparent cursor-pointer pr-1"
            >
              <option value="ALL">All Academic Standings</option>
              <option value="GOOD_STANDING">Good Standing (GP ≥ 2.0)</option>
              <option value="AT_RISK">At Risk (Fail / GP &lt; 2.0)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Actual Data Table representation */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/40">
          <thead className="bg-white/45">
            <tr>
              <th className="px-6 py-4 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Student & Institution
              </th>
              <th className="px-4 py-4 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Course registered
              </th>
              <th className="px-4 py-4 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => toggleSort('ca_score')}>
                <div className="flex items-center justify-center gap-1 pl-1">
                  CA Mark (30%)
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="px-4 py-4 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => toggleSort('predicted_exam_score')}>
                <div className="flex items-center justify-center gap-1 pl-1">
                  Pred. Exam (70%)
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="px-4 py-4 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => toggleSort('predicted_total_mark')}>
                <div className="flex items-center justify-center gap-1 pl-1">
                  Pred. Total
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="px-4 py-4 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => toggleSort('predicted_grade_point')}>
                <div className="flex items-center justify-center gap-1 pl-1">
                  Grade Point
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="px-4 py-4 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => toggleSort('absences')}>
                <div className="flex items-center justify-center gap-1 pl-1">
                  Absences
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="px-6 py-4 text-right text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                AI Advisory actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white/20 divide-y divide-white/60">
            {paginatedStudents.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-xs font-semibold text-slate-400 italic">
                  No student records matching active filters found in our local database.
                </td>
              </tr>
            ) : (
              paginatedStudents.map((stud) => {
                const caVal = stud.ca_score !== undefined ? stud.ca_score : Math.round(stud.G1 * 5);
                const examVal = stud.predicted_exam_score !== undefined ? stud.predicted_exam_score : Math.round(stud.G2 * 5);
                const totalVal = stud.predicted_total_mark !== undefined ? stud.predicted_total_mark : Math.round(stud.G3 * 5);
                const gpVal = stud.predicted_grade_point !== undefined ? stud.predicted_grade_point : (stud.G3 >= 10 ? 2.0 : 0.0);
                const letterVal = stud.letter_grade || (stud.G3 >= 16 ? 'A' : stud.G3 >= 14 ? 'B' : stud.G3 >= 10 ? 'C' : 'F');
                const isAtRisk = gpVal < 2.0;

                return (
                  <tr key={stud.id} className="hover:bg-slate-55/20 transition-colors">
                    {/* Student Name */}
                    <td className="px-6 py-4 text-whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-indigo-700 bg-indigo-50/80 border border-indigo-100/30`}>
                          {stud.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{stud.name}</div>
                          <div className="text-[10px] text-slate-500 font-bold font-sans mt-0.5 uppercase tracking-wider">
                            ID: {stud.id} • {getUniversityName(stud.school)}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Course details */}
                    <td className="px-4 py-4 max-w-[150px]">
                      <div className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">{stud.course_code || 'SWE304'}</div>
                          <div className="text-[9px] text-slate-500 font-semibold truncate hover:text-clip">{stud.course_title || 'Software Engineering'} <span className="font-bold">({stud.credit_value || 3} Credits)</span></div>
                        </div>
                      </div>
                    </td>

                    {/* CA score (30%) */}
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-700 font-extrabold">{caVal}</span>
                      <span className="text-[9px] text-slate-400 font-medium block">/100</span>
                    </td>

                    {/* Predicted Exam Score (70%) */}
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-700 font-semibold">{examVal}</span>
                      <span className="text-[9px] text-slate-400 font-medium block">/100</span>
                    </td>

                    {/* Predicted Total Mark out of 100 */}
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center">
                        <span className={`font-mono text-xs font-extrabold ${isAtRisk ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {totalVal}%
                        </span>
                        <span className={`text-[9px] font-bold tracking-wider uppercase rounded px-1.5 py-0.2 mt-0.8 border ${isAtRisk ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                          Grade: {letterVal}
                        </span>
                      </div>
                    </td>

                    {/* Grade Point */}
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center">
                        <span className={`font-mono text-sm font-extrabold ${isAtRisk ? 'text-rose-700' : 'text-indigo-700'}`}>
                          {gpVal.toFixed(1)}
                        </span>
                        <span className="text-[9px] text-slate-400 font-bold">GP (4.0)</span>
                      </div>
                    </td>

                    {/* absences */}
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <span className={`font-mono text-xs font-semibold ${stud.absences > 12 ? 'text-amber-600 font-bold' : 'text-slate-500'}`}>
                        {stud.absences}
                      </span>
                    </td>

                    {/* Actions advisor button */}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onSelectStudent(stud)}
                        disabled={isLoadingExplain}
                        className="text-xs font-bold text-indigo-600 hover:text-white bg-indigo-50 hover:bg-indigo-600 px-3.5 py-2 rounded-xl transition-all inline-flex items-center gap-1.5 hover:shadow-sm active:scale-95 disabled:opacity-50 border border-indigo-100 hover:border-indigo-600 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Advisor
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination component */}
      <div className="p-4 border-t border-white/60 flex items-center justify-between bg-white/10 backdrop-blur-xs mt-auto text-xs font-semibold text-slate-500">
        <div>
          Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to{' '}
          <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of{' '}
          <span className="font-bold text-slate-900">{totalItems}</span> targets
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => changePage('prev')}
            disabled={currentPage === 1}
            className="p-1.5 border border-white/75 bg-white/50 rounded-lg hover:border-indigo-500 hover:text-indigo-600 transition-all disabled:opacity-40 disabled:hover:border-white/75 disabled:hover:text-slate-500 cursor-pointer backdrop-blur-xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-slate-450 font-bold">
            Page <span className="text-slate-900 font-bold">{currentPage}</span> of{' '}
            <span className="text-slate-900 font-bold">{totalPages}</span>
          </span>
          <button
            onClick={() => changePage('next')}
            disabled={currentPage === totalPages}
            className="p-1.5 border border-white/75 bg-white/50 rounded-lg hover:border-indigo-500 hover:text-indigo-600 transition-all disabled:opacity-40 disabled:hover:border-white/75 disabled:hover:text-slate-500 cursor-pointer backdrop-blur-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
