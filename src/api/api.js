import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://studylk-backend.onrender.com/api',
  timeout: 30000,
})


let isRefreshing = false
let failedQueue = []

function processQueue(error, token = null) {
  failedQueue.forEach(prom => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

function getRequestRole(url = '') {
  if (url.startsWith('/admin/')) return 'admin'
  if (url.startsWith('/tutor/')) return 'tutor'
  return 'student'
}

function getAccessToken(url = '') {
  const role = getRequestRole(url)
  if (role === 'admin') {
    return localStorage.getItem('adminAccessToken') || localStorage.getItem('tutorAccessToken')
  }
  if (role === 'tutor') {
    return localStorage.getItem('tutorAccessToken') || localStorage.getItem('adminAccessToken')
  }
  return localStorage.getItem('studentAccessToken')
}

function getRefreshToken(url = '') {
  const role = getRequestRole(url)
  if (role === 'admin') {
    return localStorage.getItem('adminRefreshToken') || localStorage.getItem('tutorRefreshToken')
  }
  if (role === 'tutor') {
    return localStorage.getItem('tutorRefreshToken') || localStorage.getItem('adminRefreshToken')
  }
  return localStorage.getItem('studentRefreshToken')
}

function saveAccessToken(url = '', token) {
  const role = getRequestRole(url)
  if (role === 'admin') {
    if (localStorage.getItem('adminAccessToken')) {
      localStorage.setItem('adminAccessToken', token)
    } else {
      localStorage.setItem('tutorAccessToken', token)
    }
  } else if (role === 'tutor') {
    localStorage.setItem('tutorAccessToken', token)
  } else {
    localStorage.setItem('studentAccessToken', token)
  }
}

function logoutUser(url = '') {
  const role = getRequestRole(url)
  if (role === 'admin') {
    if (localStorage.getItem('adminAccessToken')) {
      localStorage.removeItem('adminAccessToken')
      localStorage.removeItem('adminRefreshToken')
      localStorage.removeItem('adminUser')
      window.location.href = '/admin/login'
    } else {
      localStorage.removeItem('tutorAccessToken')
      localStorage.removeItem('tutorRefreshToken')
      localStorage.removeItem('tutorUser')
      window.location.href = '/tutor/login'
    }
  } else if (role === 'tutor') {
    localStorage.removeItem('tutorAccessToken')
    localStorage.removeItem('tutorRefreshToken')
    localStorage.removeItem('tutorUser')
    window.location.href = '/tutor/login'
  } else {
    localStorage.removeItem('studentAccessToken')
    localStorage.removeItem('studentRefreshToken')
    localStorage.removeItem('studentUser')
    window.location.href = '/login'
  }
}

api.interceptors.request.use(config => {
  const token = getAccessToken(config.url)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry ||
      originalRequest?.url === '/token/refresh/'
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    const refreshToken = getRefreshToken(originalRequest.url)

    if (!refreshToken) {
      logoutUser(originalRequest.url)
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then(token => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return api(originalRequest)
      })
    }

    isRefreshing = true

    try {
      const res = await api.post('/token/refresh/', {
        refresh: refreshToken,
      })

      const newAccessToken = res.data.access

      saveAccessToken(originalRequest.url, newAccessToken)

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`

      processQueue(null, newAccessToken)

      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      logoutUser(originalRequest.url)
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

function studentAuthHeader() {
  const token = localStorage.getItem('studentAccessToken')

  return token
    ? { Authorization: `Bearer ${token}` }
    : {}
}

function adminAuthHeader() {
  const token = localStorage.getItem('adminAccessToken') || localStorage.getItem('tutorAccessToken')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function tutorAuthHeader() {
  const token = localStorage.getItem('tutorAccessToken') || localStorage.getItem('adminAccessToken')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Public APIs
export const getStreams = () => api.get('/streams/')

export const getSubjects = streamId =>
  api.get(`/streams/${streamId}/subjects/`)

export const getCourses = (streamId, subjectId) =>
  api.get(`/streams/${streamId}/${subjectId}/courses/`)

export const getCourseDetail = (streamId, subjectId, courseId) =>
  api.get(`/streams/${streamId}/${subjectId}/courses/${courseId}/`)

// Student auth
export const studentRegister = data =>
  api.post('/students/register/', data)

export const studentVerifyEmail = data =>
  api.post('/students/verify-email/', data)

export const studentResendVerification = data =>
  api.post('/students/resend-verification/', data)

export const studentLogin = data =>
  api.post('/students/login/', data)

export const studentGoogleAuth = credential =>
  api.post('/students/google-auth/', { credential })


export const studentProfile = () =>
  api.get('/students/profile/', {
    headers: studentAuthHeader(),
  })

export const updateStudentProfile = data =>
  api.patch('/students/profile/', data, {
    headers: studentAuthHeader(),
  })

export const studentMyCourses = () =>
  api.get('/students/my-courses/', {
    headers: studentAuthHeader(),
  })

// Enrollment
export const createEnrollment = data =>
  api.post('/enrollments/', data, {
    headers: studentAuthHeader(),
  })

// Student materials
export const studentCourseMaterials = courseId =>
  api.get(`/students/courses/${courseId}/materials/`, {
    headers: studentAuthHeader(),
  })

// Student daily questions
export const studentDailyQuestions = courseId =>
  api.get(`/students/courses/${courseId}/daily-questions/`, {
    headers: studentAuthHeader(),
  })

export const studentSubmitDailyQuestion = data =>
  api.post('/students/daily-questions/submit/', data, {
    headers: studentAuthHeader(),
  })

// Student topic practice
export const getCourseTopics = courseId =>
  api.get(`/students/courses/${courseId}/topics/`, {
    headers: studentAuthHeader(),
  })

export const getTopicQuestions = topicId =>
  api.get(`/students/topics/${topicId}/questions/`, {
    headers: studentAuthHeader(),
  })

export function submitTopicQuestion(data) {
  return api.post('/students/topic-questions/submit/', data, {
    headers: studentAuthHeader(),
  })
}

// Student question papers
export const studentQuestionPapers = courseId =>
  api.get(`/students/courses/${courseId}/papers/`, {
    headers: studentAuthHeader(),
  })

export const studentStartPaper = paperId =>
  api.post(
    `/students/papers/${paperId}/start/`,
    {},
    {
      headers: studentAuthHeader(),
    }
  )

export const studentSubmitPaper = (attemptId, data) =>
  api.post(`/students/paper-attempts/${attemptId}/submit/`, data, {
    headers: studentAuthHeader(),
  })

export const studentPaperResult = attemptId =>
  api.get(`/students/paper-attempts/${attemptId}/result/`, {
    headers: studentAuthHeader(),
  })

// Tutor APIs
export const tutorLogin = data =>
  api.post('/tutor/login/', data)

export const tutorGetProfile = () =>
  api.get('/tutor/profile/', {
    headers: tutorAuthHeader(),
  })

export const tutorUpdateProfile = data =>
  api.patch('/tutor/profile/', data, {
    headers: tutorAuthHeader(),
  })

export const tutorGetAssignedCourses = () =>
  api.get('/tutor/courses/', {
    headers: tutorAuthHeader(),
  })

// Admin Tutors Management
export const adminGetTutors = () =>
  api.get('/admin/tutors/', {
    headers: adminAuthHeader(),
  })

export const adminCreateTutor = data =>
  api.post('/admin/tutors/', data, {
    headers: adminAuthHeader(),
  })

export const adminGetTutorDetail = id =>
  api.get(`/admin/tutors/${id}/`, {
    headers: adminAuthHeader(),
  })

export const adminUpdateTutor = (id, data) =>
  api.patch(`/admin/tutors/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteTutor = id =>
  api.delete(`/admin/tutors/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin auth
export const adminLogin = data =>
  api.post('/admin/login/', data)

// Admin courses
export const adminGetCourses = () =>
  api.get('/admin/courses/', {
    headers: adminAuthHeader(),
  })

export const adminGetCourseDetail = id =>
  api.get(`/admin/courses/${id}/`, {
    headers: adminAuthHeader(),
  })

export const adminCreateCourse = data =>
  api.post('/admin/courses/', data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateCourse = (id, data) =>
  api.put(`/admin/courses/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteCourse = id =>
  api.delete(`/admin/courses/${id}/`, {
    headers: adminAuthHeader(),
  })

export const adminGetSubjects = () =>
  api.get('/admin/subjects/', {
    headers: adminAuthHeader(),
  })

export const adminGetTeachers = () =>
  api.get('/admin/teachers/', {
    headers: adminAuthHeader(),
  })

export const adminGetRegistrations = () =>
  api.get('/admin/registrations/', {
    headers: adminAuthHeader(),
  })

// Admin enrollments
export const adminGetEnrollments = () =>
  api.get('/admin/enrollments/', {
    headers: adminAuthHeader(),
  })

export const adminApproveEnrollment = id =>
  api.post(
    `/admin/enrollments/${id}/approve/`,
    {},
    {
      headers: adminAuthHeader(),
    }
  )

export const adminRejectEnrollment = (id, data = {}) =>
  api.post(`/admin/enrollments/${id}/reject/`, data, {
    headers: adminAuthHeader(),
  })

export const adminGetApprovedStudents = () =>
  api.get('/admin/approved-students/', {
    headers: adminAuthHeader(),
  })

// Admin materials
export const adminGetMaterials = () =>
  api.get('/admin/materials/', {
    headers: adminAuthHeader(),
  })

export const adminCreateMaterial = data =>
  api.post('/admin/materials/', data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminUpdateMaterial = (id, data) =>
  api.put(`/admin/materials/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminDeleteMaterial = id =>
  api.delete(`/admin/materials/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin daily questions
export const adminGetDailyQuestions = () =>
  api.get('/admin/daily-questions/', {
    headers: adminAuthHeader(),
  })

export const adminCreateDailyQuestion = data =>
  api.post('/admin/daily-questions/', data, {
    headers: {
      ...adminAuthHeader(),
      ...(data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}),
    },
  })

export const adminUpdateDailyQuestion = (id, data) =>
  api.put(`/admin/daily-questions/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      ...(data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}),
    },
  })

export const adminDeleteDailyQuestion = id =>
  api.delete(`/admin/daily-questions/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin question papers
export const adminGetQuestionPapers = () =>
  api.get('/admin/question-papers/', {
    headers: adminAuthHeader(),
  })

export const adminCreateQuestionPaper = data =>
  api.post('/admin/question-papers/', data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateQuestionPaper = (id, data) =>
  api.put(`/admin/question-papers/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteQuestionPaper = id =>
  api.delete(`/admin/question-papers/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin paper questions
export const adminGetPaperQuestions = paperId =>
  api.get(`/admin/question-papers/${paperId}/questions/`, {
    headers: adminAuthHeader(),
  })

export const adminCreatePaperQuestion = (paperId, data) =>
  api.post(`/admin/question-papers/${paperId}/questions/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdatePaperQuestion = (id, data) =>
  api.put(`/admin/paper-questions/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeletePaperQuestion = id =>
  api.delete(`/admin/paper-questions/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin topic practice
export const adminGetTopics = () =>
  api.get('/admin/topics/', {
    headers: adminAuthHeader(),
  })

export const adminCreateTopic = data =>
  api.post('/admin/topics/', data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateTopic = (id, data) =>
  api.put(`/admin/topics/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteTopic = id =>
  api.delete(`/admin/topics/${id}/`, {
    headers: adminAuthHeader(),
  })

export const adminGetTopicQuestions = topicId =>
  api.get(`/admin/topics/${topicId}/questions/`, {
    headers: adminAuthHeader(),
  })

export const adminCreateTopicQuestion = (topicId, data) =>
  api.post(`/admin/topics/${topicId}/questions/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateTopicQuestion = (id, data) =>
  api.put(`/admin/topic-questions/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteTopicQuestion = id =>
  api.delete(`/admin/topic-questions/${id}/`, {
    headers: adminAuthHeader(),
  })

// Student theory
export const getSubjectTopics = courseId =>
  api.get(`/students/courses/${courseId}/theory/topics/`, {
    headers: studentAuthHeader(),
  })

export const getTopicTheorySections = topicId =>
  api.get(`/students/theory/topics/${topicId}/sections/`, {
    headers: studentAuthHeader(),
  })

// Admin theory topics
export const adminGetTheoryTopics = () =>
  api.get('/admin/theory-topics/', {
    headers: adminAuthHeader(),
  })

export const adminCreateTheoryTopic = data =>
  api.post('/admin/theory-topics/', data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateTheoryTopic = (id, data) =>
  api.put(`/admin/theory-topics/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteTheoryTopic = id =>
  api.delete(`/admin/theory-topics/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin theory sections
export const adminGetTheorySections = topicId =>
  api.get(`/admin/theory-topics/${topicId}/sections/`, {
    headers: adminAuthHeader(),
  })

export const adminCreateTheorySection = (topicId, data) =>
  api.post(`/admin/theory-topics/${topicId}/sections/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdateTheorySection = (id, data) =>
  api.put(`/admin/theory-sections/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeleteTheorySection = id =>
  api.delete(`/admin/theory-sections/${id}/`, {
    headers: adminAuthHeader(),
  })

// ─────────────────────────────────────────────────────────────────────────────
// PAST PAPERS — add these functions to your existing api.js
// ─────────────────────────────────────────────────────────────────────────────

// Student past papers: list years + parts for a course
// Expected response shape:
// [
//   {
//     year: 2023,
//     papers: [
//       { id: 1, part_number: 1, part_label: "Part 1 – MCQ", question_count: 50, is_mcq: true },
//       { id: 2, part_number: 2, part_label: "Part 2 – Essay", question_count: 6, is_mcq: false }
//     ]
//   },
//   ...
// ]
export const getPastPaperYears = courseId =>
  api.get(`/students/courses/${courseId}/past-papers/`, {
    headers: studentAuthHeader(),
  })


// Student past paper questions: questions + existing MCQ attempts for a single paper part
// Expected response shape:
// {
//   paper: { id, part_number, part_label, year, is_mcq },
//   questions: [
//     // For MCQ (is_mcq: true):
//     {
//       id, question_text,
//       option_a, option_b, option_c, option_d, option_e,
//       correct_answer,   // 'A' | 'B' | 'C' | 'D' | 'E'
//       explanation       // optional
//     },
//     // For Essay (is_mcq: false):
//     {
//       id, question_text,
//       marks,            // optional integer
//       answer,           // long model answer string
//       sub_questions: [  // optional array
//         { text, marks, answer }
//       ]
//     }
//   ],
//   attempts: [           // only relevant for MCQ parts
//     { question: <questionId>, selected_answer: 'A' }
//   ]
// }
export const getPastPaperQuestions = paperId =>
  api.get(`/students/past-papers/${paperId}/questions/`, {
    headers: studentAuthHeader(),
  })


// Submit a MCQ answer for a past paper question (saves attempt)
// Payload: { question_id: <id>, selected_answer: 'A' | ... }
export const submitPastPaperMCQ = data =>
  api.post('/students/past-paper-questions/submit/', data, {
    headers: studentAuthHeader(),
  })  


// ─────────────────────────────────────────────────────────────────────────────
// PAST PAPERS — ADMIN — add these functions to your existing api.js
// (Place alongside your other admin functions, e.g. after adminDeleteTheorySection)
// ─────────────────────────────────────────────────────────────────────────────

// Admin past papers (paper parts: year + part_number + is_mcq)
export const adminGetPastPapers = () =>
  api.get('/admin/past-papers/', {
    headers: adminAuthHeader(),
  })

export const adminGetPastPaper = id =>
  api.get(`/admin/past-papers/${id}/`, {
    headers: adminAuthHeader(),
  })

export const adminCreatePastPaper = data =>
  api.post('/admin/past-papers/', data, {
    headers: adminAuthHeader(),
  })

export const adminUpdatePastPaper = (id, data) =>
  api.put(`/admin/past-papers/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeletePastPaper = id =>
  api.delete(`/admin/past-papers/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin past paper — MCQ questions
export const adminGetPastPaperMCQQuestions = paperId =>
  api.get(`/admin/past-papers/${paperId}/mcq-questions/`, {
    headers: adminAuthHeader(),
  })

export const adminCreatePastPaperMCQQuestion = (paperId, data) =>
  api.post(`/admin/past-papers/${paperId}/mcq-questions/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdatePastPaperMCQQuestion = (id, data) =>
  api.put(`/admin/past-paper-mcq-questions/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeletePastPaperMCQQuestion = id =>
  api.delete(`/admin/past-paper-mcq-questions/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin past paper — Essay questions
export const adminGetPastPaperEssayQuestions = paperId =>
  api.get(`/admin/past-papers/${paperId}/essay-questions/`, {
    headers: adminAuthHeader(),
  })

export const adminCreatePastPaperEssayQuestion = (paperId, data) =>
  api.post(`/admin/past-papers/${paperId}/essay-questions/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdatePastPaperEssayQuestion = (id, data) =>
  api.put(`/admin/past-paper-essay-questions/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeletePastPaperEssayQuestion = id =>
  api.delete(`/admin/past-paper-essay-questions/${id}/`, {
    headers: adminAuthHeader(),
  })

// Admin past paper — Essay sub-questions
export const adminCreatePastPaperEssaySubQuestion = (essayQuestionId, data) =>
  api.post(`/admin/past-paper-essay-questions/${essayQuestionId}/sub-questions/`, data, {
    headers: adminAuthHeader(),
  })

export const adminUpdatePastPaperEssaySubQuestion = (id, data) =>
  api.put(`/admin/past-paper-essay-subquestions/${id}/`, data, {
    headers: adminAuthHeader(),
  })

export const adminDeletePastPaperEssaySubQuestion = id =>
  api.delete(`/admin/past-paper-essay-subquestions/${id}/`, {
    headers: adminAuthHeader(),
  })

// ─────────────────────────────────────────────────────────────────────────────
// EXPLORE PAST PAPERS — public, no-login archive (separate from the
// enrolled-course PAST PAPERS section above)
// ─────────────────────────────────────────────────────────────────────────────

// Grades: O/L, A/L, Grade 5, etc.
// Response: [{ id, name, full_name, hasStreams, subjectCount }, ...]
export const getExploreGrades = () =>
  api.get('/explore/grades/')

// Streams under a grade (currently only A/L has streams)
// Response: [{ id, grade, name, icon, desc, subjectCount }, ...]
export const getExploreStreams = gradeId =>
  api.get(`/explore/grades/${gradeId}/streams/`)

// Subjects — pass streamId for A/L, omit it for O/L & Grade 5
// Response: [{ id, name, icon, grade, stream, paperCount }, ...]
export const getExploreSubjects = (gradeId, streamId = null) =>
  streamId
    ? api.get(`/explore/grades/${gradeId}/streams/${streamId}/subjects/`)
    : api.get(`/explore/grades/${gradeId}/subjects/`)

// Papers for a subject — pass streamId for A/L, omit it for O/L & Grade 5.
// filters: { year, medium, part } — all optional
// Response: [{ id, year, medium, part, pdfUrl, hasMcq }, ...]
export const getExplorePapers = (gradeId, subjectSlug, streamId = null, filters = {}) => {
  const path = streamId
    ? `/explore/grades/${gradeId}/streams/${streamId}/subjects/${subjectSlug}/papers/`
    : `/explore/grades/${gradeId}/subjects/${subjectSlug}/papers/`

  const params = {}
  if (filters.year && filters.year !== 'All') params.year = filters.year
  if (filters.medium && filters.medium !== 'All') params.medium = filters.medium
  if (filters.part && filters.part !== 'All') params.part = filters.part

  return api.get(path, { params })
}

// Single paper, including its MCQ practice questions (if any)
// Response: { id, year, medium, part, pdfUrl, hasMcq, mcq_questions: [...] }
export const getExplorePaperDetail = paperId =>
  api.get(`/explore/papers/${paperId}/`)

// Model Papers for a subject
// filters: { year, medium, difficulty }
export const getExploreModelPapers = (gradeId, subjectSlug, streamId = null, filters = {}) => {
  const path = streamId
    ? `/explore/grades/${gradeId}/streams/${streamId}/subjects/${subjectSlug}/model-papers/`
    : `/explore/grades/${gradeId}/subjects/${subjectSlug}/model-papers/`

  const params = {}
  if (filters.year && filters.year !== 'All') params.year = filters.year
  if (filters.medium && filters.medium !== 'All') params.medium = filters.medium
  if (filters.difficulty && filters.difficulty !== 'All') params.difficulty = filters.difficulty

  return api.get(path, { params })
}

// School Papers for a subject
// filters: { year, medium, term, school }
export const getExploreSchoolPapers = (gradeId, subjectSlug, streamId = null, filters = {}) => {
  const path = streamId
    ? `/explore/grades/${gradeId}/streams/${streamId}/subjects/${subjectSlug}/school-papers/`
    : `/explore/grades/${gradeId}/subjects/${subjectSlug}/school-papers/`

  const params = {}
  if (filters.year && filters.year !== 'All') params.year = filters.year
  if (filters.medium && filters.medium !== 'All') params.medium = filters.medium
  if (filters.term && filters.term !== 'All') params.term = filters.term
  if (filters.school && filters.school !== 'All') params.school = filters.school

  return api.get(path, { params })
}

// Notes for a subject
// filters: { note_type }
export const getExploreNotes = (gradeId, subjectSlug, streamId = null, filters = {}) => {
  const path = streamId
    ? `/explore/grades/${gradeId}/streams/${streamId}/subjects/${subjectSlug}/notes/`
    : `/explore/grades/${gradeId}/subjects/${subjectSlug}/notes/`

  const params = {}
  if (filters.note_type && filters.note_type !== 'All') params.note_type = filters.note_type

  return api.get(path, { params })
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPLORE RESOURCES — ADMIN
// ─────────────────────────────────────────────────────────────────────────────

// Grades
export const adminGetExploreGrades = () =>
  api.get('/admin/explore/grades/', { headers: adminAuthHeader() })

export const adminCreateExploreGrade = data =>
  api.post('/admin/explore/grades/', data, { headers: adminAuthHeader() })

export const adminUpdateExploreGrade = (id, data) =>
  api.put(`/admin/explore/grades/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteExploreGrade = id =>
  api.delete(`/admin/explore/grades/${id}/`, { headers: adminAuthHeader() })

// Streams
export const adminGetExploreStreams = () =>
  api.get('/admin/explore/streams/', { headers: adminAuthHeader() })

export const adminCreateExploreStream = data =>
  api.post('/admin/explore/streams/', data, { headers: adminAuthHeader() })

export const adminUpdateExploreStream = (id, data) =>
  api.put(`/admin/explore/streams/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteExploreStream = id =>
  api.delete(`/admin/explore/streams/${id}/`, { headers: adminAuthHeader() })

// Subjects
export const adminGetExploreSubjects = () =>
  api.get('/admin/explore/subjects/', { headers: adminAuthHeader() })

export const adminCreateExploreSubject = data =>
  api.post('/admin/explore/subjects/', data, { headers: adminAuthHeader() })

export const adminUpdateExploreSubject = (id, data) =>
  api.put(`/admin/explore/subjects/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteExploreSubject = id =>
  api.delete(`/admin/explore/subjects/${id}/`, { headers: adminAuthHeader() })

// Past Papers (multipart)
export const adminGetExplorePapers = () =>
  api.get('/admin/explore/papers/', { headers: adminAuthHeader() })

export const adminGetExplorePaper = id =>
  api.get(`/admin/explore/papers/${id}/`, { headers: adminAuthHeader() })

export const adminCreateExplorePaper = data =>
  api.post('/admin/explore/papers/', data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminUpdateExplorePaper = (id, data) =>
  api.put(`/admin/explore/papers/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminDeleteExplorePaper = id =>
  api.delete(`/admin/explore/papers/${id}/`, { headers: adminAuthHeader() })

// Paper — MCQ practice questions
export const adminGetExplorePaperMCQQuestions = paperId =>
  api.get(`/admin/explore/papers/${paperId}/mcq-questions/`, { headers: adminAuthHeader() })

export const adminCreateExplorePaperMCQQuestion = (paperId, data) =>
  api.post(`/admin/explore/papers/${paperId}/mcq-questions/`, data, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminUpdateExplorePaperMCQQuestion = (id, data) =>
  api.put(`/admin/explore/mcq-questions/${id}/`, data, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminDeleteExplorePaperMCQQuestion = id =>
  api.delete(`/admin/explore/mcq-questions/${id}/`, { headers: adminAuthHeader() })

// Model Papers (multipart)
export const adminGetExploreModelPapers = () =>
  api.get('/admin/explore/model-papers/', { headers: adminAuthHeader() })

export const adminCreateModelPaper = data =>
  api.post('/admin/explore/model-papers/', data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminUpdateModelPaper = (id, data) =>
  api.put(`/admin/explore/model-papers/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminDeleteModelPaper = id =>
  api.delete(`/admin/explore/model-papers/${id}/`, { headers: adminAuthHeader() })

// School Papers (multipart)
export const adminGetExploreSchoolPapers = () =>
  api.get('/admin/explore/school-papers/', { headers: adminAuthHeader() })

export const adminCreateSchoolPaper = data =>
  api.post('/admin/explore/school-papers/', data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminUpdateSchoolPaper = (id, data) =>
  api.put(`/admin/explore/school-papers/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminDeleteSchoolPaper = id =>
  api.delete(`/admin/explore/school-papers/${id}/`, { headers: adminAuthHeader() })

// Notes (multipart)
export const adminGetExploreNotes = () =>
  api.get('/admin/explore/notes/', { headers: adminAuthHeader() })

export const adminCreateNote = data =>
  api.post('/admin/explore/notes/', data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminUpdateNote = (id, data) =>
  api.put(`/admin/explore/notes/${id}/`, data, {
    headers: {
      ...adminAuthHeader(),
      'Content-Type': 'multipart/form-data',
    },
  })

export const adminDeleteNote = id =>
  api.delete(`/admin/explore/notes/${id}/`, { headers: adminAuthHeader() })

// ─────────────────────────────────────────────────────────────────────────────
// START COURSE — Two-level W3Schools-style learning system (Admin/Tutor & Student)
// ─────────────────────────────────────────────────────────────────────────────

// Admin / Tutor
export const adminGetStartCourseTree = courseId =>
  api.get(`/admin/start-course/courses/${courseId}/tree/`, { headers: adminAuthHeader() })

export const adminGetSubjectTopics = (courseId = null) =>
  api.get('/admin/start-course/subject-topics/', {
    headers: adminAuthHeader(),
    params: courseId ? { course: courseId } : {},
  })

export const adminCreateSubjectTopic = data =>
  api.post('/admin/start-course/subject-topics/', data, { headers: adminAuthHeader() })

export const adminUpdateSubjectTopic = (id, data) =>
  api.put(`/admin/start-course/subject-topics/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteSubjectTopic = id =>
  api.delete(`/admin/start-course/subject-topics/${id}/`, { headers: adminAuthHeader() })

export const adminGetMainTopics = (courseId = null) =>
  api.get('/admin/start-course/main-topics/', {
    headers: adminAuthHeader(),
    params: courseId ? { course: courseId } : {},
  })

export const adminCreateMainTopic = data =>
  api.post('/admin/start-course/main-topics/', data, { headers: adminAuthHeader() })

export const adminUpdateMainTopic = (id, data) =>
  api.put(`/admin/start-course/main-topics/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteMainTopic = id =>
  api.delete(`/admin/start-course/main-topics/${id}/`, { headers: adminAuthHeader() })

export const adminGetSubTopics = mainTopicId =>
  api.get(`/admin/start-course/main-topics/${mainTopicId}/sub-topics/`, { headers: adminAuthHeader() })

export const adminCreateSubTopic = (mainTopicId, data) =>
  api.post(`/admin/start-course/main-topics/${mainTopicId}/sub-topics/`, data, { headers: adminAuthHeader() })

export const adminUpdateSubTopic = (id, data) =>
  api.put(`/admin/start-course/sub-topics/${id}/`, data, { headers: adminAuthHeader() })

export const adminDeleteSubTopic = id =>
  api.delete(`/admin/start-course/sub-topics/${id}/`, { headers: adminAuthHeader() })

export const adminGetStartCourseContent = (topicType, topicId) =>
  api.get('/admin/start-course/content/', {
    headers: adminAuthHeader(),
    params: topicType === 'main' ? { main_topic: topicId } : { sub_topic: topicId },
  })

export const adminCreateStartCourseContent = formData =>
  api.post('/admin/start-course/content/', formData, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminUpdateStartCourseContent = (id, formData) =>
  api.put(`/admin/start-course/content/${id}/`, formData, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminDeleteStartCourseContent = id =>
  api.delete(`/admin/start-course/content/${id}/`, { headers: adminAuthHeader() })

export const adminGetStartCourseQuestions = (topicType, topicId) =>
  api.get('/admin/start-course/questions/', {
    headers: adminAuthHeader(),
    params: topicType === 'main' ? { main_topic: topicId } : { sub_topic: topicId },
  })

export const adminCreateStartCourseQuestion = formData =>
  api.post('/admin/start-course/questions/', formData, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminUpdateStartCourseQuestion = (id, formData) =>
  api.put(`/admin/start-course/questions/${id}/`, formData, {
    headers: { ...adminAuthHeader(), 'Content-Type': 'multipart/form-data' },
  })

export const adminDeleteStartCourseQuestion = id =>
  api.delete(`/admin/start-course/questions/${id}/`, { headers: adminAuthHeader() })

// Student
export const getCourseSubjectTopics = courseId =>
  api.get(`/students/courses/${courseId}/subject-topics/`, { headers: studentAuthHeader() })

export const getStartCourseSyllabus = (courseId, subjectTopicId = null) =>
  api.get(`/students/courses/${courseId}/start-course/`, {
    headers: studentAuthHeader(),
    params: subjectTopicId ? { subject_topic: subjectTopicId } : {},
  })

export const getStartCourseTopicDetail = (topicType, topicId) =>
  api.get(`/students/start-course/topics/${topicType}/${topicId}/`, { headers: studentAuthHeader() })

export const submitStartCourseQuestion = data =>
  api.post('/students/start-course/questions/submit/', data, { headers: studentAuthHeader() })

export const updateStartCourseProgress = data =>
  api.post('/students/start-course/progress/', data, { headers: studentAuthHeader() })

// Student Active Study Time Tracker
export const pingStudentActivity = seconds =>
  api.post('/students/activity/ping/', { seconds }, { headers: studentAuthHeader() })

export const getStudentActivitySummary = () =>
  api.get('/students/activity/summary/', { headers: studentAuthHeader() })

export default api