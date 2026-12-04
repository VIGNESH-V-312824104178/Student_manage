const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.error || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export function fetchHealth() {
  return request('/api/health');
}

export function fetchStats() {
  return request('/api/students/stats');
}

export function fetchStudents(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return request(`/api/students${qs ? `?${qs}` : ''}`);
}

export function createStudent(student) {
  return request('/api/students', {
    method: 'POST',
    body: JSON.stringify(student),
  });
}

export function updateStudent(id, student) {
  return request(`/api/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(student),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, {
    method: 'DELETE',
  });
}
