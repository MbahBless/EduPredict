/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, mapScoreToCameroonGrade } from './types';

const FIRST_NAMES = [
  'Emma', 'Lucas', 'Oliver', 'Sophia', 'Liam', 'Isabella', 'Noah', 'Mia', 'Ethan', 'Charlotte',
  'Mason', 'Amelia', 'William', 'Harper', 'James', 'Evelyn', 'Benjamin', 'Abigail', 'Michael', 'Emily',
  'Alexander', 'Elizabeth', 'Daniel', 'Avery', 'Henry', 'Sofia', 'Jackson', 'Ella', 'Sebastian', 'Madison'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson',
  'Martinez', 'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin', 'Jackson', 'Thompson', 'White',
  'Lopez', 'Lee', 'Gonzalez', 'Harris', 'Clark', 'Lewis', 'Robinson', 'Walker', 'Perez', 'Hall'
];

/**
 * Generates an organic, realistic student dataset programmatically to avoid huge static strings
 * while upholding authentic mathematical correlations:
 * - studytime is positively correlated with grades.
 * - failures and absences are negatively correlated with grades.
 * - G1 and G2 are heavily correlated with final grade G3.
 */
export function generateInitialDataset(): Student[] {
  const students: Student[] = [];

  for (let i = 0; i < 120; i++) {
    // Generate name deterministically
    const fIdx = (i * 7) % FIRST_NAMES.length;
    const lIdx = (i * 13) % LAST_NAMES.length;
    const name = `${FIRST_NAMES[fIdx]} ${LAST_NAMES[lIdx]}`;

    const school = i % 10 < 8 ? 'GP' : 'MS';
    const sex = i % 2 === 0 ? 'F' : 'M';
    const age = 15 + (i % 4);
    const address = i % 5 < 4 ? 'U' : 'R';
    const famsize = i % 3 === 0 ? 'LE3' : 'GT3';
    const Pstatus = i % 8 === 0 ? 'A' : 'T';

    // Parent education (strongly correlated to study support and studytime)
    const Medu = Math.min(4, Math.floor((i % 4) + 1));
    const Fedu = Math.min(4, Math.max(1, Medu - (i % 2)));

    const jobs = ['teacher', 'health', 'services', 'at_home', 'other'];
    const Mjob = jobs[(i * 3) % jobs.length];
    const Fjob = jobs[(i * 2 + 1) % jobs.length];

    const reason = ['home', 'reputation', 'course', 'other'][(i * 4) % 4];
    const guardian = i % 12 === 0 ? 'other' : i % 3 === 0 ? 'father' : 'mother';

    // Travel time (1 to 4)
    const traveltime = address === 'R' ? Math.min(4, Math.floor(Math.random() * 2 + 2)) : 1;

    // Study time (1 to 4)
    // Correlate studytime positively with base learning qualities
    const studytimeFactor = (i % 4) + 1;
    const studytime = studytimeFactor as 1 | 2 | 3 | 4;

    // Failures (0 to 4)
    // Negatively correlated with study time
    let failures = 0;
    if (studytimeFactor === 1 && i % 3 === 0) {
      failures = Math.min(3, Math.floor((i % 3) + 1));
    }

    const schoolsup = (i % 11 === 0 ? 'yes' : 'no') as 'yes' | 'no';
    const famsup = (i % 3 < 2 ? 'yes' : 'no') as 'yes' | 'no';
    const paid = (i % 5 === 0 ? 'yes' : 'no') as 'yes' | 'no';
    const activities = (i % 2 === 0 ? 'yes' : 'no') as 'yes' | 'no';
    const nursery = (i % 7 < 6 ? 'yes' : 'no') as 'yes' | 'no';
    const higher = (studytimeFactor >= 2 && i % 20 !== 0 ? 'yes' : 'no') as 'yes' | 'no';
    const internet = (i % 9 !== 0 ? 'yes' : 'no') as 'yes' | 'no';
    const romantic = (i % 4 === 0 ? 'yes' : 'no') as 'yes' | 'no';

    const famrel = Math.min(5, Math.max(1, 3 + (i % 3)));
    const freetime = Math.min(5, Math.max(1, 2 + (i % 4)));
    const goout = Math.min(5, Math.max(1, 1 + (i % 5)));
    
    // Alcohol consumption
    const Dalc = goout >= 4 ? Math.min(5, Math.max(1, i % 3 + 1)) : 1;
    const Walc = Math.min(5, Math.max(1, Dalc + (i % 2)));
    const health = Math.min(5, Math.max(1, 3 + (i % 3)));

    // Absences: higher failures or higher outings -> more absences
    let absences = Math.floor((failures * 4) + (goout * 1.5) + (i % 5));
    if (i % 15 === 0) absences += 12; // Outliers

    // Grade Generations with direct mathematical co-variances
    // baseTotal (out of 100): depend on studytime, family support, parents' ed, negatively on absences & failures
    let baseTotal = 48; // Base passing score
    baseTotal += studytime * 6;
    baseTotal -= failures * 12;
    baseTotal -= (absences > 12 ? 8 : 0);
    baseTotal += (higher === 'yes' ? 7 : 0);
    baseTotal += (Medu + Fedu) * 1.5;
    baseTotal += (schoolsup === 'yes' ? 4 : 0);

    // Continuous Assessment (CA) Score (out of 100)
    // Strongly correlated with studytime and attendance, plus random noise
    const noiseCA = ((i * 17) % 15) - 7.5; // -7.5 to 7.5
    let ca_score = Math.round(baseTotal + noiseCA);
    ca_score = Math.max(15, Math.min(100, ca_score));

    // Final Exam Score (out of 100)
    // Strongly correlated with CA score and negatively influenced by extreme absences
    const noiseExam = ((i * 23) % 11) - 5; // -5 to 5
    let exam_score = Math.round(ca_score * 0.94 + noiseExam);
    if (absences > 20) {
      exam_score = Math.max(0, exam_score - 18);
    }
    let predicted_exam_score = Math.max(10, Math.min(100, exam_score));

    // Total Cameroonian Mark (30% CA + 70% Exam)
    let predicted_total_mark = Math.round((ca_score * 0.30 + predicted_exam_score * 0.70) * 10) / 10;
    predicted_total_mark = Math.max(0, Math.min(100, predicted_total_mark));

    // Get grade classification and grade points
    const gradeDetails = mapScoreToCameroonGrade(predicted_total_mark);

    // Mapped G1, G2, G3 scales (0-20) for fallback chart elements
    let G1 = Math.round((ca_score / 100) * 20 * 10) / 10;
    let G2 = Math.round((predicted_exam_score / 100) * 20 * 10) / 10;
    let G3 = Math.round((predicted_total_mark / 100) * 20 * 10) / 10;

    // Cameroonian courses with official Credit weights
    const COURSES = [
      { code: 'SWE304', title: 'Software Engineering', credit: 4 },
      { code: 'MAT201', title: 'Calculus & Real Analysis', credit: 3 },
      { code: 'EET312', title: 'Analog Electronics', credit: 4 },
      { code: 'CHM201', title: 'Physical Chemistry', credit: 3 },
      { code: 'LMD202', title: 'Academic Methodology', credit: 2 },
      { code: 'COS311', title: 'Database Systems', credit: 6 }
    ];
    const assignedCourse = COURSES[i % COURSES.length];

    students.push({
      id: `ST${1000 + i}`,
      name,
      school,
      sex,
      age,
      address,
      famsize,
      Pstatus,
      Medu,
      Fedu,
      Mjob,
      Fjob,
      reason,
      guardian,
      traveltime,
      studytime,
      failures,
      schoolsup,
      famsup,
      paid,
      activities,
      nursery,
      higher,
      internet,
      romantic,
      famrel,
      freetime,
      goout,
      Dalc,
      Walc,
      health,
      absences,
      G1,
      G2,
      G3,
      
      // Cameroonian properties
      ca_score,
      predicted_exam_score,
      predicted_total_mark,
      predicted_grade_point: gradeDetails.grade_point,
      letter_grade: gradeDetails.letter_grade,
      course_code: assignedCourse.code,
      course_title: assignedCourse.title,
      credit_value: assignedCourse.credit,
      academic_status: gradeDetails.academic_status,
      at_risk: gradeDetails.at_risk
    });
  }

  return students;
}
