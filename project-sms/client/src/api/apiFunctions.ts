// import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

// import { getAuthHeaders } from '../utils/authHeader';
// import { refreshHeaders, saveFile, saveRefreshToken, type SavedInstitute } from '../utils/phoneApp';

// export interface OrganizationInfo {
//   _id: string;
//   name: string;
//   slug?: string;
//   code?: string;
//   logoUrl?: string;
//   websiteEnabled?: boolean;
// }

// export interface ValidateTokenResult {
//   isValid: boolean;
//   offline?: boolean;
//   role?: string;
//   user?: { permissions?: Record<string, boolean>;[key: string]: unknown };
//   organization?: OrganizationInfo | null;
// }

// axios.defaults.withCredentials = true;

// const AUTH_ROUTES = ['/auth/refresh', '/auth/getLoggedInUser', '/auth/verifyOtp', '/auth/resendOtp', '/auth/logout'];

// let refreshing: Promise<string> | null = null;

// const refreshAuthToken = () => {
//   refreshing ??= refreshHeaders()
//     .then((headers) => axios.post(`${import.meta.env.VITE_SERVER_LINK}/auth/refresh`, {}, { headers }))
//     .then(({ data }) => {
//       window.localStorage.setItem('authToken', data.authToken);
//       return data.authToken as string;
//     })
//     .catch((error) => {
//       if ([401, 403].includes(error.response?.status)) window.localStorage.removeItem('authToken');
//       throw error;
//     })
//     .finally(() => {
//       refreshing = null;
//     });
//   return refreshing;
// };

// axios.interceptors.response.use(
//   (response) => response,
//   async (error) => {
//     const request = error.config;
//     const canRefresh =
//       error.response?.status === 401 &&
//       request &&
//       !request._retry &&
//       !AUTH_ROUTES.some((route) => request.url?.includes(route));
//     if (!canRefresh) return Promise.reject(error);

//     request._retry = true;
//     request.headers['Authorization'] = `Bearer ${await refreshAuthToken()}`;
//     return axios(request);
//   }
// );

// interface LoginPayload {
//   name?: string;
//   dob?: string;
//   phoneNumber?: string;
//   currentClass?: string;
//   enrollmentNumber?: string;
//   password: string;
//   role: 'student' | 'admin' | 'superadmin';
// }

// interface SendOtpPayload {
//   email: string;
// }

// interface VerifyOtpPayload {
//   otp: string;
//   email: string;
//   name?: string;
//   dob?: string;
//   currentClass?: string;
//   phoneNumber?: string;
//   enrollmentNumber?: string;
// }

// interface ApiResponse<T = unknown> {
//   success: boolean;
//   data?: T;
//   status?: number;
//   message?: string;
//   authToken?: string;
//   role?: string;
//   count?: number;
//   admins?: unknown[];
//   admin?: unknown;
//   error?: unknown;
//   pagination?: any;
// }

// export async function getLoggedInUser(formData: LoginPayload): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/auth/getLoggedInUser`,
//       data: formData,
//       headers: getAuthHeaders()
//     };

//     const response = await axios(config);

//     if (response.status === 200) {
//       if (response.data.authToken) {
//         window.localStorage.setItem("authToken", response.data.authToken);
//         await saveRefreshToken(response.data.refreshToken);
//       } else {
//         window.localStorage.setItem("authEmail", response.data.email);
//       }
//       return {
//         success: true,
//         data: response.data,
//         status: response.status
//       };
//     }

//     return { success: false, status: response.status };

//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     const msg = axiosError.response?.data?.message || axiosError.message;
//     return {
//       success: false,
//       status: axiosError.response ? axiosError.response.status : 500,
//       message: msg
//     };
//   }
// }

// export async function resendOtp(payload: SendOtpPayload): Promise<ApiResponse<{ otp: string }>> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/auth/resendOtp`,
//       data: payload,
//       headers: getAuthHeaders()
//     };

//     const response = await axios(config);

//     if (response.status === 201 || response.status === 200) {
//       return {
//         success: true,
//         data: response.data,
//         status: response.status
//       };
//     }

//     return { success: false, status: response.status };

//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     const msg = axiosError.response?.data?.message || axiosError.message;
//     return {
//       success: false,
//       status: axiosError.response ? axiosError.response.status : 500,
//       message: msg
//     };
//   }
// }

// export async function verifyOtp(payload: VerifyOtpPayload): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/auth/verifyOtp`,
//       data: payload,
//       headers: getAuthHeaders()
//     };

//     const response = await axios(config);

//     if (response.status === 201 || response.status === 200) {
//       if (response.data.authToken) {
//         window.localStorage.setItem("authToken", response.data.authToken);
//         await saveRefreshToken(response.data.refreshToken);
//         window.localStorage.removeItem("authEmail");
//       }
//       return {
//         success: true,
//         status: response.status
//       };
//     }

//     return { success: false, status: response.status };

//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     const msg = axiosError.response?.data?.message || axiosError.message;
//     return {
//       success: false,
//       status: axiosError.response ? axiosError.response.status : 500,
//       message: msg
//     };
//   }
// }
// export async function validateToken(): Promise<ValidateTokenResult> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/auth/verifyToken`,
//       headers: getAuthHeaders(),
//     };

