import { NextRequest, NextResponse } from 'next/server';
import sql, { initDB } from '@/lib/db';
import bcrypt from 'bcrypt';

let dbReady = false;

async function ensureDB() {
  if (!dbReady) {
    await initDB();
    dbReady = true;
  }
}

// GET /api/settings - Get all settings
export async function GET() {
  await ensureDB();
  
  const rows = await sql`SELECT key, value FROM settings`;
  const settings: Record<string, string> = {};
  rows.forEach((row) => {
    settings[row.key as string] = row.value as string;
  });
  
  return NextResponse.json(settings);
}

// POST /api/settings - Update settings
export async function POST(req: NextRequest) {
  await ensureDB();
  
  const settings = await req.json();
  
  // Hash password before saving
  const SALT_ROUNDS = 10;
  const settingsToSave: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(settings)) {
    if (typeof value === 'string' && key !== 'setup_secret') {
      // Hash app_password before storing
      if (key === 'app_password' && value) {
        settingsToSave[key] = await bcrypt.hash(value, SALT_ROUNDS);
      } else {
        settingsToSave[key] = value;
      }
    }
  }
  
  // Update settings in database
  for (const [key, value] of Object.entries(settingsToSave)) {
    await sql`
      INSERT INTO settings (key, value, updated_at)
      VALUES (${key}, ${value}, NOW())
      ON CONFLICT (key) DO UPDATE SET value = ${value}, updated_at = NOW()
    `;
  }
  
  return NextResponse.json({ ok: true });
}

// POST /api/settings/auth - Verify app password
export async function PUT(req: NextRequest) {
  await ensureDB();
  
  const { password } = await req.json();
  
  // Get stored password from settings
  const rows = await sql`SELECT value FROM settings WHERE key = 'app_password'`;
  const storedPasswordHash = rows[0]?.value;
  
  if (!storedPasswordHash) {
    // No password set, allow access
    return NextResponse.json({ ok: true });
  }
  
  // Compare hashed password
  const isValid = await bcrypt.compare(password, storedPasswordHash);
  
  if (isValid) {
    return NextResponse.json({ ok: true });
  }
  
  return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
}
