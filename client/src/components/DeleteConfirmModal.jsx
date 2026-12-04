import { AlertTriangle, X } from 'lucide-react';

export default function DeleteConfirmModal({ student, onClose, onConfirm, deleting }) {
  if (!student) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <div className="delete-title">
            <AlertTriangle size={20} className="text-danger" />
            <h2 id="delete-modal-title">Delete Student</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <p className="delete-body">
          Are you sure you want to delete{' '}
          <strong>
            {student.first_name} {student.last_name}
          </strong>{' '}
          (<code>{student.student_id}</code>)? This action cannot be undone.
        </p>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete Student'}
          </button>
        </div>
      </div>
    </div>
  );
}
