import { NextRequest, NextResponse } from 'next/server';
import sql, { initDB } from '@/lib/db';

let dbReady = false;

async function ensureDB() {
  if (!dbReady) {
    await initDB();
    dbReady = true;
  }
}

// POST /api/reset-password - Clear app password (requires master secret)
export async function POST(req: NextRequest) {
  await ensureDB();
  
  const { masterSecret } = await req.json();
  
  // Verify using DATABASE_URL as master secret
  // This ensures only someone with server access can reset
  const dbUrl = process.env.DATABASE_URL || '';
  const expectedSecret = dbUrl.split('/').pop()?.split('?')[0]; // Last part of URL before query params
  
  if (masterSecret !== expectedSecret && masterSecret !== process.env.MASTER_SECRET) {
    return NextResponse.json({ error: 'Invalid master secret' }, { status: 401 });
  }
  
  // Clear the password
  await sql`DELETE FROM settings WHERE key = 'app_password'`;
  
  return NextResponse.json({ ok: true, message: 'Password cleared. You can now set a new password in Settings.' });
}