//     const response = await axios(config);
//     if (response.status === 200 && response.data.success) {
//       return {
//         isValid: true,
//         role: response.data.role,
//         user: response.data.user,
//         organization: response.data.organization ?? null,
//       };
//     }
//     return { isValid: false };
//   } catch (error) {
//     const status = (error as AxiosError).response?.status;
//     return { isValid: false, offline: !status || status >= 500 || status === 429 };
//   }
// }

// export async function logoutUser(): Promise<void> {
//   try {
//     await axios.post(`${import.meta.env.VITE_SERVER_LINK}/auth/logout`, {}, { headers: await refreshHeaders() });
//   } catch (error) {
//     console.error('Error logging out on server:', error);
//   }
//   await saveRefreshToken(null);
// }

// export interface GetStudentsParams {
//   page?: number;
//   limit?: number;
//   search?: string;
//   currentClass?: string;
//   stream?: string;
//   targetExams?: string[];
//   isActive?: string;
// }

// export async function getStudents(params?: GetStudentsParams): Promise<ApiResponse> {
//   try {
//     let url = `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/getAllStudents`;

//     if (params) {
//       const queryParams = new URLSearchParams();
//       if (params.page) queryParams.append('page', params.page.toString());
//       if (params.limit) queryParams.append('limit', params.limit.toString());
//       if (params.search) queryParams.append('search', params.search);
//       if (params.currentClass && params.currentClass !== 'All') queryParams.append('currentClass', params.currentClass);
//       if (params.stream && params.stream !== 'All') queryParams.append('stream', params.stream);
//       if (params.targetExams && params.targetExams.length > 0) queryParams.append('targetExams', params.targetExams.join(','));
//       if (params.isActive && params.isActive !== 'All') {
//         queryParams.append('isActive', params.isActive === 'Active' ? 'true' : 'false');
//       }

//       const queryString = queryParams.toString();
//       if (queryString) {
//         url += `?${queryString}`;
//       }
//     }

//     const config: AxiosRequestConfig = {
//       method: "get",
//       url,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     if (response.status === 200) {
//       return {
//         success: true,
//         data: response.data.data ? response.data.data : response.data,
//         pagination: response.data.pagination,
//         status: response.status
//       };
//     }
//     return { success: false, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     const msg = axiosError.response?.data?.message || axiosError.message;
//     return {
//       success: false,
//       status: axiosError.response ? axiosError.response.status : 500,
//       message: msg
//     };
//   }
// }
// export async function addStudent(studentData: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/add`,
//       data: studentData,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Failed to add student" };
//   }
// }

// export async function updateStudent(id: string, studentData: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "put",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/update/${id}`,
//       data: studentData,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Failed to update student" };
//   }
// }

// export async function toggleStudentStatus(id: string): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "put",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/toggle-status/${id}`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Failed to update status" };
//   }
// }

// export async function bulkImportStudents(studentsArray: unknown[]): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/bulk-add`,
//       data: { students: studentsArray },
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Import failed" };
//   }
// }

// export async function deleteStudent(id: string): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "delete",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/deleteStudent/${id}`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   }
//   catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Failed to delete student" };
//   }
// }
// export async function getStudent() {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/student/studentProfile/getStudent`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student details" };
//   }
// }


// async function crudRequest(method: 'get' | 'post' | 'put' | 'delete', endpoint: string, data?: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method,
//       url: `${import.meta.env.VITE_SERVER_LINK}${endpoint}`,
//       data,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed in AxiosError
//     return { success: false, message: axiosError.response?.data?.message || "Operation failed" };
//   }
// }

// export const getStreams = () => crudRequest('get', '/admin/streamControl/all');
// export const getActiveStreams = () => crudRequest('get', '/admin/streamControl/getActiveStreams');
// export const addStream = (data: unknown) => crudRequest('post', '/admin/streamControl/add', data);
// export const updateStream = (id: string, data: unknown) => crudRequest('put', `/admin/streamControl/update/${id}`, data);
// export const deleteStream = (id: string) => crudRequest('delete', `/admin/streamControl/delete/${id}`);
// export const getTargetExams = () => crudRequest('get', '/admin/targetExamControl/all');
// export const addTargetExam = (data: unknown) => crudRequest('post', '/admin/targetExamControl/add', data);
// export const updateTargetExam = (id: string, data: unknown) => crudRequest('put', `/admin/targetExamControl/update/${id}`, data);
// export const deleteTargetExam = (id: string) => crudRequest('delete', `/admin/targetExamControl/delete/${id}`);
// export const getActiveTargetExams = () => crudRequest('get', '/admin/targetExamControl/getActiveTargetExams');
// export const getAllSubjects = () => crudRequest('get', '/admin/subjectControl/all');
// export const addSubject = (data: unknown) => crudRequest('post', '/admin/subjectControl/add', data);
// export const updateSubject = (id: string, data: unknown) => crudRequest('put', `/admin/subjectControl/update/${id}`, data);
// export const deleteSubject = (id: string) => crudRequest('delete', `/admin/subjectControl/delete/${id}`);
// export const getActiveSubjects = () => crudRequest('get', '/admin/subjectControl/getActiveSubjects');

