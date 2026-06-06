import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request, Response, Router } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'edupredict_jwt_secure_key_119';
const USERS_DB_PATH = path.join(process.cwd(), 'users-db.json');

// Interface mapping standard User DB registry structure matching MySQL layout
interface UserRecord {
  id: number;
  name: string;
  email: string;
  password?: string | null; // Nullable if pure Google Account
  google_id?: string | null; // Nullable if traditional email account
  avatar_url?: string | null; // For Google profile picture
  created_at: string;
  updated_at: string;
}

// Ensure the local database file exists
function loadUsersDB(): UserRecord[] {
  try {
    if (!fs.existsSync(USERS_DB_PATH)) {
      fs.writeFileSync(USERS_DB_PATH, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(USERS_DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed reading users-db.json, falling back.', err);
    return [];
  }
}

function saveUsersDB(users: UserRecord[]) {
  try {
    fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2));
  } catch (err) {
    console.error('Failed to commit user record changes to users-db.', err);
  }
}

// Setup Express Router for Authentication APIs
const authRouter = Router();

/**
 * 0. GET Active session user endpoint:
 * Decrypts HTTP-Only secure cookie to fetch logged-in user profile.
 */
authRouter.get('/me', (req: Request, res: Response) => {
  try {
    const token = req.cookies?.edupredict_token;
    if (!token) {
      return res.status(401).json({ error: 'No active session token' });
    }

    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; email: string };
    const users = loadUsersDB();
    const user = users.find(u => u.id === payload.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not registered with this session' });
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar_url: user.avatar_url,
        createdAt: user.created_at
      }
    });
  } catch (err) {
    res.status(401).json({ error: 'Session has expired or token is invalid' });
  }
});

/**
 * 0b. Explicit LOGOUT controller endpoint:
 * Destroys HTTP-Only cookie, invalidates session, redirecting client.
 */
authRouter.all('/logout', (req: Request, res: Response) => {
  res.clearCookie('edupredict_token');
  
  if (req.xhr || req.headers.accept?.indexOf('json') !== -1) {
    return res.json({ success: true, message: 'Sessions successfully destroyed.' });
  }
  
  res.redirect('/');
});

// Validate if email belongs to an institutional academic structure
function isInstitutionalEmail(email: string): boolean {
  const cleanEmail = email.trim().toLowerCase();
  const institutionalSuffixes = ['.edu', '.ac', '.univ', '.org', '.school', '.gov'];
  return institutionalSuffixes.some(suffix => cleanEmail.endsWith(suffix) || cleanEmail.includes(suffix + '.'));
}

/**
 * 1. Traditional REGISTRATION controller:
 * Checks email uniqueness, institutional domain conformity, 
 * hashes password with Bcrypt, and saves to persistent storage.
 */
authRouter.post('/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please submit complete registration parameters.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Enforce school domain structure
    if (!isInstitutionalEmail(cleanEmail)) {
      return res.status(400).json({ 
        error: 'Registration requires an Institutional or academic email domain (e.g. containing .edu, .ac, .org, or school subdomains).' 
      });
    }

    const users = loadUsersDB();

    // Enforce email uniqueness index
    const exists = users.find(u => u.email === cleanEmail);
    if (exists) {
      return res.status(400).json({ error: 'A user registration already exists under this email address.' });
    }

    // Safety length check
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password security requires at least 6 characters.' });
    }

    // Secure,Timing-Safe password hashing
    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser: UserRecord = {
      id: users.length + 1,
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      google_id: null,
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    users.push(newUser);
    saveUsersDB(users);

    // Create session token (expires in 24 hours)
    const token = jwt.sign({ userId: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '24h' });

    // Set secure HTTP-Only session token cookie
    res.cookie('edupredict_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.status(201).json({
      message: 'Account successfully registered.',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        avatar_url: newUser.avatar_url,
        createdAt: newUser.created_at
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Fatal error processing user registration.' });
  }
});

