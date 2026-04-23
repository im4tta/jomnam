import { NextRequest, NextResponse } from 'next/server';
import sql, { initDB } from '@/lib/db';
import { extractTagsAndGroup } from '@/lib/telegram';

let dbReady = false;

async function ensureDB() {
  if (!dbReady) {
    await initDB();
    dbReady = true;
  }
}

// ── GET /api/notes ───────────────────────────────────────────────────────────
// Query params:
//   limit   (default 200)
//   offset  (default 0)
//   tag     filter by tag
//   group   filter by group_name
//   q       full-text search on text
export async function GET(req: NextRequest) {
  await ensureDB();

  const { searchParams } = req.nextUrl;
  const limit  = Math.min(Number(searchParams.get('limit')  ?? 200), 500);
  const offset = Number(searchParams.get('offset') ?? 0);
  const tag    = searchParams.get('tag');
  const group  = searchParams.get('group');
  const q      = searchParams.get('q');

  let notes;

  if (tag) {
    notes = await sql`
      SELECT * FROM notes WHERE ${tag} = ANY(tags)
      ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
  } else if (group) {
    notes = await sql`
      SELECT * FROM notes WHERE group_name = ${group}
      ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
  } else if (q) {
    notes = await sql`
      SELECT * FROM notes
      WHERE text ILIKE ${'%' + q + '%'}
         OR EXISTS (
           SELECT 1 FROM unnest(tags) t WHERE t ILIKE ${'%' + q.toLowerCase() + '%'}
         )
      ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
  } else {
    notes = await sql`
      SELECT * FROM notes ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
  }

  return NextResponse.json(notes, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

// ── POST /api/notes  (manual note creation — supports text + optional photo) ─────────────
export async function POST(req: NextRequest) {
  try {
    await ensureDB();

    const contentType = req.headers.get('content-type') || '';

    let rawText = '';
    let photoData: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      // Handle file upload
      const formData = await req.formData();
      rawText = formData.get('text')?.toString() ?? '';
      const photoFile = formData.get('photo') as File | null;

      if (photoFile && photoFile.size > 0) {
        const bytes = await photoFile.arrayBuffer();
        const base64 = Buffer.from(bytes).toString('base64');
        photoData = `data:${photoFile.type};base64,${base64}`;
      }
    } else {
      // Handle JSON (backward compatibility)
      const body = await req.json();
      rawText = body.text ?? '';
    }

    if (!rawText.trim() && !photoData) {
      return NextResponse.json({ error: 'text or photo is required' }, { status: 400 });
    }

    // Extract emotion first (before extractTagsAndGroup strips it)
    const emotionMatch = rawText.match(/^(\p{Emoji})/u);
    const emotion = emotionMatch ? emotionMatch[1] : null;
    
    const { cleanText, tags, groupName } = extractTagsAndGroup(rawText);

    const [note] = await sql`
      INSERT INTO notes (text, tags, group_name, source, photo_data, emotion)
      VALUES (${cleanText}, ${tags}, ${groupName}, 'Manual', ${photoData}, ${emotion})
      RETURNING *
    `;

    return NextResponse.json(note, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown server error';
    return NextResponse.json(
      { error: 'Failed to create note', detail: message },
      { status: 500 }
    );
  }
}

// ── DELETE /api/notes?id=X ───────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  await ensureDB();
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  await sql`DELETE FROM notes WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}

// ── PATCH /api/notes?id=X ───────────────────────────────────────────────────
// Update note fields (e.g., pinned status or text)
export async function PATCH(req: NextRequest) {
  try {
    await ensureDB();
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const body = await req.json();
    const { pinned, text } = body;
    const noteId = Number(id);

    // Handle pinned update
    if (typeof pinned === 'boolean') {
      const [note] = await sql`
        UPDATE notes SET pinned = ${pinned} WHERE id = ${noteId} RETURNING *
      `;
      if (!note) {
        return NextResponse.json({ error: 'Note not found' }, { status: 404 });
      }
      return NextResponse.json(note);
    }

    // Handle text update
    if (typeof text === 'string') {
      // Extract emotion first (before extractTagsAndGroup strips it)
      const emotionMatch = text.match(/^(\p{Emoji})/u);
      const emotion = emotionMatch ? emotionMatch[1] : null;
      
      const { cleanText, tags, groupName } = extractTagsAndGroup(text);
      
      const [note] = await sql`
        UPDATE notes 
        SET text = ${cleanText}, tags = ${tags}, group_name = ${groupName}, emotion = ${emotion}
        WHERE id = ${noteId} 
        RETURNING *
      `;
      if (!note) {
        return NextResponse.json({ error: 'Note not found' }, { status: 404 });
      }
      return NextResponse.json(note);
    }
    
    // Handle emotion-only update
    if (body.emotion !== undefined) {
      const [note] = await sql`
        UPDATE notes SET emotion = ${body.emotion} WHERE id = ${noteId} RETURNING *
      `;
      if (!note) {
        return NextResponse.json({ error: 'Note not found' }, { status: 404 });
      }
      return NextResponse.json(note);
    }

    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown server error';
    console.error('PATCH error:', message);
    return NextResponse.json({ error: 'Failed to update note', detail: message }, { status: 500 });
  }
}
