import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setPool } from '../src/config/db.js';

function createMockPool() {
  let nextId = 1;
  let rows = [];

  return {
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized === 'SELECT 1') {
        return [[{ 1: 1 }]];
      }

      if (normalized.startsWith('INSERT INTO students')) {
        const [
          student_id,
          first_name,
          last_name,
          email,
          phone,
          department,
          year_of_study,
          gpa,
          status,
          enrollment_date,
        ] = params;

        const duplicate = rows.find(
          (r) => r.student_id === student_id || r.email === email
        );
        if (duplicate) {
          const err = new Error('Duplicate entry');
          err.code = 'ER_DUP_ENTRY';
          throw err;
        }

        const record = {
          id: nextId++,
          student_id,
          first_name,
          last_name,
          email,
          phone,
          department,
          year_of_study,
          gpa,
          status,
          enrollment_date,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        rows.push(record);
        return [{ insertId: record.id }];
      }

      if (normalized.startsWith('DELETE FROM students WHERE id = ?')) {
        const id = Number(params[0]);
        const before = rows.length;
        rows = rows.filter((r) => r.id !== id);
        return [{ affectedRows: before - rows.length }];
      }

      if (normalized.startsWith('SELECT') && normalized.includes('FROM students WHERE id = ?')) {
        const id = Number(params[0]);
        const found = rows.filter((r) => r.id === id);
        return [found];
      }

      if (normalized.startsWith('UPDATE students')) {
        const [
          student_id,
          first_name,
          last_name,
          email,
          phone,
          department,
          year_of_study,
          gpa,
          status,
          enrollment_date,
          id,
        ] = params;

        const idx = rows.findIndex((r) => r.id === Number(id));
        if (idx === -1) {
          return [{ affectedRows: 0 }];
        }

        const duplicate = rows.find(
          (r) => r.id !== Number(id) && (r.student_id === student_id || r.email === email)
        );
        if (duplicate) {
          const err = new Error('Duplicate entry');
          err.code = 'ER_DUP_ENTRY';
          throw err;
        }

        rows[idx] = {
          ...rows[idx],
          student_id,
          first_name,
          last_name,
          email,
          phone,
          department,
          year_of_study,
          gpa,
          status,
          enrollment_date,
          updated_at: new Date().toISOString(),
        };
        return [{ affectedRows: 1 }];
      }

      if (normalized.includes('AS total_students')) {
        const gpas = rows.filter((r) => r.gpa !== null).map((r) => Number(r.gpa));
        const avg = gpas.length ? Number((gpas.reduce((a, b) => a + b, 0) / gpas.length).toFixed(2)) : null;
        return [[
          {
            total_students: rows.length,
            active_students: rows.filter((r) => r.status === 'Active').length,
            graduated_students: rows.filter((r) => r.status === 'Graduated').length,
            average_gpa: avg,
          },
        ]];
      }

      if (normalized.includes('GROUP BY department')) {
        const counts = new Map();
        for (const r of rows) {
          counts.set(r.department, (counts.get(r.department) || 0) + 1);
        }
        return [
          Array.from(counts.entries()).map(([department, count]) => ({ department, count })),
        ];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS total FROM students')) {
        const filtered = applyFilters(rows, normalized, params);
        return [[{ total: filtered.length }]];
      }

      if (normalized.includes('FROM students') && normalized.includes('LIMIT ? OFFSET ?')) {
        const limit = Number(params[params.length - 2]);
        const offset = Number(params[params.length - 1]);
        const filterParams = params.slice(0, -2);
        const filtered = applyFilters(rows, normalized, filterParams);
        return [filtered.slice(offset, offset + limit)];
      }

      throw new Error(`Unhandled SQL in mock: ${normalized}`);
    },
  };
}

function applyFilters(rows, normalized, params) {
  let result = [...rows];
  let idx = 0;

  if (normalized.includes('student_id LIKE ?')) {
    const q = params[idx].replace(/%/g, '').toLowerCase();
    idx += 5;
    result = result.filter(
      (r) =>
        r.student_id.toLowerCase().includes(q) ||
        r.first_name.toLowerCase().includes(q) ||
        r.last_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
    );
  }

  if (normalized.includes('department = ?')) {
    const dept = params[idx++];
    result = result.filter((r) => r.department === dept);
  }

  if (normalized.includes('status = ?')) {
    const status = params[idx++];
    result = result.filter((r) => r.status === status);
  }

  return result;
}

describe('Student Management API', () => {
  beforeEach(() => {
    setPool(createMockPool());
  });

  const sampleStudent = {
    student_id: 'STU-2026-001',
    first_name: 'Alice',
    last_name: 'Johnson',
    email: 'alice.johnson@university.edu',
    phone: '555-0101',
    department: 'Computer Science',
    year_of_study: 2,
    gpa: 3.85,
    status: 'Active',
    enrollment_date: '2025-09-01',
  };

  it('reports healthy database connection on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  it('creates, reads, searches, updates, and deletes a student', async () => {
    // Create
    const createRes = await request(app).post('/api/students').send(sampleStudent);
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.student_id).toBe('STU-2026-001');
    const createdId = createRes.body.data.id;

    // Duplicate check
    const dupRes = await request(app).post('/api/students').send(sampleStudent);
    expect(dupRes.status).toBe(409);

    // Search
    const searchRes = await request(app).get('/api/students?q=Alice');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.pagination.total).toBe(1);

    // Search miss
    const missRes = await request(app).get('/api/students?q=Nonexistent');
    expect(missRes.status).toBe(200);
    expect(missRes.body.data).toHaveLength(0);

    // Stats
    const statsRes = await request(app).get('/api/students/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalStudents).toBe(1);
    expect(statsRes.body.activeStudents).toBe(1);
    expect(statsRes.body.averageGpa).toBe(3.85);

    // Get by ID
    const getRes = await request(app).get(`/api/students/${createdId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.email).toBe('alice.johnson@university.edu');

    // Update
    const updateRes = await request(app)
      .put(`/api/students/${createdId}`)
      .send({ ...sampleStudent, status: 'Graduated', gpa: 3.92 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.status).toBe('Graduated');
    expect(updateRes.body.data.gpa).toBe(3.92);

    // Delete
    const deleteRes = await request(app).delete(`/api/students/${createdId}`);
    expect(deleteRes.status).toBe(200);

    // Confirm deleted
    const afterDelete = await request(app).get(`/api/students/${createdId}`);
    expect(afterDelete.status).toBe(404);
  });

  it('rejects invalid student payloads with 400', async () => {
    const res = await request(app).post('/api/students').send({
      student_id: '',
      email: 'not-an-email',
      gpa: 4.9,
    });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});