// export async function changePassword(passwordData: { current: string, new: string }): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/auth/changePassword`,
//       data: passwordData,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to update password" };
//   }
// }

// export async function getAdminDashboardDetails() {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/dashboard/getAdminDashboardDetails`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };

//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to fetch admin dashboard details" };
//   }
// }

// export async function getAllAdmins(): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/getAllAdmins`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to fetch admins" };
//   }
// }

// export async function updateAdminPermissions(id: string, permissions: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "put",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/updatePermissions/${id}`,
//       data: { permissions },
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to update permissions" };
//   }
// }

// export async function addAdmin(adminData: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "post",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/addAdmin`,
//       data: adminData,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to add admin" };
//   }
// }

// export async function updateAdminDetails(id: string, adminData: unknown): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "put",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/updateAdmin/${id}`,
//       data: adminData,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to update admin" };
//   }
// }

// export async function deleteAdmin(id: string): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "delete",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/deleteAdmin/${id}`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to delete admin" };
//   }
// }

// export async function getStudentProfile(): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/getAllStudentProfiles`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student profile" };
//   }
// }

// export async function getStudentNotices(): Promise<ApiResponse> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: "get",
//       url: `${import.meta.env.VITE_SERVER_LINK}/student/notice`,
//       headers: getAuthHeaders()
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student notices" };
//   }
// };


// export interface UploadedLandingImage {
//   url: string;
//   publicId: string;
// }

// export async function uploadLandingImageToBackend(
//   file: File,
//   options: {
//     section: 'hero' | 'faculty' | 'results' | 'gallery';
//     previousUrl?: string;
//     previousPublicId?: string;
//     onProgress?: (pct: number) => void;
//   }
// ): Promise<ApiResponse<UploadedLandingImage>> {
//   try {
//     const formData = new FormData();
//     formData.append('image', file);
//     formData.append('section', options.section);
//     if (options.previousUrl) formData.append('previousUrl', options.previousUrl);
//     if (options.previousPublicId) formData.append('previousPublicId', options.previousPublicId);

//     const authHeaders = getAuthHeaders() as Record<string, string>;
//     const { 'Content-Type': _ignored, ...headersWithoutContentType } = authHeaders;

//     const response = await axios.post(
//       `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/upload-image`,
//       formData,
//       {
//         headers: {
//           ...headersWithoutContentType,
//         },
//         transformRequest: (data, headers) => {
//           if (data instanceof FormData && headers) {
//             delete headers['Content-Type'];
//           }
//           return data;
//         },
//         onUploadProgress: (event) => {
//           if (event.total) {
//             options.onProgress?.(Math.round((event.loaded * 100) / event.total));
//           }
//         },
//       }
//     );

//     const uploaded = (response.data?.data ?? response.data) as UploadedLandingImage;
//     options.onProgress?.(100);
//     return { success: true, data: uploaded, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError<{ message?: string }>;
//     return {
//       success: false,
//       status: axiosError.response?.status ?? 500,
//       message: axiosError.response?.data?.message || axiosError.message || 'Image upload failed',
//     };
//   }
// }

// export async function deleteLandingImageFromBackend(params: {
//   publicId?: string;
//   url?: string;
//   removeFromGallery?: boolean;
// }): Promise<ApiResponse<null>> {
//   try {
//     const response = await axios.delete(
//       `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/delete-image`,
//       {
//         headers: getAuthHeaders(),
//         data: params,
//       }
//     );
//     return { success: true, data: null, status: response.status, message: response.data?.message };
//   } catch (error) {
//     const axiosError = error as AxiosError<{ message?: string }>;
//     return {
//       success: false,
//       status: axiosError.response?.status ?? 500,
//       message: axiosError.response?.data?.message || axiosError.message || 'Failed to delete image',
//     };
//   }
// }

// export const getLandingPage = () => crudRequest('get', '/landingPage');
// export const updateLandingPage = (data: unknown) => crudRequest('post', '/admin/landingPage/update', data);







// export interface BillingSubscription {
//   id: string;
//   planId: string | null;
//   planName: string;
//   planDescription: string;
//   maxStudents: number | null;
//   durationDays: number;
//   oneTimePrice: number;
//   monthlyMaintenance: number;
//   maintenanceMonths: number;
//   startDate: string;
//   endDate: string;
//   status: 'active' | 'replaced' | 'cancelled';
//   isTrial?: boolean;
//   state: 'active' | 'expiring_soon' | 'expired' | 'replaced' | 'cancelled';
//   totalDays: number;
//   elapsedDays: number;
//   daysRemaining: number;
//   progressPercent: number;
//   pricing: {
//     subtotal: number; discountPercent: number; discountAmount: number;
//     taxPercent: number; taxAmount: number; total: number; currency: string;
//   };
//   notes: string;
// }

// export interface BillingMonthlyRow {
//   month: string;
//   label: string;
//   isCurrent: boolean;
//   plans: string[];
//   invoiced: number;
//   paid: number;
// }

