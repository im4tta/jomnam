'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTheme } from './providers';
import type { Note } from '@/types';

// ─── Tag Colors (Khmer + English for Telegram hashtag compatibility) ─────────
const TAGS = [
  { label: 'ផ្ទាល់ខ្លួន', color: '#C17F3A' },
  { label: 'ការងារ', color: '#4A7C6F' },
  { label: 'គំនិត', color: '#8B5CF6' },
  { label: 'សុខភាព', color: '#D97070' },
  { label: 'ការដឹងគុណ', color: '#D4A843' },
  // English tags for Telegram hashtag compatibility
  { label: 'work', color: '#2196F3' },
  { label: 'personal', color: '#FF9800' },
  { label: 'idea', color: '#9C27B0' },
  { label: 'todo', color: '#F44336' },
  { label: 'important', color: '#E91E63' },
];

// Extended emotions with iOS-style emojis
const MOODS = [
  { emoji: '😌', label: 'សុខស្រួល', color: '#8BC34A' },
  { emoji: '😊', label: 'រីករាយ', color: '#4CAF50' },
  { emoji: '🤩', label: 'អស្ចារ្យ', color: '#FF9800' },
  { emoji: '😐', label: 'សាមញ្ញ', color: '#9E9E9E' },
  { emoji: '😔', label: 'សោកស្ដាយ', color: '#607D8B' },
  { emoji: '😢', label: 'ខកចិត្ត', color: '#3F51B5' },
  { emoji: '😤', label: 'ខឹង', color: '#F44336' },
  { emoji: '😰', label: 'ភ័យ', color: '#9C27B0' },
  { emoji: '🥱', label: 'ហត់', color: '#795548' },
  { emoji: '🔥', label: 'ពោលពោល', color: '#FF5722' },
  { emoji: '✨', label: 'ពិសេស', color: '#FFD700' },
  { emoji: '💪', label: 'ខ្លាំង', color: '#E91E63' },
  { emoji: '🧘', label: 'ស្ងប់', color: '#00BCD4' },
  { emoji: '🎯', label: 'ផ្តោត', color: '#2196F3' },
  { emoji: '🚀', label: 'ឆ្ពោះ', color: '#673AB7' },
];
const QUICK_LOGS = ['💧 ទឹក', '🏃 ហាត់ប្រាណ', '📚 អាន', '😴 ដេក', '☕ កាហ្វេ', '🍚 អាហារ', '🚶 ដើរ', '🧘 សមាធិ', '💊 ថ្នាំ', '🌿 ខាងក្រៅ', '💪 វាយកង់', '🏊 ហែលទឹក', '🎵 ស្រឡាញ់តន្ត្រី', '📞 ទាក់ទងមិត្ត', '🛒 ទិញទំនិញ'];

const todayD = new Date();
const mkAgo = (n: number) => { const d = new Date(todayD); d.setDate(d.getDate() - n); return d; };
const fmt = (d: Date) => d.toISOString().slice(0, 10);

const greetingFor = (h: number) => {
  if (h < 5) return 'នៅភ្ញាក់?';
  if (h < 12) return 'អរុណសួស្តី';
  if (h < 17) return 'ទិវាសួស្តី';
  if (h < 20) return 'ល្ងាចសួស្តី';
  return 'រាត្រីសួស្តី';
};

const tagColor = (label: string) => TAGS.find((t) => t.label === label)?.color || '#999';

const toDisplayDate = (isoDate: string) => {
  const t = fmt(new Date());
  const y = fmt(mkAgo(1));
  if (isoDate === t) return 'ថ្ងៃនេះ';
  if (isoDate === y) return 'ម្សិលមិញ';
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('km-KH', { weekday: 'short', month: 'short', day: 'numeric' });
};

