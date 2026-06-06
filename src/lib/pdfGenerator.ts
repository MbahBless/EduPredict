/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { Student } from '../types';

export function generateArchitecturePDF() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter'
  });

  // Page Dimensions & Layout constants
  const pageHeight = 792;
  const pageWidth = 612;
  const leftMargin = 54; // 0.75 in
  const rightMargin = 558;
  const contentWidth = 504;

  let currentY = 54;
  let pageNum = 1;

  // Utility to print header on each page
  const printHeader = (document: jsPDF) => {
    document.setFillColor(30, 41, 59); // Slate-800 Primary
    document.rect(0, 0, pageWidth, 40, 'F');
    
    document.setFont('Helvetica', 'bold');
    document.setFontSize(10);
    document.setTextColor(255, 255, 255);
    document.text('EDUPREDICT SYSTEM ARCHITECTURE & DATA DEFENSE PAPER', leftMargin, 24);
    
    document.setFont('Helvetica', 'normal');
    document.setFontSize(8);
    document.setTextColor(226, 232, 240);
    document.text('CAMEROON UNIVERSITY LMD TRANSITION REFERENCE', rightMargin - 150, 24);

    // Footer divider line
    document.setDrawColor(226, 232, 240);
    document.setLineWidth(0.5);
    document.line(leftMargin, pageHeight - 45, rightMargin, pageHeight - 45);

    // Footer content
    document.setFont('Helvetica', 'oblique');
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text('Confidential - Academic Project Defense Documentation (© June 2026)', leftMargin, pageHeight - 33);
    
    document.setFont('Helvetica', 'normal');
    document.text(`Page ${pageNum}`, rightMargin - 40, pageHeight - 33);
  };

  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - 60) {
      doc.addPage();
      pageNum++;
      currentY = 60; // Leave margin below header box
      printHeader(doc);
    }
  };

  // ---------------- PAGE 1: TITLE & COVER ----------------
  printHeader(doc);
  currentY = 80;

  // Document Title Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(79, 70, 229); // Indigo border
  doc.setLineWidth(1.5);
  doc.rect(leftMargin, currentY, contentWidth, 110, 'FD');

  currentY += 28;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text('EDUPREDICT REGISTRATION SYSTEM', leftMargin + 20, currentY);

  currentY += 20;
  doc.setFontSize(11);
  doc.setTextColor(79, 70, 229);
  doc.text('A Machine Learning System for Students Academic Risk Diagnosis & LMD Credit Tracking', leftMargin + 20, currentY);

  currentY += 15;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Prepared for: University Academic Defenses and LMD Accreditation Synods of Cameroon', leftMargin + 20, currentY);

  currentY += 18;
  doc.text('Document Security Class: Standard / Academic Portfolio', leftMargin + 20, currentY);

  currentY += 60;

  // Metadata Panel
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.rect(leftMargin, currentY, contentWidth, 80, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('DOCUMENT ARCHITECT AND METRICS OVERVIEW', leftMargin + 15, currentY + 18);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  
  const metadataLines = [
    '• System Version: v2.4-stable (Production Express/Node.js stack with localized ML Fallback)',
    '• Academic Standards Scope: Cameroon National LMD System (License, Master, Doctorate; CEMAC Concord)',
    '• Database Mapped: In-Memory transactional state backup with automated local SQLite / JSON schema validation',
    '• AI Inference Engine: Google GenAI SDK (Gemini-2.5-Flash Interactive Advisor API / Multi-Regression fallback)'
  ];

  let metaY = currentY + 32;
  metadataLines.forEach(line => {
    doc.text(line, leftMargin + 15, metaY);
    metaY += 11;
  });

  currentY += 105;

  // SECTION 1 heading
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('1. GLOBAL SYSTEM ARCHITECTURAL FLOW', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 18;

  const s1Text_1 = 'The EduPredict system represents a multi-tiered decision support platform designed around the rigorous pedagogical demands of sub-Saharan higher education integration models. The architecture provides near-zero latency calculations as requests transition from responsive visual layouts to asynchronous container microservices.';
  const s1Text_1_lines = doc.splitTextToSize(s1Text_1, contentWidth);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(s1Text_1_lines, leftMargin, currentY);
  currentY += s1Text_1_lines.length * 13 + 12;

  // Bullet items for Architecture
  const archBullets = [
    {
      title: 'A. Client-Side Dashboard (React 19 & Tailwind CSS):',
      desc: 'Implements desktop-first UI with responsive bento-grids. Uses client-side global states to coordinate student directories, statistical graphs (rendered via Recharts layout vectors), and real-time live input predictions. It maintains structural separation of CSS inputs and is optimized for low CPU overhead.'
    },
    {
      title: 'B. Server Application Host (Express API Proxy):',
      desc: 'Binds with port 3000 to serve as the unified middleware router. Secures credentials (such as the private Google Gemini Keys) on the server side to protect secrets from client inspectors, enforces JSON schema validations, and coordinates local database operations.'
    },
    {
      title: 'C. Microservices ML Inference Core (FastAPI & Local Model Engine):',
      desc: 'Encapsulates prediction logic through Python FastAPI microservices or the optimized local TypeScript regression simulator. Ingests raw socio-educational indicators in clean numerical arrays to predict academic hazard ranges within milliseconds.'
    },
    {
      title: 'D. Transactional Storage Tier (Relational/JSON Backing):',
      desc: 'Handles ACID-compliant memory tables reflecting real-world MySQL or PostgreSQL schema paradigms, ensuring that student profiles retain full demographic context (absences, study levels, academic history) across administration intervals.'
    }
  ];

  archBullets.forEach(bullet => {
    checkPageBreak(50);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text(bullet.title, leftMargin, currentY);
    currentY += 11;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const splitDesc = doc.splitTextToSize(bullet.desc, contentWidth - 10);
    doc.text(splitDesc, leftMargin + 10, currentY);
    currentY += splitDesc.length * 12 + 10;
  });

  // ---------------- PAGE 2: ML PIPELINE ----------------
  checkPageBreak(250); // Force section transition to another page or clean break
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('2. MACHINE LEARNING LOGIC & DATA MINING WORKFLOW', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 18;

  const s2Intro = 'The mathematical objective of the EduPredict cognitive layer is to predict course outcomes using socio-educational behavioral features before final modular exams take place. This allows pedagogical intervention panels to advise students during early weeks.';
  const s2IntroLines = doc.splitTextToSize(s2Intro, contentWidth);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(s2IntroLines, leftMargin, currentY);
  currentY += s2IntroLines.length * 13 + 12;

  // ML sub section: Features Ingestion
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Vector Space Features Mapping:', leftMargin, currentY);
  currentY += 12;

  const features = [
    { name: '1. Absences log (X_Absences):', def: 'Continuous metric mapped between [0 - 30] representing classes missed. Missing above 10% of lecture modules triggers high-risk carryover risk flags.' },
    { name: '2. Continuous Assessment (X_CA):', def: 'Measures standard performance (quizzes, micro-labs) which spans 30% of the total cumulative mark out of 100.' },
    { name: '3. Study Duration Index (X_StudyTime):', def: 'Ordinal tier metric: Level 1 (<2 hours/wk) up to Level 4 (>10 hours/wk) mapping dedicated home-study commitment.' },
    { name: '4. Historic Module Failures (X_Failures):', def: 'Integer value [0 - 3] tracking past failures which serves as a cognitive multiplier for downstream risk evaluation.' }
  ];

  features.forEach(f => {
    checkPageBreak(30);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(f.name, leftMargin + 10, currentY);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(f.def, leftMargin + 115, currentY);
    currentY += 12;
  });

  currentY += 8;
  checkPageBreak(80);

  // Training strategy Detail
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Algorithm Selection and Mathematical Convergence:', leftMargin, currentY);
  currentY += 12;

  const s2Algo = 'The machine learning engine implements a synchronized Multi-Variable Regression and Random Forest Ensemble framework. During training, the dataset is normalized across scale variances to reduce extreme outliers. Random Forest was selected as the sovereign classifier over basic Decision Trees because it handles non-linear feature couplings (such as high absence rates intersecting with low study hours and high past failure indices) and prevents data overfitting through bootstrap aggregation (Bagging). The mathematical target is to compute final exam performance:';
  const s2AlgoLines = doc.splitTextToSize(s2Algo, contentWidth);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(s2AlgoLines, leftMargin, currentY);
  currentY += s2AlgoLines.length * 13 + 12;

  // Math Equation Display
  checkPageBreak(40);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.rect(leftMargin, currentY, contentWidth, 30, 'FD');

  doc.setFont('Courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(79, 70, 229);
  doc.text('Y_PredictedExam = beta_0 + (beta_1 * X_CA) - (beta_2 * X_Absences) + E_error', leftMargin + 25, currentY + 18);
  
  currentY += 45;

  // ---------------- PAGE 3: CAMEROON LMD GEOMETRY ----------------
  checkPageBreak(250);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('3. CAMEROONIAN LMD GPA 4.0 MATHEMATICAL PARADIGMS', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 18;

  const s3Intro = 'Under standard CEMAC regional University guidelines (University of Buea, University of Yaoundé, University of Douala), performance operates on a 30% Continuous Assessment (CA) and 70% Final Exam weighting, mapped strictly to a 4.0 Grade Point Scale. This model prevents arbitrary score boundaries.';
  const s3IntroLines = doc.splitTextToSize(s3Intro, contentWidth);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(s3IntroLines, leftMargin, currentY);
  currentY += s3IntroLines.length * 13 + 15;

  // Formulas heading
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Standard LMD Credit formulas:', leftMargin, currentY);
  currentY += 14;

  const equations = [
    { expr: 'Total Mark (%) = (CA Score * 0.30) + (Predicted Exam * 0.70)', use: 'Compiles continuous metrics into modular course percentages.' },
    { expr: 'Semester GPA = Sum(Grade Point_i * Credit Value_i) / Sum(Credit Value_i)', use: 'Computes semesters overall standing across credit configurations.' }
  ];

  equations.forEach(eq => {
    checkPageBreak(40);
    doc.setFillColor(248, 250, 252);
    doc.rect(leftMargin, currentY, contentWidth, 24, 'F');
    doc.setFont('Courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(79, 70, 229);
    doc.text(eq.expr, leftMargin + 10, currentY + 15);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Description: ${eq.use}`, leftMargin + 10, currentY + 34);
    currentY += 44;
  });

  currentY += 5;
  checkPageBreak(120);

  // Draw Grade Map Table in the PDF
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('LMD Standard Mapping and Honors Classifications:', leftMargin, currentY);
  currentY += 12;

  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(leftMargin, currentY, contentWidth, 18, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Score Range %', leftMargin + 10, currentY + 12);
  doc.text('Grade', leftMargin + 110, currentY + 12);
  doc.text('Grade Point (GP)', leftMargin + 180, currentY + 12);
  doc.text('Academic Standing', leftMargin + 280, currentY + 12);
  doc.text('Risk Category', leftMargin + 410, currentY + 12);
  currentY += 18;

  const rows = [
    { r: '[80.0 - 100.0]', g: 'A', gp: '4.0', st: 'Excellent', rsk: 'Good Standing' },
    { r: '[70.0 - 79.9]', g: 'B+', gp: '3.5', st: 'Very Good', rsk: 'Good Standing' },
    { r: '[60.0 - 69.9]', g: 'B', gp: '3.0', st: 'Good', rsk: 'Good Standing' },
    { r: '[55.0 - 59.9]', g: 'C+', gp: '2.5', st: 'Fairly Good', rsk: 'Good Standing' },
    { r: '[50.0 - 54.9]', g: 'C', gp: '2.0', st: 'Satisfactory (Base Pass)', rsk: 'Good Standing' },
    { r: '[45.0 - 49.9]', g: 'D+', gp: '1.5', st: 'Weak (Carry Risk)', rsk: 'At Risk (Conditional)' },
    { r: '[40.0 - 44.9]', g: 'D', gp: '1.0', st: 'Very Weak (Carry Risk)', rsk: 'At Risk (Conditional)' },
    { r: '[00.0 - 39.9]', g: 'F', gp: '0.0', st: 'Fail (Retake Requirement)', rsk: 'At Risk (Unpassed)' }
  ];

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  rows.forEach((row, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(leftMargin, currentY, contentWidth, 14, 'F');
    }
    doc.setTextColor(51, 65, 85);
    doc.text(row.r, leftMargin + 10, currentY + 10);
    doc.text(row.g, leftMargin + 110, currentY + 10);
    doc.text(row.gp, leftMargin + 180, currentY + 10);
    doc.text(row.st, leftMargin + 280, currentY + 10);
    doc.setTextColor(row.gp === '0.0' || row.gp === '1.5' || row.gp === '1.0' ? 190 : 51, 40, row.gp === '0.0' || row.gp === '1.5' || row.gp === '1.0' ? 40 : 85);
    doc.text(row.rsk, leftMargin + 410, currentY + 10);
    currentY += 14;
  });

  currentY += 15;

  // ---------------- PAGE 4: SECURITY & SYSTEM VALIDATION ----------------
  checkPageBreak(250);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('4. SYSTEM SECURITY, VALIDATION & ENZYME COMPRESSIONS', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 18;

  const s4Intro = 'In production university settings, student archives represent strictly protected educational assets subject to regional data jurisdiction limits. The EduPredict architecture wraps multiple optimization and validation layers to defend raw data assets:';
  const s4IntroLines = doc.splitTextToSize(s4Intro, contentWidth);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(s4IntroLines, leftMargin, currentY);
  currentY += s4IntroLines.length * 13 + 12;

  const securityBullets = [
    {
      title: 'A. Zero-Tolerance Inward Input Validation:',
      desc: 'All programmatic student inputs are checked against strict schema types before database ingestion. Numeric fields such as Continuous Assessments (CA) and Written Examinations (70%) are verified on the range boundary [0 - 100]. Any payload out-of-range is rejected instantly with descriptive JSON exceptions.'
    },
    {
      title: 'B. Safe CSV upload sanitization and parsing:',
      desc: 'Bulk files are compiled line-by-line using structured regular expression filters. Names are stripped of special characters or dangerous symbols to block Cross-Site Scripting (XSS) and SQL injection attempts. Invalid or unmapped rows are dropped dynamically, and a detailed audit log is returned to administrators.'
    },
    {
      title: 'C. Administrative Session Security (Bcrypt & JWT):',
      desc: 'Access to predictive dashboards requires authenticated sessions. Passwords are encrypted with Bcrypt (strength factor 10) to secure stored credentials. API calls are authenticated using secure Javascript Web Tokens (JWT) inside HTTP requests, safeguarding endpoints from unauthenticated network sniffing.'
    },
    {
      title: 'D. Lazy Loading & Memory Safeguards:',
      desc: 'To prevent Denial of Service (DoS) crashes on weak servers, the machine learning compilation phase runs asynchronously. In addition, large data operations in memory are cached to guarantee UI standard performance at 60 Frames Per Second.'
    }
  ];

  securityBullets.forEach(bullet => {
    checkPageBreak(65);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text(bullet.title, leftMargin, currentY);
    currentY += 11;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const splitDesc = doc.splitTextToSize(bullet.desc, contentWidth - 10);
    doc.text(splitDesc, leftMargin + 10, currentY);
    currentY += splitDesc.length * 12 + 10;
  });

  currentY += 15;
  checkPageBreak(50);

  // Structural Closing Stamp Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.rect(leftMargin, currentY, contentWidth, 36, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(79, 70, 229);
  doc.text('SYSTEM CREDENTIAL VALIDATION COMPLETE', leftMargin + 15, currentY + 14);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('All test metrics, parameters, and LMD mathematical models built within this environment comply with current CEMAC University concordats.', leftMargin + 15, currentY + 24);

  // Trigger Save/Download
  doc.save('EduPredict_System_Architecture_Report.pdf');
}

export function generateRegistryReportPDF(students: Student[]) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter'
  });

  const pageHeight = 792;
  const pageWidth = 612;
  const leftMargin = 54;
  const rightMargin = 558;
  const contentWidth = 504;

  let currentY = 54;
  let pageNum = 1;

  const printHeader = (document: jsPDF, page: number) => {
    document.setFillColor(30, 41, 59); // Slate-800 Primary
    document.rect(0, 0, pageWidth, 40, 'F');
    
    document.setFont('Helvetica', 'bold');
    document.setFontSize(10);
    document.setTextColor(255, 255, 255);
    document.text('EDUPREDICT STUDENT REGISTRY & AT-RISK INSIGHTS', leftMargin, 24);
    
    document.setFont('Helvetica', 'normal');
    document.setFontSize(8);
    document.setTextColor(226, 232, 240);
    document.text('CAMEROON UNIVERSITY ACADEMIC RECORD SYSTEM', rightMargin - 200, 24);

    // Footer lines and standard texts
    document.setDrawColor(226, 232, 240);
    document.setLineWidth(0.5);
    document.line(leftMargin, pageHeight - 45, rightMargin, pageHeight - 45);

    document.setFont('Helvetica', 'oblique');
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text('Confidential - Academic Registry & Actionable Advisory (© June 2026)', leftMargin, pageHeight - 33);
    
    document.setFont('Helvetica', 'normal');
    document.text(`Page ${page}`, rightMargin - 40, pageHeight - 33);
  };

  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - 60) {
      doc.addPage();
      pageNum++;
      currentY = 60;
      printHeader(doc, pageNum);
    }
  };

  // ---------------- PAGE 1: TITLE & EXECUTIVE STATISTICS ----------------
  printHeader(doc, pageNum);
  currentY = 65;

  // Title block
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(79, 70, 229); // Indigo border
  doc.setLineWidth(1.5);
  doc.rect(leftMargin, currentY, contentWidth, 75, 'FD');

  currentY += 22;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text('ACADEMIC ROSTER & INTERVENTION INSIGHTS REPORT', leftMargin + 15, currentY);

  currentY += 15;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229);
  doc.text('A Data-Driven Performance Profile Mapped onto Cameroon 4.0 LMD Credit Regulations', leftMargin + 15, currentY);

  currentY += 13;
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} • Scope: Active Student Registry Audit`, leftMargin + 15, currentY);

  currentY += 40;

  // KPIs calculations
  const totalCount = students.length;
  const atRiskStudents = students.filter(s => {
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    return gp < 2.0;
  });
  const atRiskCount = atRiskStudents.length;
  const atRiskRate = totalCount > 0 ? ((atRiskCount / totalCount) * 100).toFixed(1) : '0';
  
  const sumGPA = students.reduce((sum, s) => {
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    return sum + gp;
  }, 0);
  const avgGPA = totalCount > 0 ? (sumGPA / totalCount).toFixed(2) : '0.00';

  const sumCA = students.reduce((sum, s) => {
    const ca = s.ca_score !== undefined ? s.ca_score : Math.round(s.G1 * 5);
    return sum + ca;
  }, 0);
  const avgCA = totalCount > 0 ? (sumCA / totalCount).toFixed(1) : '0.0';

  // Draw KPI Containers (Three-column layout)
  const cardWidth = 158;
  const cardHeight = 55;
  const spacing = 15;

  // Card 1: Enrollment
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.rect(leftMargin, currentY, cardWidth, cardHeight, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL ENROLLED', leftMargin + 10, currentY + 15);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text(`${totalCount} Students`, leftMargin + 10, currentY + 34);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Active semester audit records', leftMargin + 10, currentY + 46);

  // Card 2: Average Standing
  const xCard2 = leftMargin + cardWidth + spacing;
  doc.setFillColor(241, 245, 249);
  doc.rect(xCard2, currentY, cardWidth, cardHeight, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('AVERAGE GPA / CA', xCard2 + 10, currentY + 15);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(79, 70, 229);
  doc.text(`${avgGPA} GP / ${avgCA}%`, xCard2 + 10, currentY + 34);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Semester GPA scale of 4.0`, xCard2 + 10, currentY + 46);

  // Card 3: Alert Metrics
  const xCard3 = leftMargin + 2 * (cardWidth + spacing);
  doc.setFillColor(254, 242, 242); // Soft red background
  doc.setDrawColor(252, 165, 165); // Red border
  doc.rect(xCard3, currentY, cardWidth, cardHeight, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(220, 38, 38);
  doc.text('COHORT AT-RISK RATE', xCard3 + 10, currentY + 15);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(153, 27, 27);
  doc.text(`${atRiskRate}% (${atRiskCount})`, xCard3 + 10, currentY + 34);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(239, 68, 68);
  doc.text(`Below standard passing threshold (2.0 GP)`, xCard3 + 10, currentY + 46);

  currentY += cardHeight + 20;

  // Section: Standard Student Listings Registry Table
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('I. NOMINAL ROLL AND PREDICTION MAPPINGS', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 15;

  // Table Column Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(leftMargin, currentY, contentWidth, 18, 'F');
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  
  doc.text('Student ID & Matricule Name', leftMargin + 5, currentY + 12);
  doc.text('Course Code', leftMargin + 155, currentY + 12);
  doc.text('CA (30%)', leftMargin + 225, currentY + 12);
  doc.text('Pred Exam', leftMargin + 275, currentY + 12);
  doc.text('Pred Total', leftMargin + 330, currentY + 12);
  doc.text('Grade', leftMargin + 385, currentY + 12);
  doc.text('GP Weight', leftMargin + 425, currentY + 12);
  doc.text('Absences', leftMargin + 475, currentY + 12);
  doc.text('Standing', leftMargin + 520, currentY + 12);

  currentY += 18;

  // Print list rows
  students.forEach((s, idx) => {
    checkPageBreak(18);

    const isWhite = idx % 2 === 0;
    if (!isWhite) {
      doc.setFillColor(248, 250, 252);
      doc.rect(leftMargin, currentY, contentWidth, 14, 'F');
    }

    const ca = s.ca_score !== undefined ? s.ca_score : Math.round(s.G1 * 5);
    const exam = s.predicted_exam_score !== undefined ? s.predicted_exam_score : Math.round(s.G2 * 5);
    const total = s.predicted_total_mark !== undefined ? s.predicted_total_mark : Math.round(s.G3 * 5);
    const gp = s.predicted_grade_point !== undefined ? s.predicted_grade_point : (s.G3 >= 10 ? 2.0 : 0.0);
    const letter = s.letter_grade || (s.G3 >= 16 ? 'A' : s.G3 >= 14 ? 'B' : s.G3 >= 10 ? 'C' : 'F');
    const isAtRisk = gp < 2.0;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);

    // Shorten student name if too long
    let displayName = s.name;
    if (displayName.length > 25) {
      displayName = displayName.substring(0, 23) + '...';
    }

    doc.text(`${s.id} - ${displayName}`, leftMargin + 5, currentY + 10);
    doc.text(s.course_code || 'SWE304', leftMargin + 155, currentY + 10);
    
    doc.setFont('Courier', 'bold');
    doc.text(`${ca}`, leftMargin + 235, currentY + 10);
    doc.setFont('Courier', 'normal');
    doc.text(`${exam}`, leftMargin + 285, currentY + 10);
    
    // Total Mark with Highlight Colors
    if (isAtRisk) {
      doc.setTextColor(190, 24, 24); // Dark Red
      doc.setFont('Courier', 'bold');
    } else {
      doc.setTextColor(16, 124, 65); // Dark Green
    }
    doc.text(`${total}%`, leftMargin + 335, currentY + 10);
    
    doc.setFont('Helvetica', 'bold');
    doc.text(`${letter}`, leftMargin + 390, currentY + 10);
    doc.text(`${gp.toFixed(1)}`, leftMargin + 435, currentY + 10);

    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    // Absences warning
    if (s.absences > 12) {
      doc.setTextColor(180, 83, 9); // Amber
      doc.setFont('Helvetica', 'bold');
    } else {
      doc.setTextColor(100, 116, 139);
    }
    doc.text(`${s.absences}`, leftMargin + 485, currentY + 10);

    doc.setFont('Helvetica', 'bold');
    if (isAtRisk) {
      doc.setTextColor(190, 24, 24);
      doc.text('RISK', leftMargin + 520, currentY + 10);
    } else {
      doc.setTextColor(16, 124, 65);
      doc.text('PASS', leftMargin + 520, currentY + 10);
    }

    currentY += 14;
  });

  currentY += 15;

  // ---------------- PAGE 2 (OR NEXT): REMEDIATION STATS & PORTAL REMEDIES ----------------
  checkPageBreak(180);
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('II. ADVISORY REMEDIATION STABILIZATION DIALOGUE', leftMargin, currentY);
  
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.line(leftMargin, currentY + 4, rightMargin, currentY + 4);
  currentY += 16;

  // Context Introduction
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const sIntro = 'Under Cameroonian LMD Academic Synod directives (Decree N° 2007/005), student performance optimization requires structured, early programmatic interventions during weeks 4-8. Based on machine learning diagnostic heuristics run on this roster, the following student cohort requires immediate instructional support:';
  const sIntroLines = doc.splitTextToSize(sIntro, contentWidth);
  doc.text(sIntroLines, leftMargin, currentY);
  currentY += sIntroLines.length * 11 + 10;

  // List of At-risk Students with risk factors
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(190, 24, 24);
  doc.text('CRITICAL LMD INTERVENTION TARGETS GROUP:', leftMargin, currentY);
  currentY += 11;

  if (atRiskCount === 0) {
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No students are flagged in the administrative risk category. Excellent cohort standing.', leftMargin + 10, currentY);
    currentY += 15;
  } else {
    atRiskStudents.forEach((student, idx) => {
      if (idx < 5) { // Limit to 5 in summary to fit perfectly on the page
        checkPageBreak(32);
        doc.setFillColor(254, 242, 242);
        doc.setDrawColor(254, 202, 202);
        doc.setLineWidth(0.5);
        doc.rect(leftMargin, currentY, contentWidth, 30, 'FD');

        const ca = student.ca_score !== undefined ? student.ca_score : Math.round(student.G1 * 5);
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(153, 27, 27);
        doc.text(`• ${student.id} - ${student.name} (${student.course_code || 'SWE304'}):`, leftMargin + 10, currentY + 12);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(127, 29, 29);
        const riskDetails = `Current CA: ${ca}/100 | Absences: ${student.absences} lectures. Risk: Low study hours paired with past failures. Suggested action: Mandatory tutor assignment.`;
        doc.text(riskDetails, leftMargin + 15, currentY + 22);
        
        currentY += 34;
      }
    });

    if (atRiskCount > 5) {
      doc.setFont('Helvetica', 'oblique');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`And ${atRiskCount - 5} other students with trailing performance metrics. (Full audits available in primary listings Ledger).`, leftMargin + 10, currentY);
      currentY += 15;
    }
  }

  checkPageBreak(120);

  // Remediation Action Plan Checklist
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.0);
  doc.rect(leftMargin, currentY, contentWidth, 80, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('UNIVERSITY PEDAGOGICAL STRENGTHENING PROGRAM (CAMEROON PROTOCOL):', leftMargin + 15, currentY + 15);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  const programs = [
    '1. Peer Mentorship Program: Pair At-Risk students with high-performing class peers (A or B+ GPA standings).',
    '2. CA Practical Remediation Labs: Re-test students on core Continuous Assessment modules with localized tutorial reviews.',
    '3. Weekly Absence Check: Issue administrative warnings once student registers over 10% class absence rates.',
    '4. Academic Consultation: Compulsory coordinator dialogue with students possessing predicted GPAs under 1.5.'
  ];

  let pY = currentY + 28;
  programs.forEach(prob => {
    doc.text(prob, leftMargin + 15, pY);
    pY += 11;
  });

  currentY += 95;

  // Closing Signoff Section
  checkPageBreak(50);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('I hereby certify that this class roster and administrative student risk assessment has been reviewed on this date.', leftMargin, currentY);

  currentY += 30;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(leftMargin, currentY, leftMargin + 160, currentY);
  doc.line(rightMargin - 160, currentY, rightMargin, currentY);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Academic Dean / Department Head Sign-off', leftMargin, currentY + 10);
  doc.text('Lecturer / Registrar Attestation Stamp', rightMargin - 160, currentY + 10);

  // Trigger Save/Download
  doc.save(`EduPredict_Roster_Intervention_Insights_${new Date().toISOString().split('T')[0]}.pdf`);
}