// export type PlanAccessState = 'none' | 'active' | 'expiring_soon' | 'grace' | 'read_only' | 'blocked';

// export interface PlanStatus {
//   state: PlanAccessState;
//   isTrial: boolean;
//   planName: string | null;
//   maxStudents: number | null;
//   endDate: string | null;
//   readOnlyFrom: string | null;
//   blockedFrom: string | null;
//   daysLeft: number;
//   activeStudents: number;
//   canSeeBilling?: boolean;
//   support: { email: string; phone: string };
// }

// export async function getPlanStatus(): Promise<PlanStatus | null> {
//   try {
//     const response = await axios.get(`${import.meta.env.VITE_SERVER_LINK}/admin/billing/status`, { headers: getAuthHeaders() });
//     return response.data.plan as PlanStatus;
//   } catch {
//     return null;
//   }
// }

// export interface BillingSummary {
//   plan?: PlanStatus;
//   currentSubscription: BillingSubscription | null;
//   subscriptions: BillingSubscription[];
//   monthly: BillingMonthlyRow[];
//   invoiceSummary: { count: number; totalInvoiced: number; totalPaid: number; outstanding: number; upcoming?: number; balance?: number; overdueCount: number };
// }

// export async function getBillingSummary(): Promise<ApiResponse<BillingSummary>> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: 'get',
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/summary`,
//       headers: getAuthHeaders(),
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, status: axiosError.response?.status, message: axiosError.response?.data?.message || 'Failed to fetch billing summary' };
//   }
// }

// export interface BillingInvoice {
//   id: string;
//   invoiceNumber: string;
//   status: 'draft' | 'issued' | 'paid' | 'void';
//   issueDate: string;
//   dueDate: string | null;
//   paidAt: string | null;
//   total: number;
//   currency: string;
// }

// export async function getMyInvoices(): Promise<ApiResponse<BillingInvoice[]>> {
//   try {
//     const config: AxiosRequestConfig = {
//       method: 'get',
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/invoices`,
//       headers: getAuthHeaders(),
//     };
//     const response = await axios(config);
//     return { success: true, data: response.data.invoices, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     // @ts-expect-error response.data is not typed
//     return { success: false, status: axiosError.response?.status, message: axiosError.response?.data?.message || 'Failed to fetch invoices' };
//   }
// }

// export async function downloadMyInvoicePdf(id: string, filename: string): Promise<ApiResponse<null>> {
//   try {
//     const response = await axios({
//       method: 'get',
//       url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/invoices/${id}/pdf`,
//       headers: getAuthHeaders(),
//       responseType: 'blob',
//     });
//     await saveFile(new Blob([response.data], { type: 'application/pdf' }), `${filename}.pdf`);
//     return { success: true, data: null, status: response.status };
//   } catch (error) {
//     const axiosError = error as AxiosError;
//     return { success: false, status: axiosError.response?.status, message: 'Failed to download invoice PDF' };
//   }
// }

// export const getFeeStructures = () => crudRequest('get', '/admin/feeStructure/all');
// export const getActiveFeeStructures = () => crudRequest('get', '/admin/feeStructure/getActive');
// export const addFeeStructure = (data: unknown) => crudRequest('post', '/admin/feeStructure/add', data);
// export const updateFeeStructure = (id: string, data: unknown) => crudRequest('put', `/admin/feeStructure/update/${id}`, data);
// export const deleteFeeStructure = (id: string) => crudRequest('delete', `/admin/feeStructure/delete/${id}`);

// export const assignFee = (data: unknown) => crudRequest('post', '/admin/fee/assign', data);
// export const getStudentFeeByAdmin = (studentId: string) => crudRequest('get', `/admin/fee/student/${studentId}`);
// export const getPaymentsByStudent = (studentId: string) => crudRequest('get', `/admin/fee/payments/${studentId}`);
// export const recordFeePayment = (data: unknown) => crudRequest('post', '/admin/fee/pay', data);
// export const getFeeDues = (queryString?: string) =>
//   crudRequest('get', `/admin/fee/dues${queryString ? `?${queryString}` : ''}`);
// export const getFeeReports = (queryString?: string) =>
//   crudRequest('get', `/admin/fee/reports${queryString ? `?${queryString}` : ''}`);

// export const getMyFee = () => crudRequest('get', '/student/fee/my');
// export const getMyFeePayments = () => crudRequest('get', '/student/fee/my/payments');

// const publicRequest = async <T>(method: 'get' | 'post', path: string, pick: (body: any) => T, data?: unknown): Promise<ApiResponse<T>> => {
//   try {
//     const response = await axios({ method, url: `${import.meta.env.VITE_SERVER_LINK}${path}`, data });
//     return { success: true, data: pick(response.data), status: response.status };
//   } catch (error) {
//     const response = (error as AxiosError<{ message?: string }>).response;
//     return {
//       success: false,
//       status: response?.status,
//       message: response?.data?.message || 'No internet connection. Please check it and try again.',
//     };
//   }
// };

// export const findInstitute = (code: string, by: 'code' | 'address' = 'code') =>
//   publicRequest<SavedInstitute>('get', `/institute/${encodeURIComponent(code)}?by=${by}`, (body) => body.institute);

