/**
 * Seed categories and departments only — no demo users.
 * Run: npm run seed
 */
import 'dotenv/config';
import { getDb, nowIso } from './db/database.js';

const categories = [
  { id: 'cat_workshop', name: 'Workshop', slug: 'workshop', icon: '🔧', color: '#6366f1', sort_order: 1, description: 'Hands-on sessions where participants build skills through guided exercises and collaborative projects.' },
  { id: 'cat_hackathon', name: 'Hackathon', slug: 'hackathon', icon: '💻', color: '#8b5cf6', sort_order: 2, description: 'Intensive coding competitions with mentorship, team formation, and prizes for innovative solutions.' },
  { id: 'cat_career', name: 'Career Fair', slug: 'career', icon: '💼', color: '#0ea5e9', sort_order: 3, description: 'Recruiting events connecting students with employers, internships, and graduate opportunities.' },
  { id: 'cat_sports', name: 'Sports', slug: 'sports', icon: '⚽', color: '#22c55e', sort_order: 4, description: 'Athletic competitions, intramurals, and varsity games that bring the campus community together.' },
  { id: 'cat_cultural', name: 'Cultural', slug: 'cultural', icon: '🎭', color: '#f59e0b', sort_order: 5, description: 'Performances, festivals, and celebrations showcasing the diversity of our student body.' },
  { id: 'cat_seminar', name: 'Seminar', slug: 'seminar', icon: '📚', color: '#ec4899', sort_order: 6, description: 'Talks, panels, and research presentations led by faculty, alumni, and industry experts.' },
];

const departments = [
  { id: 'dept_cs', name: 'Computer Science', code: 'CS', description: 'Software engineering, algorithms, artificial intelligence, and computing theory.' },
  { id: 'dept_eng', name: 'Engineering', code: 'ENG', description: 'Cross-disciplinary engineering programs spanning design, systems, and applied sciences.' },
  { id: 'dept_ee', name: 'Electrical Engineering', code: 'EE', description: 'Circuits, signal processing, embedded systems, and power engineering.' },
  { id: 'dept_me', name: 'Mechanical Engineering', code: 'ME', description: 'Mechanical design, thermodynamics, robotics, and manufacturing.' },
  { id: 'dept_bus', name: 'Business Administration', code: 'BUS', description: 'Management, finance, marketing, and entrepreneurship for future business leaders.' },
  { id: 'dept_ds', name: 'Data Science', code: 'DS', description: 'Machine learning, data mining, and analytics at scale.' },
  { id: 'dept_it', name: 'Information Technology', code: 'IT', description: 'Networks, cybersecurity, cloud infrastructure, and enterprise systems.' },
  { id: 'dept_sci', name: 'Science', code: 'SCI', description: 'Foundational sciences supporting research across the university.' },
  { id: 'dept_arts', name: 'Arts & Humanities', code: 'ART', description: 'Literature, philosophy, languages, and interdisciplinary humanities.' },
];

const ts = nowIso();

export function seedIfEmpty() {
  const db = getDb();
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  if (catCount > 0) return false;

  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO categories (id, name, slug, icon, color, sort_order, is_active, description)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const insertDept = db.prepare(`
    INSERT OR IGNORE INTO departments (id, name, code, campus_id, is_active, description, created_at)
    VALUES (?, ?, ?, 'main', 1, ?, ?)
  `);

  for (const c of categories) {
    insertCat.run(c.id, c.name, c.slug, c.icon, c.color, c.sort_order, c.description);
  }
  for (const d of departments) {
    insertDept.run(d.id, d.name, d.code, d.description, ts);
  }
  return true;
}

// CLI: npm run seed
if (process.argv[1]?.endsWith('seed.js')) {
  seedIfEmpty();
  console.log(`Seeded ${categories.length} categories and ${departments.length} departments.`);
  console.log('Users must register via POST /api/auth/register — first user becomes admin.');
}
