const API_BASE = '/api';

export async function verifyProject(projectData) {
  const response = await fetch(`${API_BASE}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(projectData),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Verification failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload-document`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export async function healthCheck() {
  const response = await fetch(`${API_BASE}/health`);
  return response.json();
}

async function monitorFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}/monitor${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response.json();
}

export async function addToMonitoring(data) {
  return monitorFetch('/projects', { method: 'POST', body: JSON.stringify(data) });
}

export async function getMonitoredProjects() {
  return monitorFetch('/projects');
}

export async function getMonitoredProject(id) {
  return monitorFetch(`/projects/${id}`);
}

export async function getProjectHistory(id) {
  return monitorFetch(`/projects/${id}/history`);
}

export async function getScanDetail(scanId) {
  return monitorFetch(`/../monitor/scans/${scanId}`);
}

export async function rescanProject(id) {
  return monitorFetch(`/projects/${id}/rescan`, { method: 'POST' });
}

export async function rescanAll() {
  return monitorFetch('/rescan-all', { method: 'POST' });
}

export async function getAlerts(unacknowledgedOnly = false) {
  return monitorFetch(`/alerts?unacknowledged_only=${unacknowledgedOnly}`);
}

export async function acknowledgeAlert(id) {
  return monitorFetch(`/alerts/${id}/acknowledge`, { method: 'POST' });
}

export async function removeFromMonitoring(id) {
  return monitorFetch(`/projects/${id}`, { method: 'DELETE' });
}

export async function createListing(data) {
  const response = await fetch(`${API_BASE}/marketplace/listings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create listing');
  return response.json();
}

export async function getUserListings(status) {
  const url = status ? `${API_BASE}/marketplace/listings?status=${status}` : `${API_BASE}/marketplace/listings`;
  const response = await fetch(url);
  return response.json();
}

export async function verifyListing(listingId) {
  const response = await fetch(`${API_BASE}/marketplace/listings/${listingId}/verify`, { method: 'POST' });
  if (!response.ok) throw new Error('Verification failed');
  return response.json();
}

export async function deleteListing(listingId) {
  const response = await fetch(`${API_BASE}/marketplace/listings/${listingId}`, { method: 'DELETE' });
  return response.json();
}
