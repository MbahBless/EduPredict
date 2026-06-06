/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface MetricCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    positive: boolean;
  };
  colorClass?: string;
}

export default function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  colorClass = 'text-blue-600 bg-blue-50'
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex items-start justify-between"
    >
      <div className="space-y-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          {title}
        </span>
        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</span>
          {trend && (
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                trend.positive
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50'
                  : 'bg-rose-50 text-rose-700 border border-rose-100/50'
              }`}
            >
              {trend.value}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 font-medium">{description}</p>
      </div>
      <div className={`p-3 rounded-xl ${colorClass}`}>
        <Icon className="w-5 h-5 stroke-[1.8]" />
      </div>
    </motion.div>
  );
}
