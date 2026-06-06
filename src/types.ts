/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  id: string;
  name: string;
  school: string; // e.g. 'UB' (Buea), 'UY1' (Yaounde I), 'UD' (Douala)
  sex: string; // 'F' | 'M'
  age: number; // 15-28
  address: string; // 'U' | 'R'
  famsize: string; // 'LE3' | 'GT3'
  Pstatus: string; // 'T' | 'A'
  Medu: number; // 0-4
  Fedu: number; // 0-4
  Mjob: string; // 'teacher' | 'health' | 'services' | 'at_home' | 'other'
  Fjob: string; // 'teacher' | 'health' | 'services' | 'at_home' | 'other'
  reason: string; // 'home' | 'reputation' | 'course' | 'other'
  guardian: string; // 'mother' | 'father' | 'other'
  traveltime: number; // 1-4
  studytime: number; // 1-4
  failures: number; // 0-4
  schoolsup: 'yes' | 'no';
  famsup: 'yes' | 'no';
  paid: 'yes' | 'no';
  activities: 'yes' | 'no';
  nursery: 'yes' | 'no';
  higher: 'yes' | 'no';
  internet: 'yes' | 'no';
  romantic: 'yes' | 'no';
  famrel: number; // 1-5
  freetime: number; // 1-5
  goout: number; // 1-5
  Dalc: number; // 1-5
  Walc: number; // 1-5
  health: number; // 1-5
  absences: number; // 0-93
  G1: number; // 0-20 (Mapped from ca_score / 5)
  G2: number; // 0-20 (Mapped from predicted_exam_score / 5)
  G3: number; // 0-20 (Mapped from predicted_total_mark / 5)

  // Cameroonian Institutional Credit System fields
  ca_score: number;             // Continuous Assessment mark (0-100)
  predicted_exam_score: number; // Predicted exam mark (0-100)
  predicted_total_mark: number; // Mapped total score (0-100) = CA * 0.3 + Exam * 0.7
  predicted_grade_point: number; // GP mapping (0.0 to 4.0)
  letter_grade: string;         // 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'
  course_code: string;          // e.g. 'SWE304', 'EET312'
  course_title: string;         // e.g. 'Software Engineering', 'Calculus II'
  credit_value: number;         // 2, 3, 4, 6 credit value weights
  academic_status: string;      // e.g., 'Excellent', 'Satisfactory', 'Fail'
  at_risk: boolean;             // True if grade point < 2.0 (Fail or Conditional Fail status)
}

export interface PredictionResult {
  predicted_total_mark: number;
  predicted_exam_score: number;
  letter_grade: string;
  grade_point: number;
  status: string;
  at_risk: boolean;
  confidence: number;
}

export interface ModelMetrics {
  regression: {
    mse: number;
    rmse: number;
    r2: number;
  };
  classification: {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
  };
  features: {
    feature: string;
    coefficient: number;
    impact: 'positive' | 'negative' | 'neutral';
  }[];
}

export interface InterventionReport {
  studentName: string;
  predictedG3: number; // Mapped total G3 out of 20
  predicted_total_mark: number; // out of 100
  letter_grade: string;
  grade_point: number;
  riskStatus: 'At Risk' | 'On Track';
  riskFactors: string[];
  strengths: string[];
  remediationPlan: string;
  suggestedLearningStyle: string;
  peerMentorshipCompatibility: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url?: string;
  google_id?: string;
  createdAt: string;
}

export function mapScoreToCameroonGrade(score: number): {
  letter_grade: string;
  grade_point: number;
  academic_status: string;
  at_risk: boolean;
} {
  const s = Math.round(score * 10) / 10; // Round to 1 decimal place
  if (s >= 80) return { letter_grade: 'A', grade_point: 4.0, academic_status: 'Excellent', at_risk: false };
  if (s >= 70) return { letter_grade: 'B+', grade_point: 3.5, academic_status: 'Very Good', at_risk: false };
  if (s >= 60) return { letter_grade: 'B', grade_point: 3.0, academic_status: 'Good', at_risk: false };
  if (s >= 55) return { letter_grade: 'C+', grade_point: 2.5, academic_status: 'Fairly Good', at_risk: false };
  if (s >= 50) return { letter_grade: 'C', grade_point: 2.0, academic_status: 'Satisfactory', at_risk: false };
  if (s >= 45) return { letter_grade: 'D+', grade_point: 1.5, academic_status: 'Weak', at_risk: true };
  if (s >= 40) return { letter_grade: 'D', grade_point: 1.0, academic_status: 'Very Weak', at_risk: true };
  return { letter_grade: 'F', grade_point: 0.0, academic_status: 'Fail', at_risk: true };
}

