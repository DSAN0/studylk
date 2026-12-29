import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  tutorGetProfile,
  tutorGetAssignedCourses,
  tutorUpdateProfile,
} from '../../api/api'

export default function TutorDashboard() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [courses, setCourses] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editProfileModal, setEditProfileModal] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: '',
    avatar: '👨‍🏫',
    qualification: '',
    email: '',
    phone: '',
    bio: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [profRes, cRes] = await Promise.all([
        tutorGetProfile(),
        tutorGetAssignedCourses(),
      ])

      setProfile(profRes.data.tutor || profRes.data.user || {})
      setStats(profRes.data.stats || {})
      setCourses(cRes.data || [])

      if (profRes.data.tutor) {
        setProfileForm({
          name: profRes.data.tutor.name || '',
          avatar: profRes.data.tutor.avatar || '👨‍🏫',
          qualification: profRes.data.tutor.qualification || '',
          email: profRes.data.tutor.email || '',
          phone: profRes.data.tutor.phone || '',
          bio: profRes.data.tutor.bio || '',
        })
      }
    } catch (err) {
      console.error('Failed to load tutor data:', err)
      if (err.response?.status === 401 || err.response?.status === 403) {
        navigate('/tutor/login')
      }
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('tutorAccessToken')
    localStorage.removeItem('tutorRefreshToken')
    localStorage.removeItem('tutorUser')
    navigate('/tutor/login')
  }

  async function handleSaveProfile(e) {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await tutorUpdateProfile(profileForm)
      setProfile(res.data)
      setEditProfileModal(false)
      alert('Profile updated successfully!')
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Failed to update profile'))
    } finally {
      setSavingProfile(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0d140e] pt-[80px] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm font-medium">Loading tutor workspace...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#0d140e] pt-[84px] pb-16 px-4 sm:px-6 lg:px-8 text-white">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* ── TOP HEADER ── */}
        <div className="bg-[#141f16] border border-emerald-500/20 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden shadow-xl">
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-3xl shadow-inner">
              {profile?.avatar || '👨‍🏫'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Tutor Portal
                </span>
                <span className="text-xs text-gray-400">@{profile?.username}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
                Welcome, {profile?.name || 'Tutor'}
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                {profile?.qualification || 'Assigned Course Tutor & Instructor'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative z-10">
            <button
              onClick={() => setEditProfileModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition-all flex items-center gap-2"
            >
              <span>⚙️</span> Edit Profile
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all flex items-center gap-1.5"
            >
              <span>🚪</span> Logout
            </button>
          </div>
        </div>

        {/* ── STATS CARDS ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">My Courses</div>
            <div className="text-3xl font-extrabold text-emerald-400">{courses.length}</div>
            <div className="text-[11px] text-gray-500 mt-1">Active assigned courses</div>
          </div>

          <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Approved Students</div>
            <div className="text-3xl font-extrabold text-teal-400">{stats?.total_students || 0}</div>
            <div className="text-[11px] text-gray-500 mt-1">Enrolled across courses</div>
          </div>

          <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Uploaded Materials</div>
            <div className="text-3xl font-extrabold text-amber-400">{stats?.total_materials || 0}</div>
            <div className="text-[11px] text-gray-500 mt-1">Notes, papers & videos</div>
          </div>

          <div className="bg-[#141f16] border border-white/[0.08] rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Question Papers</div>
            <div className="text-3xl font-extrabold text-cyan-400">{stats?.total_papers || 0}</div>
            <div className="text-[11px] text-gray-500 mt-1">Exams & quizzes created</div>
          </div>
        </div>

        {/* ── ASSIGNED COURSES SECTION ── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">Assigned Courses</h2>
              <p className="text-xs text-gray-400">Select a course to manage its content, questions, exams, and enrolled students.</p>
            </div>
            <span className="text-xs text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              {courses.length} Assigned {courses.length === 1 ? 'Course' : 'Courses'}
            </span>
          </div>

          {courses.length === 0 ? (
            <div className="bg-[#141f16] border border-white/[0.08] rounded-3xl p-12 text-center">
              <div className="text-4xl mb-3">📚</div>
              <h3 className="font-semibold text-lg text-white">No courses assigned yet</h3>
              <p className="text-sm text-gray-400 mt-1 max-w-md mx-auto">
                Your administrator has not assigned any courses to your tutor profile yet. Please contact the administrator to assign your courses.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {courses.map(course => (
                <div
                  key={course.id}
                  className="bg-[#141f16] border border-white/[0.08] hover:border-emerald-500/40 rounded-3xl p-6 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-950/20 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-md">
                          {course.subject_name || 'Subject'}
                        </span>
                        <h3 className="text-lg font-bold text-white mt-2 leading-snug">
                          {course.title}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-300 shrink-0">
                        {course.mode}
                      </span>
                    </div>

                    <p className="text-xs text-gray-400 line-clamp-2">
                      {course.desc || 'No description provided.'}
                    </p>

                    <div className="grid grid-cols-3 gap-2 py-3 border-y border-white/[0.06] text-center text-xs">
                      <div>
                        <div className="text-gray-500 text-[10px] uppercase font-semibold">Schedule</div>
                        <div className="text-gray-300 font-medium truncate mt-0.5">{course.schedule}</div>
                      </div>
                      <div>
                        <div className="text-gray-500 text-[10px] uppercase font-semibold">Language</div>
                        <div className="text-gray-300 font-medium mt-0.5">{course.language}</div>
                      </div>
                      <div>
                        <div className="text-gray-500 text-[10px] uppercase font-semibold">Fee</div>
                        <div className="text-emerald-400 font-semibold truncate mt-0.5">{course.price}</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <Link
                      to={`/tutor/courses/${course.id}`}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl text-center transition-colors flex items-center justify-center gap-2 shadow-md shadow-emerald-950/40"
                    >
                      <span>🎛️</span> Open Course Studio
                    </Link>
                    <Link
                      to={`/tutor/courses/${course.id}?tab=students`}
                      className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-xs font-medium py-2.5 px-3.5 rounded-xl text-center transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>👥</span> Students
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ── EDIT PROFILE MODAL ── */}
      {editProfileModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#162118] border border-emerald-500/30 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-lg font-bold text-white">Edit Tutor Profile</h3>
              <button
                onClick={() => setEditProfileModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-400 font-semibold mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Avatar Emoji</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={profileForm.avatar}
                    onChange={e => setProfileForm({ ...profileForm, avatar: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-center text-lg"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 font-semibold mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                    placeholder="0771234567"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Qualifications / Title</label>
                <input
                  type="text"
                  value={profileForm.qualification}
                  onChange={e => setProfileForm({ ...profileForm, qualification: e.target.value })}
                  className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white"
                  placeholder="e.g. BSc (Eng) Hons, Senior Physics Lecturer"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">Bio / Introduction</label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full bg-[#0d140e] border border-white/10 rounded-xl px-3.5 py-2.5 text-white resize-none"
                  placeholder="Tell students about your teaching experience..."
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditProfileModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
