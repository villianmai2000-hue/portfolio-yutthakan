const BASE_URL = '/api';

export function getToken() {
  return localStorage.getItem('yutthakan_token');
}

export function setToken(token) {
  localStorage.setItem('yutthakan_token', token);
}

export function removeToken() {
  localStorage.removeItem('yutthakan_token');
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const err = new Error(errorData.error || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.code = errorData.code || '';
    throw err;
  }

  return response.json();
}

export const api = {
  // Auth
  login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  verifyAuth: () => request('/auth/me'),
  requestOtp: (contact) => request('/auth/otp/request', { method: 'POST', body: JSON.stringify({ contact }) }),
  verifyOtpAndReset: (otp, newPassword) => request('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ otp, newPassword }) }),

  // Profile & Settings
  getProfile: () => request('/profile'),
  updateProfile: (data) => request('/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // Categories
  getCategories: () => request('/categories'),
  createCategory: (name) => request('/categories', { method: 'POST', body: JSON.stringify({ category: name }) }),
  addCategory: (category) => request('/categories', { method: 'POST', body: JSON.stringify({ category }) }),
  deleteCategory: (name) => request(`/categories/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  // Projects
  getProjects: () => request('/projects'),
  getProjectById: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // Contact & Inquiries
  submitContact: (data) => request('/contact', { method: 'POST', body: JSON.stringify(data) }),
  getMessages: () => request('/contact'),
  updateMessageStatus: (id, status) => request(`/contact/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteMessage: (id) => request(`/contact/${id}`, { method: 'DELETE' }),

  // Rebar BBS & Real-Time Sync (AutoCAD & SketchUp)
  getRebarItems: () => request('/rebar'),
  getRebarSummary: () => request('/rebar/summary'),
  createRebarItem: (data) => request('/rebar', { method: 'POST', body: JSON.stringify(data) }),
  updateRebarItem: (id, data) => request(`/rebar/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRebarItem: (id) => request(`/rebar/${id}`, { method: 'DELETE' }),
  syncRebarItems: (items) => request('/rebar/sync', { method: 'POST', body: JSON.stringify({ items }) }),
  getAutoCADPluginUrl: () => `${BASE_URL}/rebar/plugin/autocad.lsp`,
  getSketchUpPluginUrl: () => `${BASE_URL}/rebar/plugin/sketchup.rb`,
  getRebarCsvUrl: () => `${BASE_URL}/rebar/export/bbs.csv`,
  getRebarXlsxUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.sortBy) qs.set('sortBy', params.sortBy);
    if (params.sortDir) qs.set('sortDir', params.sortDir);
    if (params.group && params.group !== 'ทั้งหมด') qs.set('group', params.group);
    if (params.size && params.size !== 'ทั้งหมด') qs.set('size', params.size);
    if (params.minUsable) qs.set('minUsable', String(params.minUsable));
    const q = qs.toString();
    return `${BASE_URL}/rebar/export/bbs.xlsx${q ? `?${q}` : ''}`;
  },
  getOffcutsXlsxUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.filter) qs.set('filter', params.filter);
    if (params.type) qs.set('type', params.type);
    if (params.minUsable) qs.set('minUsable', String(params.minUsable));
    if (params.sortBy) qs.set('sortBy', params.sortBy);
    if (params.sortDir) qs.set('sortDir', params.sortDir);
    const q = qs.toString();
    return `${BASE_URL}/rebar/export/offcuts.xlsx${q ? `?${q}` : ''}`;
  },

  // Rebar Offcut Inventory & Reuse Management
  getRebarOffcuts: () => request('/rebar/offcuts'),
  updateRebarOffcut: (id, data) => request(`/rebar/offcuts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  markOffcutUsed: (id, usedFor) => request(`/rebar/offcuts/${id}/use`, { method: 'POST', body: JSON.stringify({ usedFor }) }),
  deleteRebarOffcut: (id) => request(`/rebar/offcuts/${id}`, { method: 'DELETE' }),

  // Private Vault (PIN Lock)
  verifyVaultPin: (pin) => request('/vault/verify-pin', { method: 'POST', body: JSON.stringify({ pin }) }),
  setVaultPin: (newPin) => request('/vault/set-pin', { method: 'POST', body: JSON.stringify({ newPin }) }),
  changeVaultPin: (newPin) => request('/vault/set-pin', { method: 'POST', body: JSON.stringify({ newPin }) }),
  getVaultItems: () => request('/vault/items'),
  addVaultItem: (item) => request('/vault/items', { method: 'POST', body: JSON.stringify(item) }),
  deleteVaultItem: (id) => request(`/vault/items/${id}`, { method: 'DELETE' }),

  // Construction Site Logs & Inspection
  getSiteLogs: () => request('/site-logs'),
  createSiteLog: (data) => request('/site-logs', { method: 'POST', body: JSON.stringify(data) }),
  updateSiteLog: (id, data) => request(`/site-logs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSiteLog: (id) => request(`/site-logs/${id}`, { method: 'DELETE' }),
  submitSiteFeedback: (id, feedback) => request(`/site-logs/${id}/feedback`, { method: 'POST', body: JSON.stringify(feedback) }),
  acknowledgeSiteLog: (id, statusData) => request(`/site-logs/${id}/acknowledge`, { method: 'PUT', body: JSON.stringify(statusData) }),
  respondFeedback: (id, feedbackIndex, responseData) => request(`/site-logs/${id}/feedback/${feedbackIndex}/respond`, { method: 'PUT', body: JSON.stringify(responseData) }),

  // File Upload (Admin & Public)
  uploadFile: (data) => request('/upload', { method: 'POST', body: JSON.stringify(data) }),
  uploadFilePublic: (data) => request('/upload-public', { method: 'POST', body: JSON.stringify(data) }),

  // AI AutoCAD Live Drawing Studio (PDF/Image -> AutoCAD 2022 Live)
  getCadAiJobs: () => request('/cad-ai/jobs'),
  analyzeCadAi: (payload) => request('/cad-ai/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeCadAiUpload: async (formData) => {
    const token = getToken();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const response = await fetch(`${BASE_URL}/cad-ai/analyze-upload`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const err = new Error(errorData.error || `Request failed with status ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return response.json();
  },
  createCadAiJob: (payload) => request('/cad-ai/jobs', { method: 'POST', body: JSON.stringify(payload) }),
  pushCadAiLive: (id) => request(`/cad-ai/jobs/${id}/push-live`, { method: 'POST' }),
  reprocessCadAiJob: (id) => request(`/cad-ai/jobs/${id}/reprocess`, { method: 'POST' }),
  saveCadAiEntities: (id, payload) => request(`/cad-ai/jobs/${id}/entities`, { method: 'PUT', body: JSON.stringify(payload) }),
  markCadAiDrawn: (id) => request(`/cad-ai/jobs/${id}/mark-drawn`, { method: 'POST' }),
  deleteCadAiJob: (id) => request(`/cad-ai/jobs/${id}`, { method: 'DELETE' }),
  getCadAiDxfUrl: (id, version = '2007') => `${BASE_URL}/cad-ai/jobs/${id}/export.dxf?version=${encodeURIComponent(version)}`,
  getCadAiLspUrl: (id) => `${BASE_URL}/cad-ai/jobs/${id}/export.lsp`,
  getCadAiScrUrl: (id) => `${BASE_URL}/cad-ai/jobs/${id}/export.scr`,
  getCadAiPdfUrl: (id) => `${BASE_URL}/cad-ai/jobs/${id}/source.pdf`,
  getCadAiSourceImageUrl: (id) => `${BASE_URL}/cad-ai/jobs/${id}/source-image`,

  // Eccentric Pile Cap & Strap Beam Calculator Excel Export (.xlsx)
  exportEccentricPileXlsx: async (payload) => {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/eccentric-pile/export.xlsx`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Export failed (${response.status})`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fileName = match
      ? decodeURIComponent(match[1])
      : `รายการคำนวณเสาเข็มเยื้องศูนย์_${new Date().toISOString().slice(0, 10)}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return fileName;
  },
  exportEccentricPileDxf: async (payload, version = '2007', cadStyle = 'detailed') => {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/eccentric-pile/export.dxf?version=${encodeURIComponent(version)}&style=${encodeURIComponent(cadStyle)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ ...payload, dxfVersion: version, cadStyle })
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Export DXF failed (${response.status})`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fileName = match
      ? decodeURIComponent(match[1])
      : `แบบขยายเสาเข็มเยื้องศูนย์_CAD${version}.dxf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return fileName;
  },
  exportEccentricPileLsp: async (payload, cadStyle = 'detailed') => {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/eccentric-pile/export.lsp?style=${encodeURIComponent(cadStyle)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ ...payload, cadStyle })
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Export LSP failed (${response.status})`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const fileName = match ? decodeURIComponent(match[1]) : 'แบบขยายเสาเข็มเยื้องศูนย์.lsp';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return fileName;
  },

  // System Status & Backup
  getStatus: () => request('/status'),
  getSystemStatus: () => request('/status'),
  getBackupUrl: () => `${BASE_URL}/backup`
};
