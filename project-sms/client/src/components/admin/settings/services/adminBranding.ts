// import axios from 'axios';

// import { getAuthHeaders } from '../../../../utils/authHeader';
// import type { BrandingFormData } from '../types';

// const API_BASE_URL = import.meta.env.VITE_SERVER_LINK || 'http://localhost:3000/';

// const apiClient = axios.create({
//     baseURL: API_BASE_URL,
//     headers: {
//         'Content-Type': 'application/json',
//     },
// });

// apiClient.interceptors.request.use((config) => {
//     const headers = getAuthHeaders();
//     config.headers.Authorization = headers.Authorization;
//     config.headers['X-Org-Slug'] = headers['X-Org-Slug'];
//     return config;
// });

// export const brandingService = {
//     getBranding: async () => {
//         const response = await apiClient.get('/admin/branding');
//         return response.data;
//     },

//     updateBranding: async (data: Partial<BrandingFormData>) => {
//         const response = await apiClient.put('/admin/branding', data);
//         return response.data;
//     },
// };



import axios from 'axios';

import { getAuthHeaders } from '../../../../utils/authHeader';
import type { BrandingFormData } from '../types';

const API_BASE_URL = import.meta.env.VITE_SERVER_LINK || 'http://localhost:3000/';

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

apiClient.interceptors.request.use((config) => {
    const headers = getAuthHeaders() as Record<string, string | undefined>;
    if (headers.Authorization) {
        config.headers.Authorization = headers.Authorization;
    }
    if (headers['X-Org-Slug']) {
        config.headers['X-Org-Slug'] = headers['X-Org-Slug'];
    }

    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }

    return config;
});

export interface UploadedBrandingImage {
    url: string;
    publicId: string;
}

export const brandingService = {
    getBranding: async () => {
        const response = await apiClient.get('/admin/branding');
        return response.data;
    },

    updateBranding: async (data: Partial<BrandingFormData>) => {
        const response = await apiClient.put('/admin/branding', data);
        return response.data;
    },

    uploadBrandingImage: async (
        file: File,
        options: {
            target: 'logo' | 'favicon';
            previousUrl?: string;
            previousPublicId?: string;
            onProgress?: (pct: number) => void;
        }
    ): Promise<UploadedBrandingImage> => {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('target', options.target);
        if (options.previousUrl) formData.append('previousUrl', options.previousUrl);
        if (options.previousPublicId) formData.append('previousPublicId', options.previousPublicId);

        const response = await apiClient.post('/admin/branding/upload-image', formData, {
            onUploadProgress: (event) => {
                if (event.total) {
                    options.onProgress?.(Math.round((event.loaded * 100) / event.total));
                }
            },
        });

        options.onProgress?.(100);
        return (response.data?.data ?? response.data) as UploadedBrandingImage;
    },

    deleteBrandingImage: async (params: { publicId?: string; url?: string }): Promise<void> => {
        await apiClient.delete('/admin/branding/delete-image', { data: params });
    },
};