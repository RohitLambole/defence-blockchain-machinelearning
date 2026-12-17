import axios from 'axios';
import { CONFIG } from '../config';

const api = axios.create({
  baseURL: CONFIG.API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((request) => {
  const token = window.sessionStorage.getItem('defence-local-session');
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

// ── Health ──────────────────────────────────────────────────
export const checkHealth = () => api.get('/api/health');

export const loginLocalUser = (credentials) => api.post('/api/auth/login', credentials);
export const getLocalUser = () => api.get('/api/auth/me');
export const logoutLocalUser = () => api.post('/api/auth/logout');

// ── Mint a new batch ─────────────────────────────────────────
// Called by: Chemical Supplier / Metallurgy Supplier
export const mintBatch = (payload) => api.post('/api/chain/mint', payload);
// payload: { batchId, supplierName, materialType, weightKg, classifiedSpecs, supplierRole }

// ── Initiate transfer ────────────────────────────────────────
// Called by: any role that currently holds a batch
export const initiateTransfer = (payload) => api.post('/api/chain/transfer', payload);
// payload: { batchId, nextRole }

// ── Auditor verification ─────────────────────────────────────
// Called by: Auditor / Quality Control
export const auditBatch = (payload) => api.post('/api/chain/audit', payload);
// payload: { batchId, scannedSecretString }
