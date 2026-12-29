import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  adminGetTutors,
  adminCreateTutor,
  adminUpdateTutor,
  adminDeleteTutor,
} from '../../api/api'
import AdminLayout from '../components/AdminLayout'

export default function AdminTutors() {
  const navigate = useNavigate()
  const [tutors, setTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTutor, setEditingTutor] = useState(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    email: '',
    avatar: '👨‍🏫',
    qualification: '',
    phone: '',
    bio: '',
    is_active: true,
  })

  async function loadTutors() {
    try {
      setLoading(true)
      const res = await adminGetTutors()
      setTutors(res.data || [])
    } catch (err) {
      console.error(err)
      if (err.response?.status === 401) navigate('/admin/login')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    adminGetTutors()
      .then(res => {
        if (!cancelled) setTutors(res.data || [])
      })
      .catch(err => {
        console.error(err)
        if (!cancelled && err.response?.status === 401) navigate('/admin/login')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [navigate])

  function openCreateModal() {
    setEditingTutor(null)
    setForm({
      name: '',
      username: '',
      password: '',
      email: '',
      avatar: '👨‍🏫',
      qualification: '',
      phone: '',
      bio: '',
      is_active: true,
    })
    setShowModal(true)
  }

  function openEditModal(tutor) {
    setEditingTutor(tutor)
    setForm({
      name: tutor.name || '',
      username: tutor.username || '',
      password: '', // leave blank if unchanged
      email: tutor.email || '',
      avatar: tutor.avatar || '👨‍🏫',
      qualification: tutor.qualification || '',
      phone: tutor.phone || '',
      bio: tutor.bio || '',
      is_active: tutor.is_active,
    })
    setShowModal(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editingTutor) {
        const payload = { ...form }
        if (!payload.password) delete payload.password
        await adminUpdateTutor(editingTutor.id, payload)
      } else {
        await adminCreateTutor(form)
      }
      setShowModal(false)
      loadTutors()
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Failed to save tutor'))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(tutor) {
    if (!window.confirm(`Deactivate tutor "${tutor.name}"?`)) return
    try {
      await adminDeleteTutor(tutor.id)
      loadTutors()
    } catch {
      alert('Failed to deactivate tutor')
    }
  }

  return (
    <AdminLayout maxWidth={1280}>
      <div className="bg-[#0d140e] rounded-3xl p-6 sm:p-8 text-white">
        <div className="max-w-7xl mx-auto space-y-6">
        
        {/* ── TOP HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
              <Link to="/admin/dashboard" className="hover:text-emerald-400 transition-colors">
                ← Admin Dashboard
              </Link>
              <span>/</span>
              <span className="text-emerald-400 font-medium">Tutors Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Platform Tutors & Instructors
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Create tutor accounts, configure login credentials, and manage instructor profiles.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-emerald-950/40"
          >
            <span>+</span> Add New Tutor
          </button>
        </div>

        {/* ── TUTORS LIST ── */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-gray-400">Loading tutors...</p>
          </div>
        ) : tutors.length === 0 ? (
          <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center text-gray-400">
            <div className="text-4xl mb-3">👨‍🏫</div>
            <h3 className="font-semibold text-base text-white">No Tutors Found</h3>
            <p className="text-xs text-gray-400 mt-1">Click "+ Add New Tutor" to create your first tutor account.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tutors.map(tutor => (
              <div
                key={tutor.id}
                className={`bg-[#141f16] border rounded-3xl p-6 flex flex-col justify-between transition-all ${
                  tutor.is_active ? 'border-white/[0.08] hover:border-emerald-500/30' : 'border-rose-500/20 opacity-70'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl">
                        {tutor.avatar || '👨‍🏫'}
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-white">{tutor.name}</h3>
                        <p className="text-xs text-emerald-400 font-medium">@{tutor.username || 'No login'}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        tutor.is_active
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {tutor.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5 text-gray-400">
                    <div>
                      <span className="text-gray-500 font-medium">Qualification:</span>{' '}
                      <span className="text-gray-300">{tutor.qualification || '–'}</span>
                    </div>
                    {tutor.email && (
                      <div>
                        <span className="text-gray-500 font-medium">Email:</span>{' '}
                        <span className="text-gray-300">{tutor.email}</span>
                      </div>
                    )}
                    {tutor.phone && (
                      <div>
                        <span className="text-gray-500 font-medium">Phone:</span>{' '}
                        <span className="text-gray-300">{tutor.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Assigned courses */}
                  <div className="pt-3 border-t border-white/[0.06]">
                    <div className="text-[11px] font-semibold text-gray-400 mb-2 flex items-center justify-between">
                      <span>Assigned Courses ({tutor.assigned_courses?.length || 0})</span>
                    </div>
                    {tutor.assigned_courses && tutor.assigned_courses.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {tutor.assigned_courses.map(c => (
                          <span
                            key={c.id}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-[#0d140e] border border-white/10 text-gray-300 font-medium truncate max-w-[200px]"
                            title={c.title}
                          >
                            {c.title}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-gray-500 italic">No courses currently assigned</p>
                    )}
                  </div>
                </div>

                {/* Card footer actions */}
                <div className="pt-4 mt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    onClick={() => openEditModal(tutor)}
                    className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-colors"
                  >
                    Edit / Login
                  </button>
                  {tutor.is_active && (
                    <button
                      onClick={() => handleDelete(tutor)}
                      className="py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-300 transition-colors"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* ── CREATE / EDIT TUTOR MODAL ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#162118] border border-emerald-500/30 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-base font-bold text-white">
                {editingTutor ? `Edit Tutor: ${editingTutor.name}` : 'Create New Tutor Account'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                  placeholder="e.g. Dr. K. Silva"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">
                    Username (Login) {editingTutor ? '' : '*'}
                  </label>
                  <input
                    type="text"
                    required={!editingTutor}
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="tutor_silva"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">
                    Password {editingTutor ? '(Leave blank to keep)' : '*'}
                  </label>
                  <input
                    type="password"
                    required={!editingTutor}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="tutor@example.com"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="0771234567"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Avatar Emoji</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={form.avatar}
                    onChange={e => setForm({ ...form, avatar: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3 py-2.5 text-white text-center text-lg"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-gray-300 font-semibold mb-1">Qualification / Title</label>
                  <input
                    type="text"
                    value={form.qualification}
                    onChange={e => setForm({ ...form, qualification: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="e.g. Senior Combined Maths Lecturer, BSc"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Bio / Profile Description</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={e => setForm({ ...form, bio: e.target.value })}
                  className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                  placeholder="Experience, teaching style, achievements..."
                />
              </div>

              {editingTutor && (
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 bg-[#0d140e]"
                  />
                  <span className="text-gray-300 font-medium">Tutor Account Active</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2"
                >
                  {saving ? 'Saving...' : editingTutor ? 'Update Tutor' : 'Create Tutor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
    </AdminLayout>
  )
}
