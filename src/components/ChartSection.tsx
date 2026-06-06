/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  AreaChart,
  Area
} from 'recharts';
import { Student } from '../types';
import { Activity, BarChart3, TrendingUp, Award } from 'lucide-react';

interface ChartSectionProps {
  students: Student[];
}

export default function ChartSection({ students }: ChartSectionProps) {
  const total = students.length || 1;

  // 1. Group students by Cameroonian Degree Honours Classifications
  // 3.60 – 4.00 Cumulative GPA -> First Class Honours
  // 3.00 – 3.59 -> Second Class Honours (Upper Division)
  // 2.50 – 2.99 -> Second Class Honours (Lower Division)
  // 2.00 – 2.49 -> Third Class Honours
  // 1.00 – 1.99 -> Pass
  // Under 1.00 -> Fail
  const honorsBands = [
    { name: 'First Class (3.6-4.0)', min: 3.6, max: 4.0, count: 0, color: '#3b82f6' },        // Blue-500
    { name: 'Second Upper (3.0-3.59)', min: 3.0, max: 3.59, count: 0, color: '#10b981' },      // Emerald-500
    { name: 'Second Lower (2.5-2.99)', min: 2.5, max: 2.99, count: 0, color: '#f59e0b' },      // Amber-500
    { name: 'Third Class (2.0-2.49)', min: 2.0, max: 2.49, count: 0, color: '#a855f7' },       // Purple-500
    { name: 'Pass Standing (1.0-1.99)', min: 1.0, max: 1.99, count: 0, color: '#64748b' },     // Slate-500
    { name: 'Fail / Under GPA', min: 0.0, max: 0.99, count: 0, color: '#f43f5e' }             // Rose-500
  ];

  let goodStandingCount = 0;

  students.forEach((s) => {
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    if (gp >= 2.0) {
      goodStandingCount++;
    }
    const matched = honorsBands.find((band) => gp >= band.min && gp <= band.max);
    if (matched) {
      matched.count++;
    } else {
      honorsBands[5].count++;
    }
  });

  const pieData = honorsBands.filter((b) => b.count > 0).map((b) => ({
    name: b.name,
    value: b.count,
    color: b.color
  }));

  // 2. Study Habit Levels vs Average Total Course Marks (0 - 100)
  const studyHoursGroup: Record<number, { sum: number; count: number }> = {
    1: { sum: 0, count: 0 },
    2: { sum: 0, count: 0 },
    3: { sum: 0, count: 0 },
    4: { sum: 0, count: 0 }
  };

  students.forEach((s) => {
    const hours = s.studytime || 2;
    const mark = s.predicted_total_mark !== undefined ? s.predicted_total_mark : Math.round(s.G3 * 5);
    if (studyHoursGroup[hours]) {
      studyHoursGroup[hours].sum += mark;
      studyHoursGroup[hours].count++;
    }
  });

  const studyTimeData = Object.keys(studyHoursGroup).map((key) => {
    const k = Number(key);
    const item = studyHoursGroup[k];
    const avg = item.count > 0 ? Number((item.sum / item.count).toFixed(1)) : 0;
    const labels: Record<number, string> = {
      1: '< 2 Hours',
      2: '2 - 5 Hours',
      3: '5 - 10 Hours',
      4: '> 10 Hours'
    };
    return {
      hoursIndex: k,
      label: labels[k],
      'Average Mark (%)': avg,
      studentsCount: item.count
    };
  });

  // 3. Joint Scatter of CA (30%) vs Predicted Exam (70%)
  const scatterData = students.map((s) => {
    const ca = s.ca_score !== undefined ? s.ca_score : Math.round(s.G1 * 5);
    const exam = s.predicted_exam_score !== undefined ? s.predicted_exam_score : Math.round(s.G2 * 5);
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    return {
      name: s.name,
      CA: ca,
      Exam: exam,
      status: gp < 2.0 ? 'At Risk' : 'Good Standing'
    };
  });
  const atRiskScatter = scatterData.filter((d) => d.status === 'At Risk');
  const onTrackScatter = scatterData.filter((d) => d.status === 'Good Standing');

  // 4. Score distribution frequency out of 100 in 10-point scales
  const intervals = [
    { label: '<40s', min: 0, max: 39.9, count: 0 },
    { label: '40s', min: 40, max: 49.9, count: 0 },
    { label: '50s', min: 50, max: 59.9, count: 0 },
    { label: '60s', min: 60, max: 69.9, count: 0 },
    { label: '70s', min: 70, max: 79.9, count: 0 },
    { label: '80s+', min: 80, max: 100, count: 0 }
  ];

  students.forEach((s) => {
    const t = s.predicted_total_mark !== undefined ? s.predicted_total_mark : Math.round(s.G3 * 5);
    const matched = intervals.find((inter) => t >= inter.min && t <= inter.max);
    if (matched) matched.count++;
  });

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 backdrop-blur-md p-3 px-3.5 border border-slate-200 rounded-xl shadow-lg ring-1 ring-black/5 text-xs font-semibold">
          <p className="text-slate-900 font-bold mb-1">{payload[0].payload.name || payload[0].payload.label}</p>
          {payload.map((p: any, i: number) => (
            <p key={i} style={{ color: p.color || p.payload.color }} className="flex items-center gap-1.5 mt-0.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color || p.payload.color }} />
              {p.name}: {p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Chart 1: Proportions of Honors Degree Classifications */}
      <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs flex flex-col min-h-[350px]">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest pl-0.5">Cameroon Degree Honors</h4>
            <p className="text-xxs text-slate-400 font-bold">Standard GPA classification band proportions</p>
          </div>
        </div>
        
        <div className="flex-1 min-h-[220px] flex items-center justify-center relative">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          
          {/* Centered pass display inside doughnut */}
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-slate-850 tracking-tight">
              {Number(((goodStandingCount / total) * 100).toFixed(0))}%
            </span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Passing (GP ≥ 2.0)</span>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-3 gap-2 text-[8px] font-bold uppercase tracking-wider text-slate-500 border-t pt-4 border-slate-100/50 mt-1">
          {honorsBands.filter((b) => b.count > 0).map((b) => (
            <div key={b.name} className="flex items-center gap-1.5 leading-none">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
              <span className="truncate">{b.name} ({b.count})</span>
            </div>
          ))}
        </div>
      </div>

      {/* Chart 2: Grade Distributions out of 100% */}
      <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs flex flex-col min-h-[350px]">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest pl-0.5">Total Marks Range Spread</h4>
            <p className="text-xxs text-slate-400 font-bold">Students absolute frequencies on LMD weighted marks</p>
          </div>
        </div>
        <div className="flex-1 min-h-[220px]">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={intervals} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="markArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0/50" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 600, fill: '#94a3b8' }} />
              <YAxis tickLine={false} axisLine={false} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 600, fill: '#94a3b8' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" name="Students count" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#markArea)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Study habits vs Cameroonian percentage marks */}
      <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs flex flex-col min-h-[350px]">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest pl-0.5">Study Hours vs LMD Total Mark</h4>
            <p className="text-xxs text-slate-400 font-bold">Average predicted course mark (%) by weekly commitments</p>
          </div>
        </div>
        <div className="flex-1 min-h-[220px]">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={studyTimeData} margin={{ left: -15, right: 10, top: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0/50" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} style={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 600, fill: '#94a3b8' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Average Mark (%)" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {studyTimeData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={entry.hoursIndex >= 3 ? '#4f46e5' : '#818cf8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 4: Correlation of CA (30%) vs Expected Exam (70%) */}
      <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs flex flex-col min-h-[350px]">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest pl-0.5">Joint LMD Exam Covariance</h4>
            <p className="text-xxs text-slate-400 font-bold">Students CA scores vs Predicted Exam marks out of 100</p>
          </div>
        </div>
        <div className="flex-1 min-h-[220px]">
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart margin={{ left: -20, right: 20, top: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0/40" />
              <XAxis type="number" dataKey="CA" name="CA Mark" domain={[0, 100]} tickLine={false} axisLine={false} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 600, fill: '#94a3b8' }} />
              <YAxis type="number" dataKey="Exam" name="Expected Exam" domain={[0, 100]} tickLine={false} axisLine={false} style={{ fontSize: 9, fontFamily: 'monospace', fontWeight: 600, fill: '#94a3b8' }} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
              <Scatter name="Passing Standings" data={onTrackScatter} fill="#10b981" shape="circle" line={false} />
              <Scatter name="Academic Fail risks" data={atRiskScatter} fill="#f43f5e" shape="triangle" line={false} />
              <Legend verticalAlign="bottom" height={36} iconSize={8} iconType="circle" style={{ fontSize: 9, fontWeight: 700, color: '#475569' }} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
