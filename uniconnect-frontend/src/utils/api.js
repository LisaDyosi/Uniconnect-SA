import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  adminLogin: (credentials) => api.post('/auth/admin/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
};

export const studentAPI = {
  getProfile: () => api.get('/student/profile'),
  updateProfile: (data) => api.put('/student/profile', data),
  getCompleteProfile: () => api.get('/student/complete-profile'),
  getExtraProfile: () => api.get('/student/profile/extra'),
  updateExtraProfile: (data) => api.put('/student/profile/extra', data),
  getProfileDocuments: () => api.get('/student/profile/documents'),
  uploadProfileDocument: (docType, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/student/profile/documents?docType=${docType}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
};

export const resultsAPI = {
  getResults: () => api.get('/results'),
  addResult: (data) => api.post('/results', data),
  deleteResult: (id) => api.delete(`/results/${id}`),
  
  // Updated upload document endpoint - FIXED
  uploadDocument: (formData) => {
    return api.post('/student/upload-document', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  
  // Get all student documents including matric certificate
  getDocuments: () => {
    return api.get('/student/documents');
  }
};

export const universitiesAPI = {
  getUniversities: () => api.get('/courses/universities'),
  getCourses: (universityId) => api.get(`/courses/universities/${universityId}/courses`),
  getEligibleCourses: () => api.get('/courses/eligible-courses'),
};

export const applicationsAPI = {
  getMyApplications: (studentId) => api.get(`/applications/student/${studentId}`),
  getApplication: (id) => api.get(`/applications/${id}`),
  submitApplication: (data) => api.post('/applications', data),
  updateApplication: (id, data) => api.put(`/applications/${id}`, data),
  uploadDocument: (applicationId, formData) =>
    api.post(`/applications/${applicationId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
    uploadProofOfPayment: (applicationId, formData) =>
  api.post(`/applications/${applicationId}/proof-of-payment`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),

};

export const adminAPI = {
  getApplications: (params) => api.get("/admin/applications", { params }),
  getApplicationById: (id) => api.get(`/admin/applications/${id}`),
  updateApplicationStatus: (id, payload) => api.put(`/admin/applications/${id}/status`, payload),
  exportApplications: () => api.get("/admin/applications/export/data", { responseType: "blob" }),
  getStats: () => api.get("/admin/applications/stats/overview"),
  getStudents: (params) => api.get("/admin/students", { params }),
  getStudentById: (id) => api.get(`/admin/students/${id}`),
  updateStudent: (id, payload) => api.put(`/admin/students/${id}`, payload),
  getUniversities: (params) => api.get("/admin/universities", { params }),
  createUniversity: (payload) => api.post("/admin/universities", payload),
  updateUniversity: (id, payload) => api.put(`/admin/universities/${id}`, payload),
  deleteUniversity: (id) => api.delete(`/admin/universities/${id}`),
  getApplicationDocuments: (applicationId) => 
    api.get(`/admin/applications/${applicationId}/documents`),
  getApplicationDocuments: (id) => api.get(`/admin/applications/${id}/documents`),

  getStudentDocuments: (studentId) => 
    api.get(`/admin/students/${studentId}/documents`),
  getAllDocuments: (studentId, applicationId) => 
    api.get(`/admin/documents?studentId=${studentId}&applicationId=${applicationId}`),
};

export const studentDocumentsAPI = {
  getMyDocuments: () => api.get("/student-documents/me"),
  uploadMyDocument: (formData) =>
    api.post("/student-documents/me/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};


export default api;