// export const bookDemo = (form: { name: string; institute: string; phone: string; city: string }) =>
//   publicRequest<null>('post', '/demo-requests', () => null, form);




import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

import { getAuthHeaders } from '../utils/authHeader';
import { refreshHeaders, saveFile, saveRefreshToken, type SavedInstitute } from '../utils/phoneApp';

export interface OrganizationInfo {
  _id: string;
  name: string;
  slug?: string;
  code?: string;
  logoUrl?: string;
  websiteEnabled?: boolean;
}

export interface ValidateTokenResult {
  isValid: boolean;
  offline?: boolean;
  role?: string;
  user?: { permissions?: Record<string, boolean>;[key: string]: unknown };
  organization?: OrganizationInfo | null;
}

axios.defaults.withCredentials = true;

const AUTH_ROUTES = ['/auth/refresh', '/auth/getLoggedInUser', '/auth/verifyOtp', '/auth/resendOtp', '/auth/logout'];

let refreshing: Promise<string> | null = null;

const refreshAuthToken = () => {
  refreshing ??= refreshHeaders()
    .then((headers) => axios.post(`${import.meta.env.VITE_SERVER_LINK}/auth/refresh`, {}, { headers }))
    .then(({ data }) => {
      window.localStorage.setItem('authToken', data.authToken);
      return data.authToken as string;
    })
    .catch((error) => {
      if ([401, 403].includes(error.response?.status)) window.localStorage.removeItem('authToken');
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const canRefresh =
      error.response?.status === 401 &&
      request &&
      !request._retry &&
      !AUTH_ROUTES.some((route) => request.url?.includes(route));
    if (!canRefresh) return Promise.reject(error);

    request._retry = true;
    request.headers['Authorization'] = `Bearer ${await refreshAuthToken()}`;
    return axios(request);
  }
);

interface LoginPayload {
  name?: string;
  dob?: string;
  phoneNumber?: string;
  currentClass?: string;
  enrollmentNumber?: string;
  password: string;
  role: 'student' | 'admin' | 'superadmin';
}

interface SendOtpPayload {
  email: string;
}

interface VerifyOtpPayload {
  otp: string;
  email: string;
  name?: string;
  dob?: string;
  currentClass?: string;
  phoneNumber?: string;
  enrollmentNumber?: string;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  status?: number;
  message?: string;
  authToken?: string;
  role?: string;
  count?: number;
  admins?: unknown[];
  admin?: unknown;
  error?: unknown;
  pagination?: any;
}

export async function getLoggedInUser(formData: LoginPayload): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/auth/getLoggedInUser`,
      data: formData,
      headers: getAuthHeaders()
    };

    const response = await axios(config);

    if (response.status === 200) {
      if (response.data.authToken) {
        window.localStorage.setItem("authToken", response.data.authToken);
        await saveRefreshToken(response.data.refreshToken);
      } else {
        window.localStorage.setItem("authEmail", response.data.email);
      }
      return {
        success: true,
        data: response.data,
        status: response.status
      };
    }

    return { success: false, status: response.status };

  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    const msg = axiosError.response?.data?.message || axiosError.message;
    return {
      success: false,
      status: axiosError.response ? axiosError.response.status : 500,
      message: msg
    };
  }
}

export async function resendOtp(payload: SendOtpPayload): Promise<ApiResponse<{ otp: string }>> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/auth/resendOtp`,
      data: payload,
      headers: getAuthHeaders()
    };

    const response = await axios(config);

    if (response.status === 201 || response.status === 200) {
      return {
        success: true,
        data: response.data,
        status: response.status
      };
    }

    return { success: false, status: response.status };

  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    const msg = axiosError.response?.data?.message || axiosError.message;
    return {
      success: false,
      status: axiosError.response ? axiosError.response.status : 500,
      message: msg
    };
  }
}

export async function verifyOtp(payload: VerifyOtpPayload): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/auth/verifyOtp`,
      data: payload,
      headers: getAuthHeaders()
    };

    const response = await axios(config);

    if (response.status === 201 || response.status === 200) {
      if (response.data.authToken) {
        window.localStorage.setItem("authToken", response.data.authToken);
        await saveRefreshToken(response.data.refreshToken);
        window.localStorage.removeItem("authEmail");
      }
      return {
        success: true,
        status: response.status
      };
    }

    return { success: false, status: response.status };

  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    const msg = axiosError.response?.data?.message || axiosError.message;
    return {
      success: false,
      status: axiosError.response ? axiosError.response.status : 500,
      message: msg
    };
  }
}
export async function validateToken(): Promise<ValidateTokenResult> {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/auth/verifyToken`,
      headers: getAuthHeaders(),
    };

    const response = await axios(config);
    if (response.status === 200 && response.data.success) {
      return {
        isValid: true,
        role: response.data.role,
        user: response.data.user,
        organization: response.data.organization ?? null,
      };
    }
    return { isValid: false };
  } catch (error) {
    const status = (error as AxiosError).response?.status;
    return { isValid: false, offline: !status || status >= 500 || status === 429 };
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await axios.post(`${import.meta.env.VITE_SERVER_LINK}/auth/logout`, {}, { headers: await refreshHeaders() });
  } catch (error) {
    console.error('Error logging out on server:', error);
  }
  await saveRefreshToken(null);
}

