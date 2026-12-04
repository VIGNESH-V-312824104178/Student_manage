import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Mathematics',
  'Physics',
  'Biology',
  'Economics',
  'Psychology',
];

const STATUSES = ['Active', 'Inactive', 'Graduated', 'Suspended'];

const EMPTY_FORM = {
  student_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  department: 'Computer Science',
  year_of_study: 1,
  gpa: '',
  status: 'Active',
  enrollment_date: new Date().toISOString().slice(0, 10),
};

export default function StudentModal({ isOpen, student, onClose, onSave, submitting }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (student) {
      setForm({
        student_id: student.student_id || '',
        first_name: student.first_name || '',
        last_name: student.last_name || '',
        email: student.email || '',
        phone: student.phone || '',
        department: student.department || 'Computer Science',
        year_of_study: student.year_of_study ?? 1,
        gpa: student.gpa !== null && student.gpa !== undefined ? String(student.gpa) : '',
        status: student.status || 'Active',
        enrollment_date: student.enrollment_date ? student.enrollment_date.slice(0, 10) : '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        enrollment_date: new Date().toISOString().slice(0, 10),
      });
    }
    setError('');
  }, [student, isOpen]);

  if (!isOpen) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.student_id.trim() || !form.first_name.trim() || !form.last_name.trim() || !form.email.trim()) {
      setError('Please fill in Student ID, First Name, Last Name, and Email.');
      return;
    }

    if (form.gpa !== '' && (Number.isNaN(Number(form.gpa)) || Number(form.gpa) < 0 || Number(form.gpa) > 4)) {
      setError('GPA must be between 0.00 and 4.00.');
      return;
    }

    try {
      await onSave({
        ...form,
        year_of_study: Number(form.year_of_study),
        gpa: form.gpa === '' ? null : Number(form.gpa),
      });
    } catch (err) {
      setError(err.message || 'Failed to save student.');
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="student-modal-title">{student ? 'Edit Student' : 'Add New Student'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Student ID *</span>
              <input
                name="student_id"
                value={form.student_id}
                onChange={handleChange}
                placeholder="e.g. STU-2026-001"
                required
              />
            </label>

            <label className="field">
              <span>Enrollment Date *</span>
              <input
                type="date"
                name="enrollment_date"
                value={form.enrollment_date}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>First Name *</span>
              <input
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                placeholder="Jane"
                required
              />
            </label>

            <label className="field">
              <span>Last Name *</span>
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                placeholder="Doe"
                required
              />
            </label>

            <label className="field">
              <span>Email *</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="jane.doe@university.edu"
                required
              />
            </label>

            <label className="field">
              <span>Phone</span>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+1 555-0100"
              />
            </label>

            <label className="field">
              <span>Department *</span>
              <input
                name="department"
                list="department-options"
                value={form.department}
                onChange={handleChange}
                required
              />
              <datalist id="department-options">
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept} />
                ))}
              </datalist>
            </label>

            <label className="field">
              <span>Year of Study *</span>
              <select name="year_of_study" value={form.year_of_study} onChange={handleChange}>
                {[1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>GPA (0.00 - 4.00)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                name="gpa"
                value={form.gpa}
                onChange={handleChange}
                placeholder="3.75"
              />
            </label>

            <label className="field">
              <span>Status *</span>
              <select name="status" value={form.status} onChange={handleChange}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : student ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
