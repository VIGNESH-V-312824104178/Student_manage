import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  GraduationCap,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  Award,
} from 'lucide-react';
import {
  createStudent,
  deleteStudent,
  fetchHealth,
  fetchStats,
  fetchStudents,
  updateStudent,
} from './api/students';
import StudentModal from './components/StudentModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';

const STATUS_OPTIONS = ['Active', 'Inactive', 'Graduated', 'Suspended'];
const SORT_OPTIONS = [
  { label: 'Newest First', sortBy: 'created_at', sortOrder: 'desc' },
  { label: 'Name (A-Z)', sortBy: 'last_name', sortOrder: 'asc' },
  { label: 'Student ID (A-Z)', sortBy: 'student_id', sortOrder: 'asc' },
  { label: 'GPA (High-Low)', sortBy: 'gpa', sortOrder: 'desc' },
  { label: 'Enrollment Date (Newest)', sortBy: 'enrollment_date', sortOrder: 'desc' },
];

export default function App() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeStudents: 0,
    graduatedStudents: 0,
    averageGpa: null,
    departments: [],
  });
  const [dbStatus, setDbStatus] = useState('checking');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingStudent, setDeletingStudent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const currentSort = SORT_OPTIONS[sortIndex] || SORT_OPTIONS[0];

    try {
      const [healthRes, statsRes, listRes] = await Promise.all([
        fetchHealth().catch(() => ({ database: 'disconnected' })),
        fetchStats(),
        fetchStudents({
          q: debouncedQuery,
          department: departmentFilter,
          status: statusFilter,
          sortBy: currentSort.sortBy,
          sortOrder: currentSort.sortOrder,
          page,
          limit: 10,
        }),
      ]);

      setDbStatus(healthRes.database === 'connected' ? 'connected' : 'disconnected');
      setStats(statsRes);
      setStudents(listRes.data || []);
      setPagination(listRes.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setDbStatus('disconnected');
      setError(err.message || 'Unable to reach the backend API.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, departmentFilter, statusFilter, sortIndex, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setEditingStudent(null);
    setModalOpen(true);
  }

  function openEditModal(student) {
    setEditingStudent(student);
    setModalOpen(true);
  }

  async function handleSaveStudent(payload) {
    setSubmitting(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
        showToast(`Updated ${payload.first_name} ${payload.last_name}.`);
      } else {
        await createStudent(payload);
        showToast(`Added ${payload.first_name} ${payload.last_name}.`);
      }
      setModalOpen(false);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingStudent) return;
    setDeleting(true);
    try {
      await deleteStudent(deletingStudent.id);
      showToast(`Deleted ${deletingStudent.first_name} ${deletingStudent.last_name}.`);
      setDeletingStudent(null);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to delete student.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <GraduationCap size={24} />
            </div>
            <div>
              <h1>Student Management System</h1>
              <p>React + Express + MySQL / TiDB Cloud</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className={`db-pill db-${dbStatus}`}>
              <Database size={14} />
              {dbStatus === 'connected'
                ? 'DB Connected'
                : dbStatus === 'checking'
                  ? 'Checking DB...'
                  : 'DB Disconnected'}
            </span>
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={18} />
              Add Student
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {toast && (
          <div className={`toast toast-${toast.type}`} role="status">
            {toast.message}
          </div>
        )}

        <section className="stats-grid" aria-label="Student statistics">
          <div className="stat-card">
            <div className="stat-icon stat-indigo">
              <Users size={20} />
            </div>
            <div>
              <span className="stat-label">Total Students</span>
              <strong className="stat-value">{stats.totalStudents}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-emerald">
              <UserCheck size={20} />
            </div>
            <div>
              <span className="stat-label">Active Students</span>
              <strong className="stat-value">{stats.activeStudents}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-sky">
              <GraduationCap size={20} />
            </div>
            <div>
              <span className="stat-label">Graduated</span>
              <strong className="stat-value">{stats.graduatedStudents}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-amber">
              <Award size={20} />
            </div>
            <div>
              <span className="stat-label">Average GPA</span>
              <strong className="stat-value">
                {stats.averageGpa !== null ? Number(stats.averageGpa).toFixed(2) : '—'}
              </strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="toolbar">
            <div className="search-box">
              <Search size={18} className="search-icon" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by ID, name, email, or department..."
                aria-label="Search students"
              />
            </div>

            <div className="filters">
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by department"
              >
                <option value="">All Departments</option>
                {stats.departments.map((d) => (
                  <option key={d.department} value={d.department}>
                    {d.department} ({d.count})
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={sortIndex}
                onChange={(e) => {
                  setSortIndex(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Sort students"
              >
                {SORT_OPTIONS.map((opt, idx) => (
                  <option key={opt.label} value={idx}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="btn btn-secondary btn-icon-only"
                onClick={loadData}
                title="Refresh"
                aria-label="Refresh student list"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {error && (
            <div className="error-banner">
              <strong>Connection Error:</strong> {error}. Make sure the backend server is running and
              your TiDB Cloud / MySQL credentials in <code>server/.env</code> are configured.
            </div>
          )}

          <div className="table-wrap">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>GPA</th>
                  <th>Status</th>
                  <th>Enrolled</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="empty-cell">
                      Loading students...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="empty-cell">
                      No students found. Try adjusting your search or click <strong>Add Student</strong>.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <code className="id-badge">{student.student_id}</code>
                      </td>
                      <td>
                        <div className="student-name">
                          {student.first_name} {student.last_name}
                        </div>
                      </td>
                      <td>
                        <div className="contact-email">{student.email}</div>
                        {student.phone && <div className="contact-phone">{student.phone}</div>}
                      </td>
                      <td>{student.department}</td>
                      <td>Year {student.year_of_study}</td>
                      <td>{student.gpa !== null && student.gpa !== undefined ? Number(student.gpa).toFixed(2) : '—'}</td>
                      <td>
                        <span className={`status-badge status-${student.status.toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>
                      <td>{student.enrollment_date}</td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(student)}
                          title="Edit student"
                          aria-label={`Edit ${student.first_name} ${student.last_name}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => setDeletingStudent(student)}
                          title="Delete student"
                          aria-label={`Delete ${student.first_name} ${student.last_name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            <span className="pagination-info">
              Showing {students.length} of {pagination.total} student{pagination.total === 1 ? '' : 's'}
            </span>
            <div className="pagination-controls">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="page-indicator">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>

      <StudentModal
        isOpen={modalOpen}
        student={editingStudent}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveStudent}
        submitting={submitting}
      />

      <DeleteConfirmModal
        student={deletingStudent}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}
