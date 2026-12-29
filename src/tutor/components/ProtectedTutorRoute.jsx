import { Navigate } from 'react-router-dom'

export default function ProtectedTutorRoute({ children }) {
  const token = localStorage.getItem('tutorAccessToken') || localStorage.getItem('adminAccessToken')
  return token ? children : <Navigate to="/tutor/login" replace />
}
