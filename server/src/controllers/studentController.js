import { getPool } from '../config/db.js';

const VALID_STATUSES = ['Active', 'Inactive', 'Graduated', 'Suspended'];
const SORTABLE_COLUMNS = {
  id: 'id',
  student_id: 'student_id',
  first_name: 'first_name',
  last_name: 'last_name',
  email: 'email',
  department: 'department',
  year_of_study: 'year_of_study',
  gpa: 'gpa',
  status: 'status',
  enrollment_date: 'enrollment_date',
  created_at: 'created_at',
};

function validateStudentPayload(body, isUpdate = false) {
  const errors = [];

  const student_id = typeof body.student_id === 'string' ? body.student_id.trim() : '';
  const first_name = typeof body.first_name === 'string' ? body.first_name.trim() : '';
  const last_name = typeof body.last_name === 'string' ? body.last_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const department = typeof body.department === 'string' ? body.department.trim() : '';
  const status = body.status ? String(body.status).trim() : 'Active';
  const enrollment_date = typeof body.enrollment_date === 'string' ? body.enrollment_date.trim().slice(0, 10) : '';

  const yearRaw = body.year_of_study ?? 1;
  const year_of_study = Number(yearRaw);

  let gpa = null;
  if (body.gpa !== undefined && body.gpa !== null && body.gpa !== '') {
    gpa = Number(body.gpa);
    if (Number.isNaN(gpa) || gpa < 0 || gpa > 4.0) {
      errors.push('GPA must be a number between 0.00 and 4.00.');
    } else {
      gpa = Number(gpa.toFixed(2));
    }
  }

  if (!student_id) errors.push('Student ID is required.');
  if (!first_name) errors.push('First name is required.');
  if (!last_name) errors.push('Last name is required.');

  if (!email) {
    errors.push('Email is required.');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Email format is invalid.');
  }

  if (!department) errors.push('Department is required.');

  if (!Number.isInteger(year_of_study) || year_of_study < 1 || year_of_study > 6) {
    errors.push('Year of study must be an integer between 1 and 6.');
  }

  if (!VALID_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  if (!enrollment_date || !/^\d{4}-\d{2}-\d{2}$/.test(enrollment_date)) {
    errors.push('Enrollment date must be in YYYY-MM-DD format.');
  }

  return {
    errors,
    data: {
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
    },
    isUpdate,
  };
}

export async function listStudents(req, res, next) {
  try {
    const db = getPool();
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const sortBy = SORTABLE_COLUMNS[req.query.sortBy] || 'created_at';
    const sortOrder = String(req.query.sortOrder).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (q) {
      const like = `%${q}%`;
      conditions.push(
        '(student_id LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR department LIKE ?)'
      );
      params.push(like, like, like, like, like);
    }

    if (department) {
      conditions.push('department = ?');
      params.push(department);
    }

    if (status && VALID_STATUSES.includes(status)) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM students ${whereClause}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await db.query(
      `SELECT id, student_id, first_name, last_name, email, phone, department, year_of_study, gpa, status, DATE_FORMAT(enrollment_date, '%Y-%m-%d') AS enrollment_date, created_at, updated_at
       FROM students
       ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      data: rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getStats(req, res, next) {
  try {
    const db = getPool();
    const [summaryRows] = await db.query(`
      SELECT
        COUNT(*) AS total_students,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_students,
        SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END) AS graduated_students,
        ROUND(AVG(gpa), 2) AS average_gpa
      FROM students
    `);

    const [deptRows] = await db.query(`
      SELECT department, COUNT(*) AS count
      FROM students
      GROUP BY department
      ORDER BY count DESC, department ASC
    `);

    const summary = summaryRows[0] || {};
    res.json({
      totalStudents: Number(summary.total_students || 0),
      activeStudents: Number(summary.active_students || 0),
      graduatedStudents: Number(summary.graduated_students || 0),
      averageGpa: summary.average_gpa !== null && summary.average_gpa !== undefined ? Number(summary.average_gpa) : null,
      departments: deptRows.map((d) => ({ department: d.department, count: Number(d.count) })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const db = getPool();
    const [rows] = await db.query(
      `SELECT id, student_id, first_name, last_name, email, phone, department, year_of_study, gpa, status, DATE_FORMAT(enrollment_date, '%Y-%m-%d') AS enrollment_date, created_at, updated_at
       FROM students WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req, res, next) {
  try {
    const { errors, data } = validateStudentPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(' '), errors });
    }

    const db = getPool();
    const [result] = await db.query(
      `INSERT INTO students (student_id, first_name, last_name, email, phone, department, year_of_study, gpa, status, enrollment_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.student_id,
        data.first_name,
        data.last_name,
        data.email,
        data.phone,
        data.department,
        data.year_of_study,
        data.gpa,
        data.status,
        data.enrollment_date,
      ]
    );

    const [rows] = await db.query(
      `SELECT id, student_id, first_name, last_name, email, phone, department, year_of_study, gpa, status, DATE_FORMAT(enrollment_date, '%Y-%m-%d') AS enrollment_date, created_at, updated_at
       FROM students WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'A student with this Student ID or Email already exists.',
      });
    }
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const { errors, data } = validateStudentPayload(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(' '), errors });
    }

    const db = getPool();
    const [result] = await db.query(
      `UPDATE students
       SET student_id = ?, first_name = ?, last_name = ?, email = ?, phone = ?, department = ?, year_of_study = ?, gpa = ?, status = ?, enrollment_date = ?
       WHERE id = ?`,
      [
        data.student_id,
        data.first_name,
        data.last_name,
        data.email,
        data.phone,
        data.department,
        data.year_of_study,
        data.gpa,
        data.status,
        data.enrollment_date,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    const [rows] = await db.query(
      `SELECT id, student_id, first_name, last_name, email, phone, department, year_of_study, gpa, status, DATE_FORMAT(enrollment_date, '%Y-%m-%d') AS enrollment_date, created_at, updated_at
       FROM students WHERE id = ?`,
      [id]
    );

    res.json({ data: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'A student with this Student ID or Email already exists.',
      });
    }
    next(err);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    const db = getPool();
    const [result] = await db.query('DELETE FROM students WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    res.json({ message: 'Student deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
