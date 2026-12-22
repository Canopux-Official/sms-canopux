import axios from 'axios';
import { getAuthHeaders } from '../../../utils/authHeader';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const signedFields = async (): Promise<Record<string, string> | null> => {
  try {
    const { data } = await axios.post(`${import.meta.env.VITE_SERVER_LINK}/admin/uploads/sign`, {}, { headers: getAuthHeaders() });
    const { folder, timestamp, upload_preset, api_key, signature } = data;
    return { folder, timestamp, upload_preset, api_key, signature };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 503) return null;
    throw new Error(axios.isAxiosError(error) ? error.response?.data?.message || 'Could not start the upload' : 'Could not start the upload');
  }
};

export const uploadImageToCloudinary = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('This image is larger than 5 MB. Please choose a smaller one.');

  const signed = await signedFields();
  const formData = new FormData();
  formData.append('file', file);
  if (signed) {
    for (const [key, value] of Object.entries(signed)) formData.append(key, value);
  } else {
    formData.append('upload_preset', UPLOAD_PRESET);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        const data = JSON.parse(xhr.responseText);
        resolve(data.secure_url);
      } else {
        reject(new Error(`Upload failed: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error')));

    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);
    xhr.send(formData);
  });
};