/**
 * 2. Traditional LOGIN controller:
 * Checks account validity, logs safe sessions, verifies password against bcrypt hash.
 */
authRouter.post('/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please submit both email and password parameters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = loadUsersDB();

    const user = users.find(u => u.email === cleanEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid administrative email or security password details.' });
    }

    // Prevent bypassing for purely Google Accounts without safe passwords
    if (!user.password) {
      return res.status(400).json({ 
        error: 'This account was created via Google Sign-In. Please click the "Sign in with Google" button to access the console.' 
      });
    }

    // Secure timing-safe comparison on passwords
    const isPasswordCorrect = bcrypt.compareSync(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ error: 'Invalid administrative email or security password details.' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    // Set secure HTTP-Only session token cookie
    res.cookie('edupredict_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.json({
      message: 'Authentication successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar_url: user.avatar_url,
        createdAt: user.created_at
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Fatal error processing authorization.' });
  }
});

/**
 * 3. GOOGLE OAUTH CONFIGURATION ROUTE:
 * Returns the Google redirection URL, falling back gracefully to a fully functional 
 * interactive simulated portal if Client ID and Secrets are not supplied in env.
 */
authRouter.get('/google/url', (req: Request, res: Response) => {
  const originUrl = req.headers.referer || `${req.protocol}://${req.get('host')}`;
  
  // Clean trailing variations
  const callbackUrl = `${originUrl.replace(/\/$/, '')}/auth/callback`;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (clientId && clientSecret) {
    // Real Google OAuth URL compilation
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
      access_type: 'offline',
      prompt: 'consent'
    });
    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  } else {
    // Elegant developer mock experience for the sandboxed preview environment
    res.json({ url: `/api/auth/google/mock-chooser?redirect_uri=${encodeURIComponent(callbackUrl)}` });
  }
});

/**
 * Interactive google account chooser mockup to keep Google Auth
 * fully functional out-of-the-box in the sandboxed preview iframe.
 */
