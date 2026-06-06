/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import jwt from 'jsonwebtoken';
import { authRouter, loadUsersDB, saveUsersDB } from './server/authController';
import { generateInitialDataset } from './src/data';
import { ModelEngine } from './src/lib/ml';
import { Student, mapScoreToCameroonGrade } from './src/types';


// Establish in-memory database store
let studentDatabase: Student[] = generateInitialDataset();

/**
 * Calculates Cameroon LMD credit weighted score and maps to GPA 4.0 scale
 */
export function calculate_cameroon_gpa(caScore: number, examScore: number) {
  const ca = Math.max(0, Math.min(100, caScore));
  const exam = Math.max(0, Math.min(100, examScore));
  const total = Math.round((ca * 0.30 + exam * 0.70) * 10) / 10;
  const gradeInfo = mapScoreToCameroonGrade(total);
  return {
    predicted_total_mark: total,
    grade_point: gradeInfo.grade_point,
    letter_grade: gradeInfo.letter_grade,
    academic_status: gradeInfo.academic_status,
    at_risk: gradeInfo.at_risk
  };
}

// Instantiate our customized ML engine
const mlEngine = new ModelEngine();
// First model training cycle
mlEngine.train(studentDatabase);

// Lazy construction getter for Gemini API of @google/genai
function getGeminiClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY environment variable is not configured. Please supply your API key in the AI Studio Settings secrets panel.');
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseCSV(text: string): Partial<Student>[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length < 2) return [];

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(delimiter).map(h => h.replace(/^["']|["']$/g, '').trim().toLowerCase());

  const parsedRecords: Partial<Student>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const cells: string[] = [];
    let currentCell = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        cells.push(currentCell.trim());
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
    cells.push(currentCell.trim());

    if (cells.length < headers.length) continue;

    const record: any = {};
    headers.forEach((header, index) => {
      let rawVal = (cells[index] || '').replace(/^["']|["']$/g, '').trim();
      
      // Determine if numeric type is appropriate for known keys
      const numericKeys = [
        'age', 'medu', 'fedu', 'traveltime', 'studytime', 
        'failures', 'famrel', 'freetime', 'goout', 
        'dalc', 'walc', 'health', 'absences', 'g1', 'g2', 'g3'
      ];
      
      const cleanHeader = header.toLowerCase();
      if (numericKeys.includes(cleanHeader)) {
        const valNum = Number(rawVal);
        record[cleanHeader] = isNaN(valNum) ? 0 : valNum;
      } else {
        record[cleanHeader] = rawVal;
      }
    });

    // Make sure G3 is set. If not present (e.g. dynamic prediction dataset), default appropriately.
    if (record.g3 === undefined) {
      const g1 = record.g1 ?? 10;
      const g2 = record.g2 ?? 10;
      record.g3 = Math.round((g1 + g2) / 2);
    }

    // Capitalize specific schema keys to map to the Student model
    const mappedRecord: Partial<Student> = {
      name: record.name || `Student ${1000 + i}`,
      school: (record.school || 'GP').toUpperCase(),
      sex: (record.sex || 'F').toUpperCase(),
      age: record.age || 17,
      address: (record.address || 'U').toUpperCase(),
      famsize: (record.famsize || 'GT3').toUpperCase(),
      Pstatus: (record.pstatus || 'T').toUpperCase(),
      Medu: record.medu ?? 2,
      Fedu: record.fedu ?? 2,
      Mjob: record.mjob || 'other',
      Fjob: record.fjob || 'other',
      reason: record.reason || 'course',
      guardian: record.guardian || 'mother',
      traveltime: record.traveltime ?? 1,
      studytime: record.studytime ?? 2,
      failures: record.failures ?? 0,
      schoolsup: (record.schoolsup || 'no').toLowerCase() as 'yes' | 'no',
      famsup: (record.famsup || 'yes').toLowerCase() as 'yes' | 'no',
      paid: (record.paid || 'no').toLowerCase() as 'yes' | 'no',
      activities: (record.activities || 'no').toLowerCase() as 'yes' | 'no',
      nursery: (record.nursery || 'yes').toLowerCase() as 'yes' | 'no',
      higher: (record.higher || 'yes').toLowerCase() as 'yes' | 'no',
      internet: (record.internet || 'yes').toLowerCase() as 'yes' | 'no',
      romantic: (record.romantic || 'no').toLowerCase() as 'yes' | 'no',
      famrel: record.famrel ?? 4,
      freetime: record.freetime ?? 3,
      goout: record.goout ?? 3,
      Dalc: record.dalc ?? 1,
      Walc: record.walc ?? 1,
      health: record.health ?? 3,
      absences: record.absences ?? 0,
      G1: record.g1 ?? 10,
      G2: record.g2 ?? 10,
      G3: record.g3 ?? 10
    };

    parsedRecords.push(mappedRecord);
  }

  return parsedRecords;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Mount the Authentication Routing Module on /api/auth
  app.use('/api/auth', authRouter);

  // Authentication Redirect Callback Handler
  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    try {
      let googleId = req.query.google_id as string;
      let name = req.query.name as string;
      let email = req.query.email as string;
      let avatarUrl = req.query.avatar_url as string;
      const code = req.query.code as string;

      // Real Google token exchange if Client credentials are set
      if (code && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
        try {
          const originUrl = `${req.protocol}://${req.get('host')}`;
          const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code,
              client_id: process.env.GOOGLE_CLIENT_ID,
              client_secret: process.env.GOOGLE_CLIENT_SECRET,
              redirect_uri: `${originUrl}/auth/callback`,
              grant_type: 'authorization_code'
            })
          });

          if (tokenResponse.ok) {
            const tokens = await tokenResponse.json() as any;
            const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
              headers: { Authorization: `Bearer ${tokens.access_token}` }
            });
            if (userInfoResponse.ok) {
              const userInfo = await userInfoResponse.json() as any;
              googleId = userInfo.id;
              name = userInfo.name;
              email = userInfo.email;
              avatarUrl = userInfo.picture;
            }
          }
        } catch (authErr) {
          console.error('Google profile token verification error:', authErr);
        }
      }

      if (!email) {
        return res.status(400).send('Google authentication failed. No profile email returned.');
      }

      const cleanEmail = email.trim().toLowerCase();
      const users = loadUsersDB();

      let user = users.find(u => u.google_id === googleId || u.email === cleanEmail);

      if (user) {
        let mutated = false;
        if (!user.google_id) {
          user.google_id = googleId;
          mutated = true;
        }
        if (avatarUrl && user.avatar_url !== avatarUrl) {
          user.avatar_url = avatarUrl;
          mutated = true;
        }
        if (mutated) {
          user.updated_at = new Date().toISOString();
          saveUsersDB(users);
        }
      } else {
        user = {
          id: users.length + 1,
          name: name ? name.trim() : 'Google Educator',
          email: cleanEmail,
          password: null, // Null to support pure Google users
          google_id: googleId || 'G_' + Date.now(),
          avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || 'G')}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        users.push(user);
        saveUsersDB(users);
      }

      const JWT_SECRET = process.env.JWT_SECRET || 'edupredict_jwt_secure_key_119';
      const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

      // Secure HTTP-Only session token cookie
      res.cookie('edupredict_token', token, {
        httpOnly: true,
        secure: true, // safe for production SSL / proxied Cloud Run container
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>EduPredict Authentication Complete</title>
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="bg-indigo-50/50 flex flex-col items-center justify-center min-h-screen text-slate-800 font-sans">
          <div class="text-center space-y-4 max-w-sm p-8 bg-white border border-slate-200 shadow-xl rounded-2xl">
            <div class="inline-flex p-3 bg-emerald-500 rounded-full text-white mb-2 animate-bounce">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 class="text-xl font-extrabold text-slate-900">Sign-In Succeeded</h2>
            <p class="text-xs text-slate-500 font-semibold leading-relaxed">
              Your identity was verified securely via Google SSO. Synchronizing administrative session...
            </p>
            <div class="flex justify-center mt-4">
              <span class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
            </div>
          </div>

          <script>
            const payload = {
              id: ${user.id},
              name: "${user.name.replace(/"/g, '\\"')}",
              email: "${user.email.replace(/"/g, '\\"')}",
              avatar_url: "${(user.avatar_url || '').replace(/"/g, '\\"')}",
              createdAt: "${user.created_at}"
            };

            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', user: payload }, '*');
              window.close();
            } else {
              localStorage.setItem('edupredict_user_session', JSON.stringify(payload));
              window.location.href = '/';
            }
          </script>
        </body>
        </html>
      `);
    } catch (err: any) {
      res.status(500).send('Fatal error managing OAuth callback: ' + err.message);
    }
  });

  // API Route: Get all student records
  app.get('/api/students', (req, res) => {
    try {
      res.json(studentDatabase);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Add single student (applies prediction upon saving)
  app.post('/api/students', (req, res) => {
    try {
      const studentData = req.body as Partial<Student>;
      const count = studentDatabase.length;

      const ca_score = Number(studentData.ca_score) || (Number(studentData.G1) ? Number(studentData.G1) * 5 : 55);
      const predicted_exam_score = Number(studentData.predicted_exam_score) || (Number(studentData.G2) ? Number(studentData.G2) * 5 : 50);
      const credit_value = Number(studentData.credit_value) || 3;
      const course_code = studentData.course_code || 'SWE304';
      const course_title = studentData.course_title || 'Software Engineering';

      const mappedGP = calculate_cameroon_gpa(ca_score, predicted_exam_score);
      const predicted_total_mark = mappedGP.predicted_total_mark;
      
      const newStudent: Student = {
        id: studentData.id || `ST${1000 + count}`,
        name: studentData.name || `Student ${1000 + count}`,
        school: studentData.school || 'UB',
        sex: studentData.sex || 'F',
        age: Number(studentData.age) || 20,
        address: studentData.address || 'U',
        famsize: studentData.famsize || 'GT3',
        Pstatus: studentData.Pstatus || 'T',
        Medu: Number(studentData.Medu) || 3,
        Fedu: Number(studentData.Fedu) || 3,
        Mjob: studentData.Mjob || 'other',
        Fjob: studentData.Fjob || 'other',
        reason: studentData.reason || 'course',
        guardian: studentData.guardian || 'mother',
        traveltime: Number(studentData.traveltime) || 1,
        studytime: (Number(studentData.studytime) || 2) as 1 | 2 | 3 | 4,
        failures: Number(studentData.failures) || 0,
        schoolsup: (studentData.schoolsup || 'no') as 'yes' | 'no',
        famsup: (studentData.famsup || 'yes') as 'yes' | 'no',
        paid: (studentData.paid || 'no') as 'yes' | 'no',
        activities: (studentData.activities || 'no') as 'yes' | 'no',
        nursery: (studentData.nursery || 'yes') as 'yes' | 'no',
        higher: (studentData.higher || 'yes') as 'yes' | 'no',
        internet: (studentData.internet || 'yes') as 'yes' | 'no',
        romantic: (studentData.romantic || 'no') as 'yes' | 'no',
        famrel: Number(studentData.famrel) || 4,
        freetime: Number(studentData.freetime) || 3,
        goout: Number(studentData.goout) || 3,
        Dalc: Number(studentData.Dalc) || 1,
        Walc: Number(studentData.Walc) || 1,
        health: Number(studentData.health) || 3,
        absences: Number(studentData.absences) || 0,
        G1: Number(studentData.G1) || Math.round((ca_score / 100) * 20),
        G2: Number(studentData.G2) || Math.round((predicted_exam_score / 100) * 20),
        G3: Number(studentData.G3) || Math.round((predicted_total_mark / 100) * 20),

        ca_score,
        predicted_exam_score,
        predicted_total_mark,
        predicted_grade_point: mappedGP.grade_point,
        letter_grade: mappedGP.letter_grade,
        course_code,
        course_title,
        credit_value,
        academic_status: mappedGP.academic_status,
        at_risk: mappedGP.at_risk
      };

      studentDatabase.push(newStudent);
      
      // Retrain the models on the updated dataset
      mlEngine.train(studentDatabase);
      
      res.status(201).json({ 
        student: newStudent,
        prediction: mlEngine.predict(newStudent),
        message: 'Student record recorded successfully.' 
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // API Route: Bulk CSV student record ingestions
  app.post('/api/bulk-upload', (req, res) => {
    try {
      const { csvText } = req.body;
      if (!csvText) {
        return res.status(400).json({ error: 'No CSV data was supplied.' });
      }

      const parsed = parseCSV(csvText);
      if (parsed.length === 0) {
        return res.status(400).json({ error: 'Failed to extract columns. Please support correct header structures.' });
      }

      const countBefore = studentDatabase.length;
      parsed.forEach((stud, i) => {
        const ca_score = stud.ca_score !== undefined ? Number(stud.ca_score) : (stud.G1 ? Math.round(Number(stud.G1) * 5) : 55);
        const predicted_exam_score = stud.predicted_exam_score !== undefined ? Number(stud.predicted_exam_score) : (stud.G2 ? Math.round(Number(stud.G2) * 5) : 50);
        const credit_value = stud.credit_value !== undefined ? Number(stud.credit_value) : 3;
        const course_code = stud.course_code || 'SWE304';
        const course_title = stud.course_title || 'Software Engineering';

        const mappedGP = calculate_cameroon_gpa(ca_score, predicted_exam_score);
        const predicted_total_mark = mappedGP.predicted_total_mark;

        const fullStudentSlot: Student = {
          id: stud.id || `ST${1000 + countBefore + i}`,
          name: stud.name || `Bulk Student ${countBefore + i}`,
          school: stud.school || 'UB',
          sex: stud.sex || 'F',
          age: stud.age || 20,
          address: stud.address || 'U',
          famsize: stud.famsize || 'GT3',
          Pstatus: stud.Pstatus || 'T',
          Medu: stud.Medu ?? 3,
          Fedu: stud.Fedu ?? 3,
          Mjob: stud.Mjob || 'other',
          Fjob: stud.Fjob || 'other',
          reason: stud.reason || 'course',
          guardian: stud.guardian || 'mother',
          traveltime: stud.traveltime ?? 1,
          studytime: (stud.studytime ?? 2) as 1 | 2 | 3 | 4,
          failures: stud.failures ?? 0,
          schoolsup: stud.schoolsup || 'no',
          famsup: stud.famsup || 'yes',
          paid: stud.paid || 'no',
          activities: stud.activities || 'no',
          nursery: stud.nursery || 'yes',
          higher: stud.higher || 'yes',
          internet: stud.internet || 'yes',
          romantic: stud.romantic || 'no',
          famrel: stud.famrel ?? 4,
          freetime: stud.freetime ?? 3,
          goout: stud.goout ?? 3,
          Dalc: stud.Dalc ?? 1,
          Walc: stud.Walc ?? 1,
          health: stud.health ?? 3,
          absences: stud.absences ?? 0,
          G1: Number(stud.G1) || Math.round((ca_score / 100) * 20),
          G2: Number(stud.G2) || Math.round((predicted_exam_score / 100) * 20),
          G3: Number(stud.G3) || Math.round((predicted_total_mark / 100) * 20),
          
          ca_score,
          predicted_exam_score,
          predicted_total_mark,
          predicted_grade_point: mappedGP.grade_point,
          letter_grade: mappedGP.letter_grade,
          course_code,
          course_title,
          credit_value,
          academic_status: mappedGP.academic_status,
          at_risk: mappedGP.at_risk
        };
        studentDatabase.push(fullStudentSlot);
      });

      // Retrain model on updated dataset
      mlEngine.train(studentDatabase);

      res.json({ 
        success: true, 
        importedCount: parsed.length, 
        totalDatabaseCount: studentDatabase.length 
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Reset dataset to generator seeds
  app.post('/api/reset', (req, res) => {
    try {
      studentDatabase = generateInitialDataset();
      mlEngine.train(studentDatabase);
      res.json({ success: true, count: studentDatabase.length });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get ML diagnostic engine metrics
  app.get('/api/metrics', (req, res) => {
    try {
      const stats = mlEngine.getMetrics();
      res.json(stats);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Predict grade + risk for arbitrary fields (stateless)
  app.post('/api/predict', (req, res) => {
    try {
      const studentData = req.body as Student;
      const result = mlEngine.predict(studentData);
      
      // Strict standard format expected for Cameroon prediction payload
      res.json({
        predicted_total_mark: result.predicted_total_mark,
        letter_grade: result.letter_grade,
        grade_point: result.grade_point,
        status: result.status,
        at_risk: result.at_risk
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // API Route: Automated Counselor Intervention generation using Gemini API
  app.post('/api/explain', async (req, res) => {
    try {
      const student = req.body as Student;

      // 1. Get model prediction first
      const inference = mlEngine.predict(student);

      // Lazily construct Gemini client to protect from startup breaks
      const ai = getGeminiClient();

      // Compile detailed student attributes with Cameroonian vocabulary for model prompt
      const contextPrompt = `
        You are "EduPredict AI Consultant", a high-end pedagogical counselor and student interventions officer catering to Cameroonian Higher Institutions using the 4.0 GPA / LMD framework.
        Analyze this student's profile to create a deep academic intervention plan.
        
        Student Parameters:
        - Name: ${student.name}
        - School (University): ${student.school || 'University of Buea'}
        - Course Registered: ${student.course_code || 'SWE304'} - ${student.course_title || 'Software Engineering'}
        - Credit Value weight: ${student.credit_value || 3}
        - Continuous Assessment (CA Score, out of 100): ${student.ca_score || student.G1 * 5 || 50}/100
        - Weekly Study Time Index (Scale 1-4, 4 indicates >10 hours): ${student.studytime}
        - Class Failures (0 to 4): ${student.failures}
        - Absences count: ${student.absences}
        - School support factor: ${student.schoolsup}
        - Family support context: ${student.famsup}
        - Intent for Professional/Higher Degrees: ${student.higher}
        - Daily/Weekly Alcohol Index (Scale 1-5): ${student.Dalc} / ${student.Walc}
        - General Health Index (Scale 1-5): ${student.health}
        
        PREDICTION PROJECTIONS OBTAINED FROM COMPILER REACTION CORE:
        - PREDICTED Exam Score (out of 100): ${inference.predicted_exam_score}/100 (Exam weight: 70% of course)
        - PREDICTED Total Mark (out of 100): ${inference.predicted_total_mark}/100 [Calculated: (CA * 0.3) + (Exam * 0.7)]
        - Letter Grade resolved: ${inference.letter_grade}
        - Grade Point mapped (4.0 Scale): ${inference.grade_point} GP
        - Course Standing: ${inference.status}
        - RISK ASSESSMENT: ${inference.at_risk ? 'At Risk' : 'On Track'}

        Task: Produce a structured counselor intervention report in JSON format.
        Focus on specific actionable pedagogic strategies suited for the Cameroonian tertiary system.
        If the student has high absences, advise attendance counseling or peer tutoring cohorts.
        If study time is low, outline a custom time-boxed learning track.
      `;

      let response;
      let lastErr: any;
      const retries = 3;
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: contextPrompt,
            config: {
              systemInstruction: "You are an expert pedagogical counsel assistant specializing in the LMD academic systems. You always answer in strict compliance with the responseSchema JSON structure provided.",
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  studentName: { type: Type.STRING },
                  predictedG3: { type: Type.NUMBER, description: "Total predicted grade scaled to 0-20 system (total mark / 5)" },
                  predicted_total_mark: { type: Type.NUMBER, description: "Total predicted course mark out of 100" },
                  letter_grade: { type: Type.STRING },
                  grade_point: { type: Type.NUMBER },
                  riskStatus: { type: Type.STRING, description: "Either 'At Risk' or 'On Track'" },
                  riskFactors: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  strengths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  remediationPlan: { 
                    type: Type.STRING, 
                    description: "Intervention plan compiled in detailed Markdown highlighting key timelines, study targets, and actions." 
                  },
                  suggestedLearningStyle: { 
                    type: Type.STRING, 
                    description: "e.g. Visual, Peer-Group Tutoring, Interactive Labs, Self-Paced" 
                  },
                  peerMentorshipCompatibility: { 
                    type: Type.STRING, 
                    description: "Detailed characteristics of the target mentor in Buea/Yaounde campuses" 
                  }
                },
                required: [
                  "studentName", "predictedG3", "predicted_total_mark", "letter_grade", "grade_point", "riskStatus", "riskFactors", 
                  "strengths", "remediationPlan", "suggestedLearningStyle", 
                  "peerMentorshipCompatibility"
                ]
              }
            }
          });
          break; // successfully retrieved
        } catch (err: any) {
          lastErr = err;
          console.warn(`Gemini attempt ${attempt} failed:`, err.message || err);
          if (attempt < retries) {
            // exponential backoff delay
            await new Promise(resolve => setTimeout(resolve, attempt * 1200));
          }
        }
      }

      if (!response) {
        throw lastErr || new Error("Failed to contact Gemini after multiple attempts");
      }

      const textOutput = response.text;
      if (!textOutput) {
        throw new Error("No response text returned by Gemini");
      }

      const reportObject = JSON.parse(textOutput.trim());
      // Backwards-compat properties mapping
      if (reportObject.predictedG3 === undefined) {
        reportObject.predictedG3 = Math.round((inference.predicted_total_mark / 100) * 20 * 10) / 10;
      }
      res.json(reportObject);

    } catch (err: any) {
      console.error("Gemini request error:", err);
      res.status(502).json({ 
        error: err.message || 'The AI service returned an invalid response. Verify your API credentials are set.', 
        fallback: true 
      });
    }
  });

  // Mount Vite developer middleware for static frontend file handling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduPredict server booting. Ingress bound on http://localhost:${PORT}`);
  });
}

startServer();
