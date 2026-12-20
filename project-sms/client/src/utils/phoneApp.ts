import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';

export const isPhoneApp = Capacitor.isNativePlatform();

export const ON_PLAY_STORE = false;
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.canopux.vidyorbit';

export interface SavedInstitute {
  name: string;
  slug: string;
  logoUrl?: string;
}

const INSTITUTE_KEY = 'institute';
const REFRESH_KEY = 'refreshToken';

export const getSavedInstitute = (): SavedInstitute | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(INSTITUTE_KEY) ?? 'null');
    return saved?.slug ? saved : null;
  } catch {
    return null;
  }
};

export const saveInstitute = (institute: SavedInstitute) =>
  localStorage.setItem(INSTITUTE_KEY, JSON.stringify(institute));

export const saveRefreshToken = async (token?: string | null) => {
  if (!isPhoneApp) return;
  if (token) await Preferences.set({ key: REFRESH_KEY, value: token });
  else await Preferences.remove({ key: REFRESH_KEY });
};

export const refreshHeaders = async (): Promise<Record<string, string>> => {
  if (!isPhoneApp) return {};
  const { value } = await Preferences.get({ key: REFRESH_KEY });
  return value ? { 'X-Refresh-Token': value } : {};
};

export const signedInHome = (): string | null => {
  const token = localStorage.getItem('authToken');
  if (!token) return null;
  try {
    const { role } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return role === 'student' ? '/student/dashboard' : '/admin/dashboard';
  } catch {
    return null;
  }
};

export const shareText = (text: string) => {
  if (isPhoneApp) Share.share({ text }).catch(() => undefined);
  else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
};

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const saveFile = async (blob: Blob, filename: string): Promise<void> => {
  if (isPhoneApp) {
    const { uri } = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache });
    await Share.share({ title: filename, files: [uri] }).catch(() => undefined);
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
