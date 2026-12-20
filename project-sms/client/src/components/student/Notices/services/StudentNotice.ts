import { getAuthHeaders } from "../../../../utils/authHeader";
import type { Notice } from "../../../admin/Notice/types/types"

const host = import.meta.env.VITE_SERVER_LINK || '';


interface ApiResponse {
  success: boolean;
  data?: Notice[];
  count?: number;
  message?: string;
  error?: string;
}

export const getNoticesForStudent = async (): Promise<Notice[]> => {
  try {
    const response = await fetch(`${host}/student/notice`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access forbidden. You do not have permission to view notices.');
      } else if (response.status === 404) {
        throw new Error('Notice service not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`Failed to fetch notices (Error ${response.status})`);
      }
    }

    const data: ApiResponse = await response.json();

    if (!data.success) {
      throw new Error(data.message || data.error || 'Failed to fetch notices');
    }

    if (!data.data) {
      throw new Error('No notice data received from server');
    }

    return data.data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your internet connection.');
    }

    throw new Error('An unexpected error occurred while fetching notices.');
  }
};