export interface GetStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  currentClass?: string;
  stream?: string;
  targetExams?: string[];
  isActive?: string;
}

export async function getStudents(params?: GetStudentsParams): Promise<ApiResponse> {
  try {
    let url = `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/getAllStudents`;

    if (params) {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.search) queryParams.append('search', params.search);
      if (params.currentClass && params.currentClass !== 'All') queryParams.append('currentClass', params.currentClass);
      if (params.stream && params.stream !== 'All') queryParams.append('stream', params.stream);
      if (params.targetExams && params.targetExams.length > 0) queryParams.append('targetExams', params.targetExams.join(','));
      if (params.isActive && params.isActive !== 'All') {
        queryParams.append('isActive', params.isActive === 'Active' ? 'true' : 'false');
      }

      const queryString = queryParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    const config: AxiosRequestConfig = {
      method: "get",
      url,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    if (response.status === 200) {
      return {
        success: true,
        data: response.data.data ? response.data.data : response.data,
        pagination: response.data.pagination,
        status: response.status
      };
    }
    return { success: false, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    const msg = axiosError.response?.data?.message || axiosError.message;
    return {
      success: false,
      status: axiosError.response ? axiosError.response.status : 500,
      message: msg
    };
  }
}

export interface UploadedStudentPhoto {
  url: string;
  publicId: string;
}

export async function uploadStudentProfilePhoto(
  file: File,
  options?: {
    previousUrl?: string;
    previousPublicId?: string;
    onProgress?: (pct: number) => void;
  }
): Promise<ApiResponse<UploadedStudentPhoto>> {
  try {
    const formData = new FormData();
    formData.append('image', file);
    if (options?.previousUrl) formData.append('previousUrl', options.previousUrl);
    if (options?.previousPublicId) formData.append('previousPublicId', options.previousPublicId);

    const authHeaders = getAuthHeaders() as Record<string, string>;
    const { 'Content-Type': _ignored, ...headersWithoutContentType } = authHeaders;

    const response = await axios.post(
      `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/upload-profile-photo`,
      formData,
      {
        headers: {
          ...headersWithoutContentType,
        },
        transformRequest: (data, headers) => {
          if (data instanceof FormData && headers) {
            delete headers['Content-Type'];
          }
          return data;
        },
        onUploadProgress: (event) => {
          if (event.total) {
            options?.onProgress?.(Math.round((event.loaded * 100) / event.total));
          }
        },
      }
    );

    const uploaded = (response.data?.data ?? response.data) as UploadedStudentPhoto;
    options?.onProgress?.(100);
    return { success: true, data: uploaded, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    return {
      success: false,
      status: axiosError.response?.status ?? 500,
      message: axiosError.response?.data?.message || axiosError.message || 'Profile photo upload failed',
    };
  }
}

export async function addStudent(studentData: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/add`,
      data: studentData,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Failed to add student" };
  }
}

export async function updateStudent(id: string, studentData: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "put",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/update/${id}`,
      data: studentData,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Failed to update student" };
  }
}

export async function toggleStudentStatus(id: string): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "put",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/toggle-status/${id}`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Failed to update status" };
  }
}

export async function bulkImportStudents(studentsArray: unknown[]): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/bulk-add`,
      data: { students: studentsArray },
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Import failed" };
  }
}

export async function deleteStudent(id: string): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "delete",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/studentControl/deleteStudent/${id}`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  }
  catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Failed to delete student" };
  }
}
export async function getStudent() {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/student/studentProfile/getStudent`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student details" };
  }
}


async function crudRequest(method: 'get' | 'post' | 'put' | 'delete', endpoint: string, data?: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method,
      url: `${import.meta.env.VITE_SERVER_LINK}${endpoint}`,
      data,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed in AxiosError
    return { success: false, message: axiosError.response?.data?.message || "Operation failed" };
  }
}

export const getStreams = () => crudRequest('get', '/admin/streamControl/all');
export const getActiveStreams = () => crudRequest('get', '/admin/streamControl/getActiveStreams');
export const addStream = (data: unknown) => crudRequest('post', '/admin/streamControl/add', data);
export const updateStream = (id: string, data: unknown) => crudRequest('put', `/admin/streamControl/update/${id}`, data);
export const deleteStream = (id: string) => crudRequest('delete', `/admin/streamControl/delete/${id}`);
export const getTargetExams = () => crudRequest('get', '/admin/targetExamControl/all');
export const addTargetExam = (data: unknown) => crudRequest('post', '/admin/targetExamControl/add', data);
export const updateTargetExam = (id: string, data: unknown) => crudRequest('put', `/admin/targetExamControl/update/${id}`, data);
export const deleteTargetExam = (id: string) => crudRequest('delete', `/admin/targetExamControl/delete/${id}`);
export const getActiveTargetExams = () => crudRequest('get', '/admin/targetExamControl/getActiveTargetExams');
export const getAllSubjects = () => crudRequest('get', '/admin/subjectControl/all');
export const addSubject = (data: unknown) => crudRequest('post', '/admin/subjectControl/add', data);
export const updateSubject = (id: string, data: unknown) => crudRequest('put', `/admin/subjectControl/update/${id}`, data);
export const deleteSubject = (id: string) => crudRequest('delete', `/admin/subjectControl/delete/${id}`);
export const getActiveSubjects = () => crudRequest('get', '/admin/subjectControl/getActiveSubjects');

