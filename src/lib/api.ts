import { AppData, AuditLog, User } from '../types';

export type SyncStatus = 'synced' | 'syncing' | 'offline';

type SyncListener = (status: SyncStatus) => void;
type DataListener = (data: AppData) => void;

let currentData: AppData | null = null;
let syncStatus: SyncStatus = 'synced';
const syncListeners: Set<SyncListener> = new Set();
const dataListeners: Set<DataListener> = new Set();

export function subscribeSyncStatus(listener: SyncListener) {
  syncListeners.add(listener);
  listener(syncStatus);
  return () => syncListeners.delete(listener);
}

export function subscribeData(listener: DataListener) {
  dataListeners.add(listener);
  if (currentData) listener(currentData);
  return () => dataListeners.delete(listener);
}

function notifySync(status: SyncStatus) {
  syncStatus = status;
  syncListeners.forEach((fn) => fn(status));
}

function notifyData(data: AppData) {
  currentData = data;
  dataListeners.forEach((fn) => fn(data));
  try {
    localStorage.setItem('autoeletronica_cached_data', JSON.stringify(data));
  } catch (e) {
    console.error('Failed to cache locally', e);
  }
}

export async function fetchAppData(): Promise<AppData> {
  notifySync('syncing');
  try {
    const res = await fetch('/api/data', { cache: 'no-store' });
    if (!res.ok) throw new Error('Falha ao buscar dados');
    const data: AppData = await res.json();
    notifySync('synced');
    notifyData(data);
    return data;
  } catch (error) {
    console.warn('Network issue fetching data, using cache if available:', error);
    notifySync('offline');
    const cached = localStorage.getItem('autoeletronica_cached_data');
    if (cached) {
      const data = JSON.parse(cached) as AppData;
      currentData = data;
      return data;
    }
    throw error;
  }
}

export async function saveAppData(
  data: AppData,
  log?: { user: User; entity: string; entityId: string; action: AuditLog['action']; details: string; previousValue?: string; newValue?: string }
): Promise<boolean> {
  let updatedData = { ...data };

  if (log && log.user) {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      userId: log.user.id,
      userName: log.user.name,
      entity: log.entity,
      entityId: log.entityId,
      action: log.action,
      details: log.details,
      previousValue: log.previousValue,
      newValue: log.newValue,
    };
    updatedData.auditLogs = [newLog, ...(updatedData.auditLogs || [])];
  }

  notifyData(updatedData);
  notifySync('syncing');

  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData),
    });

    if (!res.ok) throw new Error('Falha na resposta do servidor');
    notifySync('synced');
    return true;
  } catch (err) {
    console.error('Error syncing with backend server:', err);
    notifySync('offline');
    return false;
  }
}

export async function uploadPhotoFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('photo', file);

  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Erro no upload');
    const result = await res.json();
    return result.url;
  } catch (err) {
    console.error('Photo upload failed, using Data URL fallback:', err);
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }
}

// Auto-polling sync every 3 seconds to keep PC/mobile/tablet synced
let pollingTimer: any = null;

export function startAutoSync() {
  if (pollingTimer) clearInterval(pollingTimer);
  fetchAppData().catch(() => {});
  pollingTimer = setInterval(() => {
    fetchAppData().catch(() => {});
  }, 3000);
}

export function stopAutoSync() {
  if (pollingTimer) clearInterval(pollingTimer);
}