const DAYS_SH = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];
const MONTHS_FULL = ['មករា', 'កុម្ភៈ', 'មិនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

// ─── Image Components ───────────────────────────────────────────────────────
function TelegramImage({ fileId, alt, onClick }: { fileId: string; alt?: string; onClick?: () => void }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading');
  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        borderRadius: 10,
        overflow: 'hidden',
        background: '#F0EBE0',
        maxHeight: 320,
        cursor: onClick ? 'pointer' : 'default',
        marginBottom: 12,
      }}
    >
      {status === 'loading' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#9A9488' }}>⏳</span>
        </div>
      )}
      {status === 'err' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 80, gap: 8, color: '#9A9488' }}>
          <span>⚠️</span> ពុំអាចទាញយករូបភាព
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/telegram-image/${encodeURIComponent(fileId)}`}
        alt={alt ?? 'photo'}
        style={{
          width: '100%',
          objectFit: 'cover',
          maxHeight: 320,
          opacity: status === 'ok' ? 1 : 0,
          transition: 'opacity 0.3s',
        }}
        onLoad={() => setStatus('ok')}
        onError={() => setStatus('err')}
      />
    </div>
  );
}

function ManualPhoto({ dataUrl, alt, onClick }: { dataUrl: string; alt?: string; onClick?: () => void }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading');
  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        borderRadius: 10,
        overflow: 'hidden',
        background: '#F0EBE0',
        maxHeight: 320,
        cursor: onClick ? 'pointer' : 'default',
        marginBottom: 12,
      }}
    >
      {status === 'loading' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#9A9488' }}>⏳</span>
        </div>
      )}
      {status === 'err' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 80, gap: 8, color: '#9A9488' }}>
          <span>⚠️</span> ពុំអាចបង្ហាញរូបភាព
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl}
        alt={alt ?? 'photo'}
        style={{
          width: '100%',
          objectFit: 'cover',
          maxHeight: 320,
          opacity: status === 'ok' ? 1 : 0,
          transition: 'opacity 0.3s',
        }}
        onLoad={() => setStatus('ok')}
        onError={() => setStatus('err')}
      />
    </div>
  );
}

function ImageLightbox({ imageUrl, isOpen, onClose }: { imageUrl: string | null; isOpen: boolean; onClose: () => void }) {
  if (!isOpen || !imageUrl) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(13, 23, 20, 0.95)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <button
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          padding: 8,
          background: 'rgba(42, 63, 56, 0.5)',
          color: '#EDE8DF',
          border: 'none',
          borderRadius: '50%',
          cursor: 'pointer',
          fontSize: 20,
        }}
      >
        ✕
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="Preview"
        style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain', borderRadius: 8 }}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

// ─── Calendar Component ───────────────────────────────────────────────────────
function CalendarView({ notes, onSelectNote, isDark }: { notes: Note[]; onSelectNote: (n: Note) => void; isDark: boolean }) {
  const C = useMemo(() => getCalendarStyles(isDark), [isDark]);
  const [calDate, setCalDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(fmt(new Date()));

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = fmt(new Date());

  const notesByDay = notes.reduce((acc: Record<string, Note[]>, n) => {
    const key = fmt(new Date(n.created_at));
    if (!acc[key]) acc[key] = [];
    acc[key].push(n);
    return acc;
  }, {});

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const dayKey = (d: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const selectedNotes = notesByDay[selectedDay] || [];
  const selectedDateLabel = (() => {
    const d = new Date(selectedDay + 'T00:00:00');
    return d.toLocaleDateString('km-KH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  })();

  return (
    <div style={C.wrap}>
      {/* LEFT: Calendar Grid */}
      <div style={C.gridCol}>
        {/* Nav */}
        <div style={C.nav}>
          <button style={C.navBtn} onClick={() => setCalDate(new Date(year, month - 1, 1))}>‹</button>
          <div style={C.navCenter}>
            <div style={C.navMonth}>{MONTHS_FULL[month]}</div>
            <div style={C.navYear}>{year}</div>
          </div>
          <button style={C.navBtn} onClick={() => setCalDate(new Date(year, month + 1, 1))}>›</button>
        </div>

        {/* Day headers */}
        <div style={C.dayHdrRow}>
          {DAYS_SH.map((d) => <div key={d} style={C.dayHdr}>{d}</div>)}
        </div>

        {/* Grid */}
        <div style={C.grid}>
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const key = dayKey(d);
            const dayNts = notesByDay[key] || [];
            const isToday = key === todayStr;
            const isSel = key === selectedDay;
            return (
              <button
                key={key}
                onClick={() => setSelectedDay(key)}
                style={{
                  ...C.cell,
                  ...(isSel ? C.cellSel : isToday ? C.cellToday : dayNts.length > 0 ? C.cellHas : {}),
                }}
              >
                <span style={{ ...C.cellNum, ...(isSel ? { color: '#fff' } : isToday ? { color: '#4A7C6F', fontWeight: 700 } : {}) }}>
                  {d}
                </span>
                {dayNts.length > 0 && (
                  <div style={C.dotRow}>
                    {/* Show emotion if any note has one */}
                    {dayNts.some((n: Note) => n.emotion) && (
                      <span style={{ fontSize: 10, marginRight: 2 }}>
                        {dayNts.find((n: Note) => n.emotion)?.emotion}
                      </span>
                    )}
                    {[...new Map(dayNts.map((n: Note) => [n.group_name, n])).values()].slice(0, 3).map((n: Note, idx: number) => (
                      <span key={idx} style={{ ...C.dot, background: isSel ? 'rgba(255,255,255,0.65)' : tagColor(n.group_name) }} />
                    ))}
                    {dayNts.length > 3 && <span style={{ ...C.dot, background: isSel ? 'rgba(255,255,255,0.4)' : '#C9C2B6' }} />}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div style={C.legend}>
          {TAGS.map((t) => (
            <div key={t.label} style={C.legendItem}>
              <span style={{ ...C.legendDot, background: t.color }} />
              <span style={C.legendText}>{t.label}</span>
            </div>
          ))}
        </div>

        {/* Heat strip */}
        <div style={C.heat}>
          <div style={C.heatLabel}>សកម្មភាព · {MONTHS_FULL[month]}</div>
          <div style={C.heatRow}>
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const key = dayKey(i + 1);
              const cnt = (notesByDay[key] || []).length;
              const op = cnt === 0 ? 0.07 : Math.min(0.15 + cnt * 0.22, 1);
              return (
                <div
                  key={key}
                  onClick={() => setSelectedDay(key)}
                  title={`${i + 1}: ${cnt} កំណត់ត្រា`}
                  style={{ ...C.heatCell, background: `rgba(74,124,111,${op})`, ...(key === selectedDay ? { outline: '1.5px solid #4A7C6F', outlineOffset: '1px' } : {}) }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT: Day Notes */}
      <div style={C.detailCol}>
        <div style={C.detailTop}>
          <div style={C.detailDateStr}>{selectedDateLabel}</div>
          <div style={C.detailMeta}>
            {selectedNotes.length === 0
              ? 'គ្មានកំណត់ត្រា'
              : `${selectedNotes.length} កំណត់ត្រា · ${[...new Set(selectedNotes.map((n: Note) => n.group_name))].join(', ')}`}
          </div>
        </div>

        {selectedNotes.length === 0 ? (
          <div style={C.emptyDay}>
            <div style={C.emptyGlyph}>○</div>
            <div style={C.emptyMsg}>គ្មានកំណត់ត្រាថ្ងៃនេះ</div>
            <div style={C.emptySub}>ថ្ងៃស្ងាត់សម deserve កំណត់ត្រាដែរ</div>
          </div>
        ) : (
          <div style={C.cards}>
            {selectedNotes.map((n: Note, i: number) => (
              <div
                key={n.id}
                style={{ ...C.card, animationDelay: `${i * 55}ms` }}
                onClick={() => onSelectNote(n)}
              >
                <div style={C.cardLines}>
                  {[0, 1, 2, 3, 4].map((r) => <div key={r} style={{ ...C.cardLine, top: `${48 + r * 28}px` }} />)}
                </div>
                <div style={C.cardHead}>
                  <span style={{ ...C.cardTag, color: tagColor(n.group_name) }}>● {n.group_name}</span>
                  {n.pinned && <span style={C.cardPin}>📌</span>}
                  {n.emotion && <span style={{ fontSize: 16, marginLeft: 'auto', marginRight: 8 }}>{n.emotion}</span>}
                  <span style={C.cardTime}>{new Date(n.created_at).toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                {n.photo_file_id && <TelegramImage fileId={n.photo_file_id} alt={n.text.split('\n')[0]} />}
                {n.photo_data && <ManualPhoto dataUrl={n.photo_data} alt={n.text.split('\n')[0]} />}
                <div style={C.cardTitle}>{n.text.split('\n')[0] || ''}</div>
                <div style={C.cardBody}>{n.text.split('\n').slice(1).join('\n')}</div>
                <div style={C.cardWc}>{n.text.trim().split(/\s+/).length} ពាក្យ</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const S = useMemo(() => getThemeStyles(isDark), [isDark]);
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [newNote, setNewNote] = useState({ title: '', body: '', tag: 'ផ្ទាល់ខ្លួន' });
  const [customGroup, setCustomGroup] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [now, setNow] = useState(new Date());
  const [view, setView] = useState<'notes' | 'calendar' | 'settings'>('notes');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedPhoto, setAttachedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  
  // Quick log modal state
  const [quickLogModal, setQuickLogModal] = useState<{ isOpen: boolean; type: string; emoji: string; title: string } | null>(null);
  const [quickLogDetails, setQuickLogDetails] = useState('');

  // Settings state
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [settingsLoading, setSettingsLoading] = useState(false);
  
  // Auto-hide timers and hover detection refs
  const sidebarTimerRef = useRef<NodeJS.Timeout | null>(null);
  const rightPanelTimerRef = useRef<NodeJS.Timeout | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);

  // Reset auto-hide timer for sidebar
  const resetSidebarTimer = useCallback(() => {
    if (sidebarTimerRef.current) clearTimeout(sidebarTimerRef.current);
    if (sidebarOpen) {
      sidebarTimerRef.current = setTimeout(() => setSidebarOpen(false), 5000);
    }
  }, [sidebarOpen]);

  // Reset auto-hide timer for right panel
  const resetRightPanelTimer = useCallback(() => {
    if (rightPanelTimerRef.current) clearTimeout(rightPanelTimerRef.current);
    if (rightPanelOpen) {
      rightPanelTimerRef.current = setTimeout(() => setRightPanelOpen(false), 5000);
    }
  }, [rightPanelOpen]);

  // Handle mouse move for hover detection
  const handleMouseMove = useCallback((e: MouseEvent) => {
    const x = e.clientX;
    const screenWidth = window.innerWidth;
    
    // Open left sidebar when cursor near left edge (0-20px)
    if (x < 20 && !sidebarOpen) {
      setSidebarOpen(true);
    }
    // Open right panel when cursor near right edge (within 20px)
    else if (x > screenWidth - 20 && !rightPanelOpen) {
      setRightPanelOpen(true);
    }
  }, [sidebarOpen, rightPanelOpen]);

  useEffect(() => {
    resetSidebarTimer();
    return () => { if (sidebarTimerRef.current) clearTimeout(sidebarTimerRef.current); };
  }, [sidebarOpen, resetSidebarTimer]);

  useEffect(() => {
    resetRightPanelTimer();
    return () => { if (rightPanelTimerRef.current) clearTimeout(rightPanelTimerRef.current); };
  }, [rightPanelOpen, resetRightPanelTimer]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { if (composing && inputRef.current) inputRef.current.focus(); }, [composing]);

  // Check login persistence
  useEffect(() => {
    const session = localStorage.getItem('jomnam_session');
    if (session === 'logged_in') setIsLoggedIn(true);
  }, []);

  // Fetch notes
  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch('/api/notes');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNotes(await res.json());
    } catch (e) {
      console.error('Failed to fetch notes:', e);
    }
  }, []);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  // Auto-refresh
  useEffect(() => {
    const id = setInterval(fetchNotes, 30000);
    return () => clearInterval(id);
  }, [fetchNotes]);

  // Fetch settings
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) setSettings(await res.json());
    } catch (e) {
      console.error('Failed to fetch settings:', e);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const saveSettings = useCallback(async (newSettings: Record<string, string>) => {
    setSettingsLoading(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      setSettingsLoading(false);
      if (res.ok) {
        await fetchSettings();
        alert('រក្សាទុកដោយជោគជ័យ');
      } else {
        const data = await res.json();
        alert(data.error || 'បរាជ័យ');
      }
    } catch (e) {
      setSettingsLoading(false);
      alert('បរាជ័យក្នុងការរក្សាទុក');
    }
  }, [fetchSettings]);

  const timeStr = now.toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('km-KH', { weekday: 'long', month: 'long', day: 'numeric' });

  // Get all unique groups and tags from notes
  const allGroups = useMemo(() => {
    const groups = new Set<string>();
    notes.forEach(n => groups.add(n.group_name));
    return Array.from(groups);
  }, [notes]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    notes.forEach(n => n.tags.forEach(t => tags.add(t)));
    return Array.from(tags);
  }, [notes]);

  // Combine predefined and actual groups/tags
  const availableGroups = useMemo(() => {
    const predefined = TAGS.map(t => t.label);
    const combined = [...new Set([...predefined, ...allGroups])];
    return combined;
  }, [allGroups]);

  const availableTags = useMemo(() => {
    const predefined = ['សំខាន់', 'បន្ទាន់', 'ផែនការ', 'គំនិត', 'អាហារ', 'ដំណើរ', 'ការងារ', 'ហិរញ្ញវត្ថុ', 'កម្សាន្ត'];
    const combined = [...new Set([...predefined, ...allTags])];
    return combined;
  }, [allTags]);

  const filtered = notes.filter((n) => {
    const ms = n.text.toLowerCase().includes(search.toLowerCase()) || n.group_name.toLowerCase().includes(search.toLowerCase());
    const mt = filterTag ? n.group_name === filterTag : true;
    return ms && mt;
  });

  const sorted = [...filtered].sort((a, b) =>
    (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const grouped = sorted.reduce((acc: Record<string, Note[]>, n) => {
    const lbl = toDisplayDate(fmt(new Date(n.created_at)));
    (acc[lbl] = acc[lbl] || []).push(n);
    return acc;
  }, {});

  const active = notes.find((n) => n.id === activeId) || notes[0];

  const resetForm = () => {
    setNewNote({ title: '', body: '', tag: 'ផ្ទាល់ខ្លួន' });
    setSelectedTags([]);
    setSelectedEmotion(null);
    setCustomGroup('');
    setCustomTag('');
    setAttachedPhoto(null);
    setPhotoPreview(null);
    setEditingNote(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setAttachedPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const buildNoteText = () => {
    const tagStr = newNote.tag && newNote.tag !== 'ទូទៅ' ? `/${newNote.tag}` : '';
    const hashTags = selectedTags.length > 0 ? selectedTags.map(t => `#${t}`).join(' ') : '';
    const emotionStr = selectedEmotion || '';
    // Combine emotion and group tag on same line so extractTagsAndGroup works correctly
    const prefix = [emotionStr, tagStr].filter(Boolean).join(' ');
    const fullText = [prefix, newNote.title, newNote.body, hashTags].filter(Boolean).join('\n');
    return fullText;
  };

  const handleAdd = async () => {
    if (!newNote.title.trim() && !newNote.body.trim() && !attachedPhoto) return;
    const text = buildNoteText();

    let res;
    if (attachedPhoto) {
      const formData = new FormData();
      formData.append('text', text);
      formData.append('photo', attachedPhoto);
      res = await fetch('/api/notes', { method: 'POST', body: formData });
    } else {
      res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
    }

    if (res.ok) {
      const note = await res.json();
      setNotes([note, ...notes]);
      setActiveId(note.id);
      resetForm();
      setComposing(false);
    }
  };

  const handleSetEmotion = async (noteId: number, emotion: string | null) => {
    const res = await fetch(`/api/notes?id=${noteId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emotion }),
    });
    if (res.ok) {
      const updated = await res.json();
      setNotes(notes.map((n) => (n.id === noteId ? updated : n)));
    }
  };

  const openQuickLogModal = (logType: string) => {
    const emoji = logType.split(' ')[0];
    const title = logType.split(' ').slice(1).join(' ') || logType;
    setQuickLogDetails('');
    setQuickLogModal({ isOpen: true, type: title, emoji, title: title });
  };

  const submitQuickLog = async () => {
    if (!quickLogModal) return;
    const fullText = quickLogDetails.trim() 
      ? `${quickLogModal.emoji} ${quickLogModal.type}: ${quickLogDetails}`
      : `${quickLogModal.emoji} ${quickLogModal.type}`;
    
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: fullText }),
    });
    if (res.ok) {
      const note = await res.json();
      setNotes([note, ...notes]);
    }
    setQuickLogModal(null);
    setQuickLogDetails('');
  };

  const handleUpdate = async () => {
    if (!editingNote) return;
    const text = buildNoteText();
    
    console.log('Updating note:', editingNote.id, 'Text:', text, 'Emotion:', selectedEmotion);

    try {
      const res = await fetch(`/api/notes?id=${editingNote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        const updated = await res.json();
        console.log('Updated note from API:', updated);
        setNotes(notes.map((n) => (n.id === editingNote.id ? updated : n)));
        setActiveId(updated.id);
        resetForm();
        setComposing(false);
        setEditingNote(null);
      } else {
        const error = await res.json();
        console.error('Failed to update note:', error);
        alert('បរាជ័យក្នុងការធ្វើបច្ចុប្បន្នភាពកំណត់ត្រា: ' + (error.detail || error.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Error updating note:', err);
      alert('បរាជ័យក្នុងការធ្វើបច្ចុប្បន្នភាពកំណត់ត្រា');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('លុបកំណត់ត្រានេះ?')) return;
    await fetch(`/api/notes?id=${id}`, { method: 'DELETE' });
    const rem = notes.filter((n) => n.id !== id);
    setNotes(rem);
    setActiveId(rem[0]?.id || null);
  };

  const togglePin = async (id: number) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const newPinned = !note.pinned;
    const res = await fetch(`/api/notes?id=${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: newPinned }),
    });
    if (res.ok) {
      setNotes(notes.map((n) => (n.id === id ? { ...n, pinned: newPinned } : n)));
    }
  };

  const handleQuickLog = async (log: string) => {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: log }),
    });
    if (res.ok) {
      const note = await res.json();
      setNotes([note, ...notes]);
    }
  };

  const handleImageClick = (url: string) => {
    setLightboxImage(url);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
    setTimeout(() => setLightboxImage(null), 300);
  };

  const startEditing = (note: Note) => {
    setEditingNote(note);
    setSelectedEmotion(note.emotion || null);
    const lines = note.text.split('\n');
    const firstLine = lines[0] || '';
    const groupMatch = firstLine.match(/^\/(.+)$/);
    if (groupMatch) {
      setNewNote({ title: lines[1] || '', body: lines.slice(2).join('\n'), tag: groupMatch[1] });
    } else {
      setNewNote({ title: firstLine, body: lines.slice(1).join('\n'), tag: note.group_name });
    }
    setSelectedTags(note.tags);
    setComposing(true);
    setView('notes');
  };

  const handleLogin = async () => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setIsLoggedIn(true);
      setAuthError(null);
      localStorage.setItem('jomnam_session', 'logged_in');
    } else {
      setAuthError('ពាក្យសម្ងាត់មិនត្រឹមត្រូវ');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setPassword('');
    localStorage.removeItem('jomnam_session');
  };

  // ── Login Screen ───────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div style={{ ...S.shell, justifyContent: 'center', alignItems: 'center' } as React.CSSProperties}>
        <div style={{ background: '#111C18', border: '1px solid #2A3F38', borderRadius: 16, padding: 32, width: '100%', maxWidth: 320 }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ width: 64, height: 64, background: '#4A7C6F', borderRadius: 16, margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>
              ✦
            </div>
            <h1 style={{ color: '#EDE8DF', fontSize: 24, marginBottom: 8 }}>កំណត់ត្រា</h1>
            <p style={{ color: '#6B8A80', fontSize: 13 }}>បញ្ចូលពាក្យសម្ងាត់ដើម្បីបន្ត</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="ពាក្យសម្ងាត់..."
            style={{ width: '100%', padding: '12px 16px', background: '#0D1714', border: '1px solid #2A3F38', borderRadius: 8, color: '#EDE8DF', marginBottom: 12, fontSize: 14, outline: 'none' }}
          />
          {authError && <p style={{ color: '#D97070', fontSize: 12, marginBottom: 12 }}>{authError}</p>}
          <button
            onClick={handleLogin}
            style={{ width: '100%', padding: 12, background: '#4A7C6F', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' }}
          >
            ចូល
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={shellRef} style={S.shell}>
      <div style={S.grain} />

      {/* SIDEBAR */}
      <aside 
        style={{ ...S.sidebar, transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)' }}
        onMouseEnter={resetSidebarTimer}
        onMouseLeave={resetSidebarTimer}
      >
        <div style={S.sTop}>
          <div style={S.logo}>✦ កំណត់ត្រា</div>
          <div style={S.clock}>{timeStr}</div>
          <div style={S.dateL}>{dateStr}</div>
          <div style={S.greet}>{greetingFor(now.getHours())}</div>
        </div>

        {/* View tabs */}
        <div style={S.tabs}>
          {[['notes', '≡', 'កំណត់ត្រា'], ['calendar', '⊞', 'ប្រតិទិន'], ['settings', '⚙', 'ការកំណត់']].map(([v, ic, lb]) => (
            <button key={v} style={{ ...S.tab, ...(view === v ? S.tabActive : {}) }} onClick={() => setView(v as 'notes' | 'calendar' | 'settings')}>
              <span style={S.tabIcon}>{ic}</span>{lb}
            </button>
          ))}
        </div>

        {view === 'notes' ? (
          <>
            <div style={S.searchBox}>
              <span style={S.searchIco}>⌕</span>
              <input style={S.searchIn} placeholder="ស្វែងរក..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div style={S.tagRow}>
              <button style={{ ...S.chip, ...(filterTag === null ? S.chipOn : {}) }} onClick={() => setFilterTag(null)}>ទាំងអស់</button>
              {TAGS.map((t) => (
                <button key={t.label} style={{ ...S.chip, ...(filterTag === t.label ? { background: t.color, color: '#fff', borderColor: t.color } : {}) }} onClick={() => setFilterTag(filterTag === t.label ? null : t.label)}>
                  <span style={{ ...S.dot, background: t.color }} />{t.label}
                </button>
              ))}
            </div>
            <div style={S.list}>
              {Object.entries(grouped).map(([date, grp]) => (
                <div key={date}>
                  <div style={S.grpLabel}>{date}</div>
                  {grp.map((n: Note) => (
                    <button key={n.id} style={{ ...S.item, ...(activeId === n.id ? S.itemOn : {}) }} onClick={() => { setActiveId(n.id); setComposing(false); }}>
                      <div style={S.itemTop}>
                        <span style={{ ...S.itemTag, color: tagColor(n.group_name) }}>{n.pinned ? '📌 ' : ''}{n.group_name}</span>
                        <span style={S.itemTime}>{new Date(n.created_at).toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div style={S.itemTitle}>{n.text.split('\n')[0] || 'គ្មានចំណងជើង'}</div>
                      <div style={S.itemSnip}>{n.text.slice(0, 55)}…</div>
                    </button>
                  ))}
                </div>
              ))}
              {filtered.length === 0 && <div style={S.emptyL}>គ្មានកំណត់ត្រា</div>}
            </div>
          </>
        ) : (
          <div style={S.calSide}>
            <div style={S.calStat}><span style={S.calBig}>{notes.length}</span><span style={S.calSml}>កំណត់ត្រាសរុប</span></div>
            <div style={S.calStat}><span style={S.calBig}>{notes.filter((n) => fmt(new Date(n.created_at)) === fmt(new Date())).length}</span><span style={S.calSml}>ថ្ងៃនេះ</span></div>
            <div style={S.calBreak}>
              {TAGS.map((t) => {
                const cnt = notes.filter((n) => n.group_name === t.label).length;
                return (
                  <div key={t.label} style={S.calTagR}>
                    <span style={{ ...S.dot, background: t.color, width: 8, height: 8 }} />
                    <span style={S.calTagN}>{t.label}</span>
                    <span style={S.calTagC}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button style={S.addBtn} onClick={() => { setView('notes'); setComposing(true); setActiveId(null); resetForm(); }}>
          <span style={S.addIco}>+</span> កំណត់ត្រាថ្មី
        </button>
      </aside>

      {/* Sidebar Toggle Button - Hidden on mobile */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed',
          left: sidebarOpen ? 280 : 16,
          top: 16,
          zIndex: 200,
          padding: 8,
          background: isDark ? '#1A2B26' : '#F5F0E6',
          color: isDark ? '#EDE8DF' : '#1C1810',
          border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6',
          borderRadius: 6,
          cursor: 'pointer',
          transition: 'left 0.3s',
          opacity: 0.6,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.6'; }}
      >
        {sidebarOpen ? '‹' : '›'}
      </button>

      {/* MAIN */}
      <main style={{ ...S.main, marginLeft: sidebarOpen ? 265 : 0, marginRight: rightPanelOpen ? 200 : 0 }}>
        {view === 'calendar' ? (
          <CalendarView notes={notes} onSelectNote={(n) => { setActiveId(n.id); setView('notes'); }} isDark={isDark} />
        ) : view === 'settings' ? (
          <div style={{ ...S.noteView, padding: '48px 56px', overflowY: 'auto' }}>
            <div style={{ maxWidth: 600, margin: '0 auto' }}>
              <h2 style={{ fontSize: 28, fontWeight: 600, color: isDark ? '#EDE8DF' : '#1C1810', marginBottom: 32, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 32 }}>⚙</span> ការកំណត់
              </h2>

              {/* App Password */}
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: isDark ? '#8AADA6' : '#6B6560', marginBottom: 8 }}>App Password (ទុកទទេដើម្បីបិទចូល)</label>
                <input
                  type="password"
                  value={settings.app_password || ''}
                  onChange={(e) => setSettings(s => ({ ...s, app_password: e.target.value }))}
                  placeholder="ពាក្យសម្ងាត់..."
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 8,
                    border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6',
                    background: isDark ? '#1A2B26' : '#FEFCF7',
                    color: isDark ? '#EDE8DF' : '#1C1810',
                    fontSize: 14,
                  }}
                />
              </div>

              <div style={{ marginBottom: 32, padding: 16, background: isDark ? '#1A2B26' : '#F5F0E6', borderRadius: 8, border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6' }}>
                <p style={{ fontSize: 12, color: isDark ? '#8AADA6' : '#6B6560', margin: 0 }}>
                  កំណត់ត្រាត្រូវបានរក្សាទុកក្នុងមូលដ្ឋានទិន្នន័យ PostgreSQL ក្នុងម៉ាស៊ីននេះ។
                </p>
              </div>

              {/* Save Button */}
              <button
                onClick={() => saveSettings(settings)}
                disabled={settingsLoading}
                style={{
                  width: '100%',
                  padding: '14px 24px',
                  background: '#4A7C6F',
                  border: 'none',
                  borderRadius: 8,
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: settingsLoading ? 'not-allowed' : 'pointer',
                  opacity: settingsLoading ? 0.7 : 1,
                }}
              >
                {settingsLoading ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់'}
              </button>
            </div>
          </div>
        ) : composing ? (
          <div style={S.editor}>
            <div style={S.edMeta}>
              <span style={S.edTime}>{timeStr} · ថ្ងៃនេះ</span>
              <select style={S.edSel} value={newNote.tag} onChange={(e) => setNewNote({ ...newNote, tag: e.target.value })}>
                {availableGroups.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <input ref={inputRef} style={S.edTitle} placeholder="ចំណងជើង..." value={newNote.title} onChange={(e) => setNewNote({ ...newNote, title: e.target.value })} />
            <textarea style={S.edBody} placeholder="សរសេរអ្វីមួយ..." value={newNote.body} onChange={(e) => setNewNote({ ...newNote, body: e.target.value })} />

            {/* Custom Group */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#6B6560', marginBottom: 8, display: 'block' }}>បន្ថែមក្រុមផ្ទាល់ខ្លួន</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={customGroup}
                  onChange={(e) => setCustomGroup(e.target.value)}
                  placeholder="ក្រុមថ្មី..."
                  style={{ flex: 1, padding: '6px 10px', border: '1px solid #D8D2C6', borderRadius: 6, fontSize: 12 }}
                />
                <button
                  onClick={() => { if (customGroup) { setNewNote({ ...newNote, tag: customGroup }); setCustomGroup(''); }}}
                  style={{ padding: '6px 12px', background: '#4A7C6F', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                >
                  បន្ថែម
                </button>
              </div>
            </div>

            {/* Tags */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#6B6560', marginBottom: 8, display: 'block' }}>ស្លាក</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {availableTags.map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 12,
                      border: `1px solid ${selectedTags.includes(t) ? '#4A7C6F' : '#D8D2C6'}`,
                      background: selectedTags.includes(t) ? '#4A7C6F' : 'transparent',
                      color: selectedTags.includes(t) ? '#fff' : '#6B6560',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    #{t}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const cleanTag = customTag.trim().replace(/^#/, '').toLowerCase();
                      if (cleanTag && !selectedTags.includes(cleanTag)) {
                        setSelectedTags([...selectedTags, cleanTag]);
                        setCustomTag('');
                      }
                    }
                  }}
                  placeholder="Tags: work, todo, idea..."
                  style={{ flex: 1, padding: '6px 10px', border: isDark ? '1px solid #3A4F48' : '1px solid #D8D2C6', borderRadius: 6, fontSize: 12, background: isDark ? '#1A2B26' : '#fff', color: isDark ? '#EDE8DF' : '#1C1810' }}
                />
                <button
                  onClick={() => {
                    const cleanTag = customTag.trim().replace(/^#/, '').toLowerCase();
                    if (cleanTag && !selectedTags.includes(cleanTag)) {
                      setSelectedTags([...selectedTags, cleanTag]);
                      setCustomTag('');
                    }
                  }}
                  style={{ padding: '6px 12px', background: '#4A7C6F', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                >
                  បន្ថែម
                </button>
              </div>
            </div>

            {/* Photo */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#6B6560', marginBottom: 8, display: 'block' }}>រូបភាព</label>
              {photoPreview ? (
                <div style={{ position: 'relative', marginBottom: 8 }}>
                  <img src={photoPreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }} />
                  <button onClick={removePhoto} style={{ position: 'absolute', top: 4, right: 4, padding: 4, background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', borderRadius: '50%', cursor: 'pointer' }}>✕</button>
                </div>
              ) : (
                <button onClick={() => fileInputRef.current?.click()} style={{ padding: '8px 16px', border: '1px dashed #D8D2C6', borderRadius: 8, background: 'transparent', cursor: 'pointer', fontSize: 12 }}>
                  📎 ភ្ជាប់រូបភាព
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} style={{ display: 'none' }} />
            </div>

            {/* Emotion Selector */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#6B6560', marginBottom: 8, display: 'block' }}>អារម្មណ៍</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {MOODS.map((m) => (
                  <button
                    key={m.emoji}
                    onClick={() => setSelectedEmotion(selectedEmotion === m.emoji ? null : m.emoji)}
                    title={m.label}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: `2px solid ${selectedEmotion === m.emoji ? m.color : 'transparent'}`,
                      background: selectedEmotion === m.emoji ? `${m.color}20` : (isDark ? '#1A2B26' : '#F5F0E6'),
                      fontSize: 20,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}>{m.emoji}</span>
                    <span style={{ fontSize: 9, color: selectedEmotion === m.emoji ? m.color : '#9A9488' }}>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={S.edActs}>
              <button style={S.cancelBtn} onClick={() => { setComposing(false); resetForm(); }}>បោះបង់</button>
              <button style={S.saveBtn} onClick={editingNote ? handleUpdate : handleAdd}>{editingNote ? 'ធ្វើបច្ចុប្បន្នភាព' : 'រក្សាទុក'}</button>
            </div>
          </div>
        ) : active ? (
          <div style={S.noteView} key={active.id}>
            <div style={S.ruled}>{Array.from({ length: 18 }).map((_, i) => <div key={i} style={{ ...S.rule, top: `${80 + i * 34}px` }} />)}</div>
            <div style={S.nvHdr}>
              <div>
                <div style={S.nvMeta}>
                  <span style={{ ...S.nvTag, color: tagColor(active.group_name) }}>● {active.group_name}</span>
                  {active.tags.map(t => <span key={t} style={{ fontSize: 10, color: '#4A7C6F', marginLeft: 8 }}>#{t}</span>)}
                  <span style={S.nvTime}>{toDisplayDate(fmt(new Date(active.created_at)))} · {new Date(active.created_at).toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <h1 style={S.nvTitle}>{active.text.split('\n')[0] || 'គ្មានចំណងជើង'}</h1>
                {active.emotion && (
                  <div style={{ marginTop: 8, fontSize: 24 }}>
                    <span style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}>{active.emotion}</span>
                  </div>
                )}
              </div>
              <div style={S.nvActs}>
                <button style={S.icoBtn} onClick={() => togglePin(active.id)} title={active.pinned ? 'ផ្ដាច់ពីភ្ជាប់' : 'ភ្ជាប់'}>{active.pinned ? '📌' : '📍'}</button>
                <button style={S.icoBtn} onClick={() => startEditing(active)} title="កែ">✏️</button>
                <button style={S.icoBtn} onClick={() => handleDelete(active.id)} title="លុប">🗑️</button>
              </div>
            </div>
            {active.photo_file_id && <TelegramImage fileId={active.photo_file_id} alt={active.text.split('\n')[0]} onClick={() => handleImageClick(`/api/telegram-image/${encodeURIComponent(active.photo_file_id!)}`)} />}
            {active.photo_data && <ManualPhoto dataUrl={active.photo_data} alt={active.text.split('\n')[0]} onClick={() => handleImageClick(active.photo_data!)} />}
            <div style={S.nvBody}>{active.text.split('\n').slice(1).join('\n')}</div>
            <div style={S.wc}>{active.text.trim().split(/\s+/).filter(Boolean).length} ពាក្យ · {active.text.length} តួអក្សរ</div>
            <div style={S.stamp}><div style={S.stampIn}>✦</div></div>
          </div>
        ) : (
          <div style={S.emptyM}>ជ្រើសរើសកំណត់ត្រា ឬបង្កើតថ្មី</div>
        )}
      </main>

      {/* RIGHT PANEL */}
      {view === 'notes' ? (
        <aside 
          style={{ ...S.rp, transform: rightPanelOpen ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 0.3s' }}
          onMouseEnter={resetRightPanelTimer}
          onMouseLeave={resetRightPanelTimer}
        >
          <div style={S.rpHdr}>កំណត់ត្រាថ្ងៃនេះ</div>
          <div style={S.rpStat}>
            <div style={S.rpBig}>{notes.filter((n) => fmt(new Date(n.created_at)) === fmt(new Date())).length}</div>
            <div style={S.rpSml}>កំណត់ត្រា</div>
          </div>
          <div style={{ ...S.rpHdr, marginTop: 22 }}>តាមក្រុម</div>
          {TAGS.map((t) => {
            const cnt = notes.filter((n) => n.group_name === t.label).length;
            const pct = notes.length ? Math.round((cnt / notes.length) * 100) : 0;
            return (
              <div key={t.label} style={S.bar}>
                <div style={S.barL}><span style={{ color: t.color }}>●</span> {t.label}<span style={S.barC}>{cnt}</span></div>
                <div style={S.barTr}><div style={{ ...S.barFl, width: `${pct}%`, background: t.color }} /></div>
              </div>
            );
          })}
          <div style={{ ...S.rpHdr, marginTop: 22 }}>អារម្មណ៍</div>
          <div style={S.moods}>
            {MOODS.slice(0, 8).map((m) => (
              <button 
                key={m.emoji} 
                style={{ ...S.mood, fontSize: 20, padding: '6px 8px' }} 
                onClick={() => openQuickLogModal(`${m.emoji} ${m.label}`)}
                title={m.label}
              >
                <span style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}>{m.emoji}</span>
              </button>
            ))}
          </div>
          <div style={{ ...S.rpHdr, marginTop: 22 }}>Quick Log</div>
          <div style={S.qlogs}>
            {QUICK_LOGS.map((q) => <button key={q} style={S.qlog} onClick={() => openQuickLogModal(q)}>{q}</button>)}
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <button onClick={toggleTheme} style={{ ...S.qlog, flex: 1 }}>{theme === 'dark' ? '☀️' : '🌙'}</button>
            <button onClick={handleLogout} style={{ ...S.qlog, flex: 1 }}>🚪</button>
          </div>
        </aside>
      ) : (
        <aside 
          style={{ ...S.rp, transform: rightPanelOpen ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 0.3s' }}
          onMouseEnter={resetRightPanelTimer}
          onMouseLeave={resetRightPanelTimer}
        >
          <div style={S.rpHdr}>ស្ថិតិប្រតិទិន</div>
          <div style={S.rpStat}>
            <div style={S.rpBig}>{notes.length}</div>
            <div style={S.rpSml}>កំណត់ត្រាសរុប</div>
          </div>
          <div style={{ ...S.rpHdr, marginTop: 22 }}>សកម្មភាព</div>
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 12 }}>
            {Array.from({ length: 30 }).map((_, i) => {
              const daysAgo = 29 - i;
              const d = new Date();
              d.setDate(d.getDate() - daysAgo);
              const key = fmt(d);
              const cnt = notes.filter((n) => fmt(new Date(n.created_at)) === key).length;
              const op = cnt === 0 ? 0.07 : Math.min(0.2 + cnt * 0.25, 1);
              return (
                <div
                  key={key}
                  title={`${key}: ${cnt} កំណត់ត្រា`}
                  style={{ width: 12, height: 12, borderRadius: 2, background: `rgba(74,124,111,${op})`, cursor: 'pointer' }}
                />
              );
            })}
          </div>
          <div style={{ fontSize: 9, color: isDark ? '#6B8A80' : '#9A9488', marginBottom: 16 }}>30 ថ្ងៃចុងក្រោយ</div>
          
          <div style={{ ...S.rpHdr, marginTop: 12 }}>អារម្មណ៍ច្រើន</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {MOODS.map((m) => {
              const cnt = notes.filter((n) => n.emotion === m.emoji).length;
              if (cnt === 0) return null;
              return (
                <div key={m.emoji} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 16 }}>{m.emoji}</span>
                  <span style={{ fontSize: 9, color: isDark ? '#8AADA6' : '#6B6560', flex: 1 }}>{m.label}</span>
                  <span style={{ fontSize: 10, color: m.color, fontWeight: 500 }}>{cnt}</span>
                </div>
              );
            }).filter(Boolean).slice(0, 5)}
            {notes.filter((n) => n.emotion).length === 0 && (
              <div style={{ fontSize: 10, color: isDark ? '#4A6B62' : '#9A9488', fontStyle: 'italic' }}>មិនទាន់មានអារម្មណ៍</div>
            )}
          </div>
          
          <div style={{ ...S.rpHdr, marginTop: 22 }}>Quick Log</div>
          <div style={S.qlogs}>
            {QUICK_LOGS.slice(0, 6).map((q) => <button key={q} style={S.qlog} onClick={() => openQuickLogModal(q)}>{q}</button>)}
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <button onClick={toggleTheme} style={{ ...S.qlog, flex: 1 }}>{theme === 'dark' ? '☀️' : '🌙'}</button>
            <button onClick={handleLogout} style={{ ...S.qlog, flex: 1 }}>🚪</button>
          </div>
        </aside>
      )}

      {/* Floating + Button */}
      <button
        onClick={() => { setView('notes'); setComposing(true); setActiveId(null); resetForm(); }}
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: '#4A7C6F',
          color: '#fff',
          border: 'none',
          fontSize: 28,
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        +
      </button>

      {/* Right Panel Toggle Button - Hidden on mobile */}
      <button
        onClick={() => setRightPanelOpen(!rightPanelOpen)}
        style={{
          position: 'fixed',
          right: rightPanelOpen ? 216 : 16,
          top: 16,
          zIndex: 200,
          padding: 8,
          background: isDark ? '#1A2B26' : '#F5F0E6',
          color: isDark ? '#EDE8DF' : '#1C1810',
          border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6',
          borderRadius: 6,
          cursor: 'pointer',
          transition: 'right 0.3s',
          opacity: 0.6,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.6'; }}
      >
        {rightPanelOpen ? '›' : '‹'}
      </button>

      {/* Quick Log Modal */}
      {quickLogModal && quickLogModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: isDark ? 'rgba(13, 23, 20, 0.9)' : 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setQuickLogModal(null)}
        >
          <div
            style={{
              background: isDark ? '#1A2B26' : '#F5F0E6',
              borderRadius: 16,
              padding: 24,
              width: '100%',
              maxWidth: 360,
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              border: isDark ? '1px solid #2A3F38' : 'none',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <span style={{ fontSize: 48, fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}>
                {quickLogModal.emoji}
              </span>
              <h3 style={{ margin: '12px 0 4px', color: isDark ? '#EDE8DF' : '#1C1810', fontSize: 18 }}>{quickLogModal.title}</h3>
              <p style={{ color: isDark ? '#8AADA6' : '#6B6560', fontSize: 12 }}>បន្ថែមព័ត៌មានលម្អិត (ជម្រើស)</p>
            </div>
            <textarea
              value={quickLogDetails}
              onChange={(e) => setQuickLogDetails(e.target.value)}
              placeholder="សរសេរព័ត៌មានលម្អិត..."
              style={{
                width: '100%',
                minHeight: 80,
                padding: 12,
                border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6',
                borderRadius: 8,
                background: isDark ? '#0D1714' : '#FEFCF7',
                color: isDark ? '#EDE8DF' : '#1C1810',
                fontSize: 14,
                resize: 'vertical',
                marginBottom: 16,
              }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setQuickLogModal(null)}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  background: 'transparent',
                  border: isDark ? '1px solid #2A3F38' : '1px solid #C9C2B6',
                  borderRadius: 8,
                  color: isDark ? '#8AADA6' : '#6B6560',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                បោះបង់
              </button>
              <button
                onClick={submitQuickLog}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  background: '#4A7C6F',
                  border: 'none',
                  borderRadius: 8,
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                រក្សាទុក
              </button>
            </div>
          </div>
        </div>
      )}

      <ImageLightbox imageUrl={lightboxImage} isOpen={isLightboxOpen} onClose={closeLightbox} />
    </div>
  );
}

// ─── Calendar Styles ──────────────────────────────────────────────────────────
const getCalendarStyles = (isDark: boolean): Record<string, React.CSSProperties> => ({
  wrap: { display: 'flex', width: '100%', height: '100%', animation: 'fadeUp .25s ease', overflow: 'hidden' },
  gridCol: { width: 370, minWidth: 370, borderRight: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', padding: '36px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0, background: isDark ? '#111C18' : '#FEFCF7' },
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  navBtn: { background: 'transparent', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 6, width: 30, height: 30, fontSize: 18, color: '#4A7C6F', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  navCenter: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 },
  navMonth: { fontSize: 24, fontWeight: 700, color: isDark ? '#EDE8DF' : '#1C1810', lineHeight: 1 },
  navYear: { fontSize: 10, color: isDark ? '#6B8A80' : '#9A9488', letterSpacing: '.1em' },
  dayHdrRow: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 6 },
  dayHdr: { fontSize: 9, color: isDark ? '#6B8A80' : '#B0A898', textAlign: 'center', letterSpacing: '.08em', padding: '3px 0' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3, marginBottom: 20 },
  cell: { background: 'transparent', border: '1px solid transparent', borderRadius: 7, padding: '5px 3px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minHeight: 44, transition: 'all .12s', cursor: 'pointer' },
  cellSel: { background: '#4A7C6F', border: '1px solid #4A7C6F' },
  cellToday: { border: '1px solid #4A7C6F', background: isDark ? '#1A2B26' : '#4A7C6F14' },
  cellHas: { background: isDark ? '#1A2B26' : '#F0EBE0' },
  cellNum: { fontSize: 11, color: isDark ? '#D4CFC5' : '#3A3530', lineHeight: 1 },
  dotRow: { display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: '50%', display: 'inline-block' },
  legend: { display: 'flex', flexWrap: 'wrap', gap: '5px 12px', borderTop: isDark ? '1px solid #2A3F38' : '1px solid #E8E2D6', paddingTop: 14, marginBottom: 20 },
  legendItem: { display: 'flex', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: '50%' },
  legendText: { fontSize: 10, color: isDark ? '#8AADA6' : '#6B6560' },
  heat: { borderTop: isDark ? '1px solid #2A3F38' : '1px solid #E8E2D6', paddingTop: 14 },
  heatLabel: { fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase', color: isDark ? '#6B8A80' : '#B0A898', marginBottom: 8 },
  heatRow: { display: 'flex', gap: 3, flexWrap: 'wrap' },
  heatCell: { width: 13, height: 13, borderRadius: 3, cursor: 'pointer', transition: 'transform .1s' },
  detailCol: { flex: 1, padding: '36px 40px', overflowY: 'auto', background: isDark ? '#0D1714' : '#F5F0E6' },
  detailTop: { marginBottom: 26, borderBottom: isDark ? '2px solid #2A3F38' : '2px solid #E8E2D6', paddingBottom: 14 },
  detailDateStr: { fontSize: 24, fontWeight: 700, color: isDark ? '#EDE8DF' : '#1C1810', marginBottom: 4 },
  detailMeta: { fontSize: 11, color: isDark ? '#8AADA6' : '#9A9488', letterSpacing: '.04em' },
  emptyDay: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '55%', gap: 10 },
  emptyGlyph: { fontSize: 40, color: isDark ? '#2A3F38' : '#D8D2C6' },
  emptyMsg: { fontStyle: 'italic', fontSize: 15, color: isDark ? '#6B8A80' : '#B0A898' },
  emptySub: { fontSize: 10, color: isDark ? '#4A6B62' : '#C9C2B6' },
  cards: { display: 'flex', flexDirection: 'column', gap: 14 },
  card: { background: isDark ? '#1A2B26' : '#FEFCF7', border: isDark ? '1px solid #2A3F38' : '1px solid #E8E2D6', borderRadius: 10, padding: '14px 18px 18px', position: 'relative', overflow: 'hidden', animation: 'cIn .3s ease both', boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.2)' : '0 2px 8px rgba(0,0,0,0.04)', cursor: 'pointer' },
  cardLines: { position: 'absolute', inset: 0, pointerEvents: 'none' },
  cardLine: { position: 'absolute', left: 0, right: 0, height: 1, background: isDark ? '#2A3F38' : '#F0EBE4' },
  cardHead: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, position: 'relative', zIndex: 1 },
  cardTag: { fontSize: 10, letterSpacing: '.05em', fontWeight: 500 },
  cardPin: { fontSize: 10 },
  cardTime: { fontSize: 10, color: isDark ? '#6B8A80' : '#B0A898', marginLeft: 'auto' },
  cardTitle: { fontSize: 15, fontWeight: 700, color: isDark ? '#EDE8DF' : '#1C1810', marginBottom: 5, position: 'relative', zIndex: 1 },
  cardBody: { fontSize: 13, lineHeight: 1.75, color: isDark ? '#D4CFC5' : '#4A4540', position: 'relative', zIndex: 1 },
  cardWc: { fontSize: 9, color: isDark ? '#6B8A80' : '#C9C2B6', marginTop: 8, position: 'relative', zIndex: 1 },
});

// Static C for backward compatibility
const C = getCalendarStyles(false);

// ─── Theme-aware App Styles ───────────────────────────────────────────────────
const getThemeStyles = (isDark: boolean): Record<string, React.CSSProperties> => ({
  shell: { display: 'flex', height: '100vh', width: '100vw', background: isDark ? '#0D1714' : '#F5F0E6', color: isDark ? '#EDE8DF' : '#1C1810', position: 'relative', overflow: 'hidden', transition: 'all 0.3s' },
  grain: { position: 'fixed', inset: 0, backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`, pointerEvents: 'none', zIndex: 100, opacity: isDark ? 0.3 : 0.55 },
  sidebar: { position: 'fixed', left: 0, top: 0, bottom: 0, width: 265, minWidth: 265, background: isDark ? '#111C18' : '#FEFCF7', borderRight: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', display: 'flex', flexDirection: 'column', overflow: 'hidden', transition: 'all 0.3s', zIndex: 50 },
  sTop: { padding: '26px 22px 18px', borderBottom: isDark ? '1px solid #2A3F38' : '1px solid #E8E2D6', background: isDark ? '#0D1714' : '#F5F0E6' },
  logo: { fontSize: 11, letterSpacing: '.25em', color: '#4A7C6F', marginBottom: 14, fontWeight: 500 },
  clock: { fontSize: 36, fontWeight: 400, color: isDark ? '#EDE8DF' : '#1C1810', lineHeight: 1, marginBottom: 4 },
  dateL: { fontSize: 10, color: isDark ? '#6B8A80' : '#9A9488', letterSpacing: '.05em', marginBottom: 5 },
  greet: { fontStyle: 'italic', fontSize: 13, color: isDark ? '#A8C4BC' : '#4A7C6F' },
  tabs: { display: 'flex', borderBottom: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', padding: '8px 10px' },
  tab: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, background: 'transparent', border: '1px solid transparent', borderRadius: 6, padding: '7px 4px', fontSize: 11, color: isDark ? '#5A7A72' : '#6B6560', letterSpacing: '.05em', transition: 'all .15s', cursor: 'pointer' },
  tabActive: { background: isDark ? '#1A2B26' : '#EDE8DF', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', color: isDark ? '#A8C4BC' : '#4A7C6F' },
  tabIcon: { fontSize: 13, lineHeight: 1 },
  searchBox: { display: 'flex', alignItems: 'center', margin: '12px 12px 0', background: isDark ? '#1A2B26' : '#F5F0E6', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 7, padding: '7px 11px', gap: 7 },
  searchIco: { color: '#4A7C6F', fontSize: 17 },
  searchIn: { background: 'none', border: 'none', outline: 'none', color: isDark ? '#EDE8DF' : '#1C1810', fontSize: 11, flex: 1, width: '100%' },
  tagRow: { display: 'flex', flexWrap: 'wrap', gap: 5, padding: '9px 12px', borderBottom: isDark ? '1px solid #1E2E29' : '1px solid #E8E2D6' },
  chip: { display: 'flex', alignItems: 'center', gap: 4, background: 'transparent', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 20, padding: '2px 8px', fontSize: 10, color: isDark ? '#8AADA6' : '#6B6560', letterSpacing: '.04em', cursor: 'pointer', transition: 'all .12s' },
  chipOn: { background: '#4A7C6F', color: '#fff', borderColor: '#4A7C6F' },
  dot: { width: 6, height: 6, borderRadius: '50%', display: 'inline-block' },
  list: { flex: 1, overflowY: 'auto', padding: '4px 0' },
  grpLabel: { fontSize: 9, color: '#4A7C6F', letterSpacing: '.15em', textTransform: 'uppercase', padding: '9px 16px 3px' },
  item: { display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderLeft: '3px solid transparent', padding: '8px 16px', cursor: 'pointer', transition: 'all .12s' },
  itemOn: { background: isDark ? '#1A2B26' : '#EDE8DF', borderLeft: '3px solid #4A7C6F' },
  itemTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  itemTag: { fontSize: 9, letterSpacing: '.04em' },
  itemTime: { fontSize: 9, color: isDark ? '#4A6B62' : '#9A9488' },
  itemTitle: { fontSize: 12, color: isDark ? '#D4CFC5' : '#2A2520', fontWeight: 500, marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  itemSnip: { fontSize: 9, color: isDark ? '#4A6B62' : '#9A9488', lineHeight: 1.4 },
  emptyL: { fontStyle: 'italic', color: isDark ? '#4A6B62' : '#9A9488', fontSize: 12, padding: '20px 16px' },
  calSide: { flex: 1, padding: '16px 14px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 },
  calStat: { display: 'flex', flexDirection: 'column', alignItems: 'center', background: isDark ? '#1A2B26' : '#EDE8DF', borderRadius: 9, padding: '12px' },
  calBig: { fontSize: 38, color: isDark ? '#EDE8DF' : '#1C1810', lineHeight: 1 },
  calSml: { fontSize: 9, color: '#4A7C6F', marginTop: 2, letterSpacing: '.06em' },
  calBreak: { display: 'flex', flexDirection: 'column', gap: 7, marginTop: 4 },
  calTagR: { display: 'flex', alignItems: 'center', gap: 7 },
  calTagN: { fontSize: 10, color: isDark ? '#8AADA6' : '#6B6560', flex: 1 },
  calTagC: { fontSize: 10, color: isDark ? '#4A6B62' : '#9A9488' },
  addBtn: { margin: '8px 12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, background: '#4A7C6F', border: 'none', borderRadius: 7, padding: '10px', color: '#fff', fontSize: 11, letterSpacing: '.08em', cursor: 'pointer' },
  addIco: { fontSize: 16, lineHeight: 1, fontWeight: 300 },
  main: { flex: 1, overflow: 'hidden', display: 'flex', background: isDark ? '#0D1714' : '#F5F0E6', position: 'relative', transition: 'all 0.3s' },
  noteView: { flex: 1, padding: '48px 56px', overflowY: 'auto', position: 'relative', animation: 'fadeUp .25s ease' },
  ruled: { position: 'absolute', inset: 0, pointerEvents: 'none' },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, background: isDark ? '#1A2B26' : '#E8E2D6' },
  nvHdr: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 26, position: 'relative', zIndex: 1 },
  nvMeta: { display: 'flex', gap: 14, alignItems: 'center', marginBottom: 9 },
  nvTag: { fontSize: 11, letterSpacing: '.05em', fontWeight: 500 },
  nvTime: { fontSize: 10, color: isDark ? '#9A9488' : '#6B6560' },
  nvTitle: { fontSize: 34, fontWeight: 700, color: isDark ? '#EDE8DF' : '#1C1810', lineHeight: 1.2, maxWidth: 540 },
  nvActs: { display: 'flex', gap: 7 },
  icoBtn: { background: 'transparent', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 6, padding: '5px 9px', fontSize: 13, cursor: 'pointer', color: isDark ? '#EDE8DF' : '#1C1810' },
  nvBody: { fontSize: 16, lineHeight: 2.0, color: isDark ? '#D4CFC5' : '#2A2520', maxWidth: 580, position: 'relative', zIndex: 1, marginTop: 6 },
  wc: { fontSize: 10, color: isDark ? '#9A9488' : '#6B6560', marginTop: 36, position: 'relative', zIndex: 1 },
  stamp: { position: 'absolute', bottom: 44, right: 52, width: 52, height: 52, border: isDark ? '2px solid #2A3F38' : '2px solid #C9C2B6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.28, transform: 'rotate(-12deg)' },
  stampIn: { fontSize: 22, color: isDark ? '#4A7C6F' : '#8A7F72' },
  editor: { flex: 1, padding: '48px 56px', display: 'flex', flexDirection: 'column', animation: 'fadeUp .2s ease' },
  edMeta: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 },
  edTime: { fontSize: 10, color: isDark ? '#9A9488' : '#6B6560' },
  edSel: { fontSize: 10, background: isDark ? '#1A2B26' : '#EDE8DF', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 6, padding: '3px 7px', color: isDark ? '#EDE8DF' : '#1C1810' },
  edTitle: { fontSize: 32, fontWeight: 700, color: isDark ? '#EDE8DF' : '#1C1810', background: 'none', border: 'none', outline: 'none', borderBottom: isDark ? '2px solid #2A3F38' : '2px solid #D8D2C6', paddingBottom: 10, marginBottom: 22, width: '100%' },
  edBody: { fontSize: 16, lineHeight: 2.0, color: isDark ? '#D4CFC5' : '#2A2520', background: 'none', border: 'none', outline: 'none', flex: 1, width: '100%', maxWidth: 580 },
  edActs: { display: 'flex', gap: 10, marginTop: 20 },
  cancelBtn: { background: 'transparent', border: isDark ? '1px solid #2A3F38' : '1px solid #C9C2B6', borderRadius: 7, padding: '9px 22px', fontSize: 11, color: isDark ? '#9A9488' : '#6B6560', cursor: 'pointer' },
  saveBtn: { background: isDark ? '#4A7C6F' : '#1A2B26', border: 'none', borderRadius: 7, padding: '9px 26px', fontSize: 11, color: '#fff', letterSpacing: '.08em', cursor: 'pointer' },
  emptyM: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontStyle: 'italic', color: isDark ? '#9A9488' : '#6B6560', fontSize: 14 },
  rp: { position: 'fixed', right: 0, top: 0, bottom: 0, width: 200, minWidth: 200, background: isDark ? '#111C18' : '#F0EBE0', borderLeft: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', padding: '26px 18px', display: 'flex', flexDirection: 'column', gap: 7, overflowY: 'auto', zIndex: 50 },
  rpHdr: { fontSize: 9, letterSpacing: '.18em', textTransform: 'uppercase', color: isDark ? '#9A9488' : '#6B6560', marginBottom: 10 },
  rpStat: { background: '#1A2B26', borderRadius: 9, padding: '14px', marginBottom: 2, textAlign: 'center' },
  rpBig: { fontSize: 40, color: '#EDE8DF', lineHeight: 1 },
  rpSml: { fontSize: 9, color: '#4A7C6F', marginTop: 2, letterSpacing: '.04em' },
  bar: { marginBottom: 8 },
  barL: { fontSize: 9, color: isDark ? '#8AADA6' : '#5A5550', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 },
  barC: { marginLeft: 'auto', color: isDark ? '#9A9488' : '#6B6560' },
  barTr: { height: 3, background: isDark ? '#2A3F38' : '#D8D2C6', borderRadius: 2, overflow: 'hidden' },
  barFl: { height: '100%', borderRadius: 2, transition: 'width .6s ease' },
  moods: { display: 'flex', gap: 5, flexWrap: 'wrap' },
  mood: { background: isDark ? '#1A2B26' : '#EDE8DF', border: isDark ? '1px solid #2A3F38' : '1px solid #D8D2C6', borderRadius: 7, padding: '7px', fontSize: 16, cursor: 'pointer' },
  qlogs: { display: 'flex', flexWrap: 'wrap', gap: 5 },
  qlog: { background: 'transparent', border: isDark ? '1px solid #2A3F38' : '1px solid #C9C2B6', borderRadius: 20, padding: '3px 9px', fontSize: 9, color: isDark ? '#9A9488' : '#6B6560', cursor: 'pointer' },
});

// For backward compatibility - export static S using light theme as default
const S = getThemeStyles(false);