export async function changePassword(passwordData: { current: string, new: string }): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/auth/changePassword`,
      data: passwordData,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to update password" };
  }
}

export async function getAdminDashboardDetails() {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/dashboard/getAdminDashboardDetails`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };

  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to fetch admin dashboard details" };
  }
}

export async function getAllAdmins(): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/getAllAdmins`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to fetch admins" };
  }
}

export async function updateAdminPermissions(id: string, permissions: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "put",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/updatePermissions/${id}`,
      data: { permissions },
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to update permissions" };
  }
}

export async function addAdmin(adminData: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "post",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/addAdmin`,
      data: adminData,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to add admin" };
  }
}

export async function updateAdminDetails(id: string, adminData: unknown): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "put",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/updateAdmin/${id}`,
      data: adminData,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to update admin" };
  }
}

export async function deleteAdmin(id: string): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "delete",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/control/deleteAdmin/${id}`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to delete admin" };
  }
}

export async function getStudentProfile(): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/getAllStudentProfiles`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student profile" };
  }
}

export async function getStudentNotices(): Promise<ApiResponse> {
  try {
    const config: AxiosRequestConfig = {
      method: "get",
      url: `${import.meta.env.VITE_SERVER_LINK}/student/notice`,
      headers: getAuthHeaders()
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, message: axiosError.response?.data?.message || "Failed to fetch student notices" };
  }
};


export interface UploadedLandingImage {
  url: string;
  publicId: string;
}

export async function uploadLandingImageToBackend(
  file: File,
  options: {
    section: 'hero' | 'faculty' | 'results' | 'gallery';
    previousUrl?: string;
    previousPublicId?: string;
    onProgress?: (pct: number) => void;
  }
): Promise<ApiResponse<UploadedLandingImage>> {
  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('section', options.section);
    if (options.previousUrl) formData.append('previousUrl', options.previousUrl);
    if (options.previousPublicId) formData.append('previousPublicId', options.previousPublicId);

    const authHeaders = getAuthHeaders() as Record<string, string>;
    const { 'Content-Type': _ignored, ...headersWithoutContentType } = authHeaders;

    const response = await axios.post(
      `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/upload-image`,
      formData,
      {
        headers: {
          ...headersWithoutContentType,
        },
        transformRequest: (data, headers) => {
          if (data instanceof FormData && headers) {
            delete headers['Content-Type'];
          }
          return data;
        },
        onUploadProgress: (event) => {
          if (event.total) {
            options.onProgress?.(Math.round((event.loaded * 100) / event.total));
          }
        },
      }
    );

    const uploaded = (response.data?.data ?? response.data) as UploadedLandingImage;
    options.onProgress?.(100);
    return { success: true, data: uploaded, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    return {
      success: false,
      status: axiosError.response?.status ?? 500,
      message: axiosError.response?.data?.message || axiosError.message || 'Image upload failed',
    };
  }
}

export async function deleteLandingImageFromBackend(params: {
  publicId?: string;
  url?: string;
  removeFromGallery?: boolean;
}): Promise<ApiResponse<null>> {
  try {
    const response = await axios.delete(
      `${import.meta.env.VITE_SERVER_LINK}/admin/landingPage/delete-image`,
      {
        headers: getAuthHeaders(),
        data: params,
      }
    );
    return { success: true, data: null, status: response.status, message: response.data?.message };
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    return {
      success: false,
      status: axiosError.response?.status ?? 500,
      message: axiosError.response?.data?.message || axiosError.message || 'Failed to delete image',
    };
  }
}

export const getLandingPage = () => crudRequest('get', '/landingPage');
export const updateLandingPage = (data: unknown) => crudRequest('post', '/admin/landingPage/update', data);







export interface BillingSubscription {
  id: string;
  planId: string | null;
  planName: string;
  planDescription: string;
  maxStudents: number | null;
  durationDays: number;
  oneTimePrice: number;
  monthlyMaintenance: number;
  maintenanceMonths: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'replaced' | 'cancelled';
  isTrial?: boolean;
  state: 'active' | 'expiring_soon' | 'expired' | 'replaced' | 'cancelled';
  totalDays: number;
  elapsedDays: number;
  daysRemaining: number;
  progressPercent: number;
  pricing: {
    subtotal: number; discountPercent: number; discountAmount: number;
    taxPercent: number; taxAmount: number; total: number; currency: string;
  };
  notes: string;
}

export interface BillingMonthlyRow {
  month: string;
  label: string;
  isCurrent: boolean;
  plans: string[];
  invoiced: number;
  paid: number;
}

