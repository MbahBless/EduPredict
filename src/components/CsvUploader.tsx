/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, FileCode, CheckCircle, AlertCircle, RotateCcw } from 'lucide-react';

interface CsvUploaderProps {
  onUploadSuccess: (importedCount: number) => void;
  onReset: () => void;
  isProcessing: boolean;
}

export default function CsvUploader({ onUploadSuccess, onReset, isProcessing }: CsvUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setError('Invalid file format. Please select a valid .csv file.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      try {
        const response = await fetch('/api/bulk-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csvText: text })
        });
        
        let data: any = {};
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const textRes = await response.text();
          console.warn('Non-JSON response from bulk-upload:', textRes);
        }

        if (response.ok) {
          setSuccessMsg(`Successfully imported ${data.importedCount} student records!`);
          onUploadSuccess(data.importedCount);
        } else {
          setError(data.error || 'Failed to process the CSV contents.');
        }
      } catch (err: any) {
        setError('Communication failure with the predictive server.');
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="backdrop-blur-md bg-gradient-to-br from-white/75 via-white/55 to-white/40 p-6 rounded-2xl border border-white/80 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Ingest Student Dataset</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5 font-semibold">Batch upload academic profiles and recalculate predictions.</p>
        </div>
        <button
          onClick={onReset}
          className="text-xs font-bold text-slate-700 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-rose-200 transition-all flex items-center gap-1.5 cursor-pointer"
          title="Restore preloaded database default"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Seed
        </button>
      </div>

      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={handleButtonClick}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]'
            : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileChange}
          disabled={isProcessing}
        />
        
        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100/40">
          <Upload className="w-5 h-5 stroke-[1.8] animate-pulse" />
        </div>
        
        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-700">
            Drag & drop student CSV file here
          </p>
          <p className="text-xs text-slate-400 font-medium">
            or <span className="text-indigo-600 font-bold hover:underline">browse files</span> on your computer
          </p>
        </div>

        <div className="text-[10px] bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-150 flex items-center gap-1.5 text-slate-400 font-semibold font-sans tracking-wide">
          <FileCode className="w-3.5 h-3.5 text-slate-400" />
          Requires headers: name, G1, G2, studytime, absences
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 stroke-[2] mt-0.5 text-rose-600" />
          <div>{error}</div>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-3 rounded-xl flex items-start gap-2.5 text-xs font-medium animate-fade-in">
          <CheckCircle className="w-4 h-4 shrink-0 stroke-[2] mt-0.5 text-emerald-600" />
          <div>{successMsg}</div>
        </div>
      )}
    </div>
  );
}