authRouter.get('/google/mock-chooser', (req: Request, res: Response) => {
  const redirectUri = (req.query.redirect_uri as string) || '/auth/callback';
  
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Sign in - Google Accounts</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-slate-50 min-h-screen flex items-center justify-center p-4 font-sans select-none">
      <div class="w-full max-w-md bg-white border border-slate-200 rounded-lg p-10 shadow-sm space-y-6">
        <!-- Google Logo representation -->
        <div class="text-center">
          <svg class="w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" width="32" height="32" xmlns="http://www.w3.org/2000/svg">
            <g transform="matrix(1, 0, 0, 1, 0, 0)">
              <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.48c0,-0.61 -0.06,-1.2 -0.16,-1.75Z" fill="#4285F4" />
              <path d="M12,20.6c2.59,0 4.77,-0.86 6.36,-2.32l-3.3,-2.58c-0.91,0.61 -2.08,0.98 -3.06,0.98c-2.35,0 -4.35,-1.59 -5.06,-3.72H3.48v2.66c1.57,3.12 4.79,5.24 8.52,5.24Z" fill="#34A853" />
              <path d="M6.94,13.1c-0.18,-0.54 -0.28,-1.11 -0.28,-1.7s0.1,-1.16 0.28,-1.7V7.12H3.48c-0.6,1.2 -0.94,2.56 -0.94,4c0,1.44 0.34,2.8 0.94,4l3.46,-2.9Z" fill="#FBBC05" />
              <path d="M12,6.42c1.41,0 2.68,0.49 3.68,1.44l2.76,-2.76C16.77,3.52 14.59,2.6 12,2.6c-3.73,0 -6.95,2.12 -8.52,5.24h3.46c0.71,-2.13 2.71,-3.72 5.06,-3.72Z" fill="#EA4335" />
            </g>
          </svg>
          <h1 class="text-xl font-semibold text-slate-800">Sign in with Google</h1>
          <p class="text-xs text-slate-500 mt-1">to continue to <span class="font-bold text-slate-700">EduPredict Systems</span></p>
        </div>

        <div class="space-y-3">
          <p class="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Choose an account</p>
          
          <!-- Mock Account Profile 1 -->
          <button id="mock-profile-1" onclick="selectAccount('Bless Mbah', 'blessmbah108@gmail.com', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bless')" class="w-full text-left flex items-center gap-3.5 p-3 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all">
            <img class="w-8 h-8 rounded-full border border-slate-200" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Bless" />
            <div>
              <p class="text-xs font-bold text-slate-800">Bless Mbah</p>
              <p class="text-[10px] text-slate-400 font-semibold">blessmbah108@gmail.com</p>
            </div>
            <span class="ml-auto text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">Owner</span>
          </button>

          <!-- Mock Account Profile 2 -->
          <button id="mock-profile-2" onclick="selectAccount('Dr. Sarah Sterling', 's.sterling@university.edu', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah')" class="w-full text-left flex items-center gap-3.5 p-3 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all">
            <img class="w-8 h-8 rounded-full border border-slate-200" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah" />
            <div>
              <p class="text-xs font-bold text-slate-800">Dr. Sarah Sterling</p>
              <p class="text-[10px] text-slate-400 font-semibold">s.sterling@university.edu</p>
            </div>
            <span class="ml-auto text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">Academic</span>
          </button>

          <!-- Mock Account Profile 3 -->
          <button id="mock-profile-3" onclick="selectAccount('Alex Carter', 'a.carter@oxford.ac.uk', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex')" class="w-full text-left flex items-center gap-3.5 p-3 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all">
            <img class="w-8 h-8 rounded-full border border-slate-200" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex" />
            <div>
              <p class="text-xs font-bold text-slate-800">Alex Carter</p>
              <p class="text-[10px] text-slate-400 font-semibold">a.carter@oxford.ac.uk</p>
            </div>
          </button>
        </div>

        <div class="border-t border-slate-100 pt-4 space-y-3">
          <p class="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Or sign in with custom Google Account</p>
          <div class="space-y-2">
            <input id="custom-name" type="text" placeholder="Full Name" class="w-full px-3.5 py-2 border border-slate-200 text-xs rounded-lg outline-none focus:border-indigo-500 font-semibold" />
            <input id="custom-email" type="email" placeholder="google-email@institution.edu" class="w-full px-3.5 py-2 border border-slate-200 text-xs rounded-lg outline-none focus:border-indigo-500 font-semibold" />
            <button onclick="submitCustomAccount()" class="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 rounded-lg transition-transform active:scale-98">
              Sign in under custom Google ID
            </button>
          </div>
        </div>

        <p class="text-[10px] text-slate-400 leading-normal text-center">
          This secure single-sign-on window completes authentication inside the development sandbox. To secure real connections, configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET variables.
        </p>
      </div>

      <script>
        const redirectUri = decodeURIComponent("${encodeURIComponent(redirectUri)}");

        function selectAccount(name, email, avatar) {
          const params = new URLSearchParams({
            google_id: 'G_MOCK_' + btoa(email).substr(0,10),
            name: name,
            email: email,
            avatar_url: avatar
          });
          window.location.href = redirectUri + '?' + params.toString();
        }

        function submitCustomAccount() {
          const name = document.getElementById('custom-name').value.trim();
          const email = document.getElementById('custom-email').value.trim();
          if (!name || !email) {
            alert('Please submit both your name and Google email address.');
            return;
          }
          if (!email.includes('@')) {
            alert('Please check your custom Google email configuration.');
            return;
          }
          const avatar = 'https://api.dicebear.com/7.x/initials/svg?seed=' + encodeURIComponent(name);
          selectAccount(name, email, avatar);
        }
      </script>
    </body>
    </html>
  `);
});

export { authRouter, loadUsersDB, saveUsersDB };