export type PlanAccessState = 'none' | 'active' | 'expiring_soon' | 'grace' | 'read_only' | 'blocked';

export interface PlanStatus {
  state: PlanAccessState;
  isTrial: boolean;
  planName: string | null;
  maxStudents: number | null;
  endDate: string | null;
  readOnlyFrom: string | null;
  blockedFrom: string | null;
  daysLeft: number;
  activeStudents: number;
  canSeeBilling?: boolean;
  support: { email: string; phone: string };
}

export async function getPlanStatus(): Promise<PlanStatus | null> {
  try {
    const response = await axios.get(`${import.meta.env.VITE_SERVER_LINK}/admin/billing/status`, { headers: getAuthHeaders() });
    return response.data.plan as PlanStatus;
  } catch {
    return null;
  }
}

export interface BillingSummary {
  plan?: PlanStatus;
  currentSubscription: BillingSubscription | null;
  subscriptions: BillingSubscription[];
  monthly: BillingMonthlyRow[];
  invoiceSummary: { count: number; totalInvoiced: number; totalPaid: number; outstanding: number; upcoming?: number; balance?: number; overdueCount: number };
}

export async function getBillingSummary(): Promise<ApiResponse<BillingSummary>> {
  try {
    const config: AxiosRequestConfig = {
      method: 'get',
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/summary`,
      headers: getAuthHeaders(),
    };
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, status: axiosError.response?.status, message: axiosError.response?.data?.message || 'Failed to fetch billing summary' };
  }
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  status: 'draft' | 'issued' | 'paid' | 'void';
  issueDate: string;
  dueDate: string | null;
  paidAt: string | null;
  total: number;
  currency: string;
}

export async function getMyInvoices(): Promise<ApiResponse<BillingInvoice[]>> {
  try {
    const config: AxiosRequestConfig = {
      method: 'get',
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/invoices`,
      headers: getAuthHeaders(),
    };
    const response = await axios(config);
    return { success: true, data: response.data.invoices, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    // @ts-expect-error response.data is not typed
    return { success: false, status: axiosError.response?.status, message: axiosError.response?.data?.message || 'Failed to fetch invoices' };
  }
}

export async function downloadMyInvoicePdf(id: string, filename: string): Promise<ApiResponse<null>> {
  try {
    const response = await axios({
      method: 'get',
      url: `${import.meta.env.VITE_SERVER_LINK}/admin/billing/invoices/${id}/pdf`,
      headers: getAuthHeaders(),
      responseType: 'blob',
    });
    await saveFile(new Blob([response.data], { type: 'application/pdf' }), `${filename}.pdf`);
    return { success: true, data: null, status: response.status };
  } catch (error) {
    const axiosError = error as AxiosError;
    return { success: false, status: axiosError.response?.status, message: 'Failed to download invoice PDF' };
  }
}

export const getFeeStructures = () => crudRequest('get', '/admin/feeStructure/all');
export const getActiveFeeStructures = () => crudRequest('get', '/admin/feeStructure/getActive');
export const addFeeStructure = (data: unknown) => crudRequest('post', '/admin/feeStructure/add', data);
export const updateFeeStructure = (id: string, data: unknown) => crudRequest('put', `/admin/feeStructure/update/${id}`, data);
export const deleteFeeStructure = (id: string) => crudRequest('delete', `/admin/feeStructure/delete/${id}`);

export const assignFee = (data: unknown) => crudRequest('post', '/admin/fee/assign', data);
export const getStudentFeeByAdmin = (studentId: string) => crudRequest('get', `/admin/fee/student/${studentId}`);
export const getPaymentsByStudent = (studentId: string) => crudRequest('get', `/admin/fee/payments/${studentId}`);
export const recordFeePayment = (data: unknown) => crudRequest('post', '/admin/fee/pay', data);
export const getFeeDues = (queryString?: string) =>
  crudRequest('get', `/admin/fee/dues${queryString ? `?${queryString}` : ''}`);
export const getFeeReports = (queryString?: string) =>
  crudRequest('get', `/admin/fee/reports${queryString ? `?${queryString}` : ''}`);

export const getMyFee = () => crudRequest('get', '/student/fee/my');
export const getMyFeePayments = () => crudRequest('get', '/student/fee/my/payments');

const publicRequest = async <T>(method: 'get' | 'post', path: string, pick: (body: any) => T, data?: unknown): Promise<ApiResponse<T>> => {
  try {
    const response = await axios({ method, url: `${import.meta.env.VITE_SERVER_LINK}${path}`, data });
    return { success: true, data: pick(response.data), status: response.status };
  } catch (error) {
    const response = (error as AxiosError<{ message?: string }>).response;
    return {
      success: false,
      status: response?.status,
      message: response?.data?.message || 'No internet connection. Please check it and try again.',
    };
  }
};

export const findInstitute = (code: string, by: 'code' | 'address' = 'code') =>
  publicRequest<SavedInstitute>('get', `/institute/${encodeURIComponent(code)}?by=${by}`, (body) => body.institute);

export const bookDemo = (form: { name: string; institute: string; phone: string; city: string }) =>
  publicRequest<null>('post', '/demo-requests', () => null, form);