import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { tutorLogin } from '../../api/api'

export default function TutorLogin() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await tutorLogin(form)
      
      if (res.data.role === 'admin') {
        localStorage.setItem('adminAccessToken', res.data.access)
        localStorage.setItem('adminRefreshToken', res.data.refresh)
        localStorage.setItem('adminUser', JSON.stringify(res.data.user))
        localStorage.setItem('tutorAccessToken', res.data.access)
        localStorage.setItem('tutorRefreshToken', res.data.refresh)
        localStorage.setItem('tutorUser', JSON.stringify(res.data.user))
      } else {
        localStorage.setItem('tutorAccessToken', res.data.access)
        localStorage.setItem('tutorRefreshToken', res.data.refresh)
        localStorage.setItem('tutorUser', JSON.stringify(res.data.tutor))
      }

      navigate('/tutor/dashboard')
    } catch (err) {
      console.error(err.response?.data || err.message)
      const detail = err.response?.data?.detail || err.response?.data?.message || 'Login failed. Please check your credentials.'
      setError(detail)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0d140e] pt-[80px] pb-12 flex items-center justify-center px-4 text-white">
      <div className="w-full max-w-md bg-[#162118] border border-emerald-500/20 rounded-3xl p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
        {/* Glow backdrop */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-xl">
            👨‍🏫
          </div>
          <div>
            <h1 className="font-bold text-2xl tracking-tight text-white">Tutor Portal</h1>
            <p className="text-xs text-emerald-400/80 font-medium">StudyLK Multi-Tutor Platform</p>
          </div>
        </div>

        <p className="text-gray-400 text-sm mb-6">
          Log in to manage your assigned courses, materials, questions, and students.
        </p>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl p-3.5 text-xs font-medium mb-5 flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
              Username or Email
            </label>
            <input
              type="text"
              required
              placeholder="e.g. tutor_sarath or email@example.com"
              className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-emerald-950/50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In to Dashboard</span>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
          <Link to="/admin/login" className="hover:text-emerald-400 transition-colors">
            Admin Login →
          </Link>
          <Link to="/login" className="hover:text-emerald-400 transition-colors">
            Student Login →
          </Link>
        </div>
      </div>
    </main>
  )
}
