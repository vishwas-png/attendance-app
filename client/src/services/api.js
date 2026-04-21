import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

API.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

// Auth
export const signupUser = (data) => API.post('/auth/signup', data);
export const loginUser  = (data) => API.post('/auth/login', data);

// Dashboards
export const fetchTeacherDashboard = () => API.get('/dashboard/teacher');
export const fetchStudentDashboard  = () => API.get('/dashboard/student');

// Attendance
export const getCourseStudents             = (courseId) => API.get(`/attendance/course/${courseId}/students`);
export const markAttendance                = (data)     => API.post('/attendance/mark', data);
export const getStudentAttendanceForCourse = (courseId) => API.get(`/attendance/student/${courseId}`);

// Session (Proxy Prevention)
export const startSession         = (data)      => API.post('/session/start', data);
export const closeSession         = (data)      => API.post('/session/close', data);
export const overrideAttendance   = (data)      => API.post('/session/override', data);
export const getSessionResults    = (sessionId) => API.get(`/session/results/${sessionId}`);
export const getActiveSession     = (courseId)  => API.get(`/session/active/${courseId}`);
export const submitLocationCheck  = (data)      => API.post('/session/location-check', data);