import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  adminCreateTutor,
  adminDeleteTutor,
  adminGetTutors,
  adminUpdateTutor,
} from '../../api/api'
import AdminLayout from '../components/AdminLayout'

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
const AVATAR_PRESETS = ['👨‍🏫', '👩‍🏫', '🧑‍🏫', '🎓', '📚', '🔬', '🧮', '💻']

const emptyForm = {
  name: '',
  username: '',
  password: '',
  email: '',
  avatar: '👨‍🏫',
  qualification: '',
  phone: '',
  bio: '',
  is_active: true,
}

function formatApiError(err) {
  const data = err?.response?.data
  if (!data) return err?.message || 'Request failed.'
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (Array.isArray(data)) return data.join(' ')
  return Object.entries(data)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' · ')
}

export default function AdminTutors() {
  const navigate = useNavigate()
  const [tutors, setTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'

  const [showModal, setShowModal] = useState(false)
  const [editingTutor, setEditingTutor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [pageError, setPageError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDeactivateId, setConfirmDeactivateId] = useState(null)
  const [togglingId, setTogglingId] = useState(null)

  function flash(msg) {
    setSuccessMsg(msg)
    setPageError('')
    setTimeout(() => setSuccessMsg(prev => (prev === msg ? '' : prev)), 3500)
  }

  async function refreshTutors() {
    try {
      const res = await adminGetTutors()
      setTutors(res.data || [])
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/admin/login')
        return
      }
      setPageError(formatApiError(err))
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
        if (cancelled) return
        if (err.response?.status === 401) navigate('/admin/login')
        else setPageError(formatApiError(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [navigate])

  // Close modal with Escape key
  useEffect(() => {
    if (!showModal) return
    const onKey = e => {
      if (e.key === 'Escape' && !saving) setShowModal(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showModal, saving])

  const stats = useMemo(() => {
    const active = tutors.filter(t => t.is_active).length
    const inactive = tutors.length - active
    const totalCourses = tutors.reduce((acc, t) => acc + (t.assigned_courses?.length || 0), 0)
    return { total: tutors.length, active, inactive, totalCourses }
  }, [tutors])

  const filteredTutors = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tutors.filter(t => {
      if (statusFilter === 'active' && !t.is_active) return false
      if (statusFilter === 'inactive' && t.is_active) return false
      if (!q) return true
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.username || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.qualification || '').toLowerCase().includes(q) ||
        (t.assigned_courses || []).some(c => (c.title || '').toLowerCase().includes(q))
      )
    })
  }, [tutors, search, statusFilter])

  function openCreateModal() {
    setEditingTutor(null)
    setForm(emptyForm)
    setShowPassword(false)
    setFormError('')
    setShowModal(true)
  }

  function openEditModal(tutor) {
    setEditingTutor(tutor)
    setForm({
      name: tutor.name || '',
      username: tutor.username || '',
      password: '',
      email: tutor.email || '',
      avatar: tutor.avatar || '👨‍🏫',
      qualification: tutor.qualification || '',
      phone: tutor.phone || '',
      bio: tutor.bio || '',
      is_active: !!tutor.is_active,
    })
    setShowPassword(false)
    setFormError('')
    setShowModal(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    const name = form.name.trim()
    const username = form.username.trim()
    const password = form.password.trim()

    if (!name) {
      setFormError('Full name is required.')
      return
    }
    if (!editingTutor && username && password.length < 6) {
      setFormError('Password must be at least 6 characters when creating a login account.')
      return
    }
    if (editingTutor && !editingTutor.username && username && password.length < 6) {
      setFormError('Password must be at least 6 characters when enabling login for this tutor.')
      return
    }
    if (password && password.length < 6) {
      setFormError('Password must be at least 6 characters long.')
      return
    }

    const payload = {
      name,
      username,
      email: form.email.trim(),
      phone: form.phone.trim(),
      avatar: form.avatar.trim() || '👨‍🏫',
      qualification: form.qualification.trim(),
      bio: form.bio.trim(),
      is_active: !!form.is_active,
    }
    if (password) {
      payload.password = password
    }

    setSaving(true)
    try {
      if (editingTutor) {
        await adminUpdateTutor(editingTutor.id, payload)
        flash(`Updated tutor "${name}".`)
      } else {
        await adminCreateTutor(payload)
        flash(`Created tutor "${name}".`)
      }
      setShowModal(false)
      await refreshTutors()
    } catch (err) {
      setFormError(formatApiError(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(tutor) {
    setTogglingId(tutor.id)
    setPageError('')
    try {
      await adminDeleteTutor(tutor.id)
      setConfirmDeactivateId(null)
      await refreshTutors()
      flash(`Deactivated tutor "${tutor.name}".`)
    } catch (err) {
      setPageError(formatApiError(err))
    } finally {
      setTogglingId(null)
    }
  }

  async function handleReactivate(tutor) {
    setTogglingId(tutor.id)
    setPageError('')
    try {
      await adminUpdateTutor(tutor.id, { is_active: true })
      await refreshTutors()
      flash(`Reactivated tutor "${tutor.name}" and login account.`)
    } catch (err) {
      setPageError(formatApiError(err))
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <AdminLayout maxWidth={1280}>
      <Styles />

      {/* Header */}
      <div className="at-header">
        <div>
          <div className="at-eyebrow">Admin · Instructors</div>
          <h1 className="at-h1">Manage Tutors</h1>
          <p className="at-sub">
            Create tutor accounts, manage login credentials, activate or deactivate access, and view assigned courses.
          </p>
        </div>

        <button type="button" className="at-btn-pri" onClick={openCreateModal}>
          + Add New Tutor
        </button>
      </div>

      {/* Feedback */}
      {pageError && (
        <div className="at-alert error">
          <span>⚠️ {pageError}</span>
          <button type="button" onClick={() => setPageError('')}>✕</button>
        </div>
      )}
      {successMsg && (
        <div className="at-alert success">
          <span>✅ {successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')}>✕</button>
        </div>
      )}

      {/* Stats */}
      <div className="at-stats">
        <div className="at-stat">
          <div className="at-stat-icon" style={{ background: '#ECFDF5', color: '#047857' }}>👨‍🏫</div>
          <div>
            <div className="at-stat-val">{stats.total}</div>
            <div className="at-stat-lbl">Total Tutors</div>
          </div>
        </div>
        <div className="at-stat">
          <div className="at-stat-icon" style={{ background: '#DCFCE7', color: '#166534' }}>✅</div>
          <div>
            <div className="at-stat-val" style={{ color: '#166534' }}>{stats.active}</div>
            <div className="at-stat-lbl">Active</div>
          </div>
        </div>
        <div className="at-stat">
          <div className="at-stat-icon" style={{ background: '#FEE2E2', color: '#B91C1C' }}>⏸️</div>
          <div>
            <div className="at-stat-val" style={{ color: '#B91C1C' }}>{stats.inactive}</div>
            <div className="at-stat-lbl">Inactive</div>
          </div>
        </div>
        <div className="at-stat">
          <div className="at-stat-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>📚</div>
          <div>
            <div className="at-stat-val" style={{ color: '#1D4ED8' }}>{stats.totalCourses}</div>
            <div className="at-stat-lbl">Assigned Courses</div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="at-toolbar">
        <div className="at-search-wrap">
          <span>🔍</span>
          <input
            type="text"
            className="at-search"
            placeholder="Search by name, username, email or course…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" className="at-clear" onClick={() => setSearch('')}>×</button>
          )}
        </div>

        <div className="at-filter-tabs">
          {[
            { id: 'all', label: `All (${stats.total})` },
            { id: 'active', label: `Active (${stats.active})` },
            { id: 'inactive', label: `Inactive (${stats.inactive})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              className={`at-filter-btn ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tutors Grid */}
      {loading ? (
        <div className="at-loading">
          <div className="at-spinner" />
          <p>Loading tutors…</p>
        </div>
      ) : filteredTutors.length === 0 ? (
        <div className="at-empty">
          <div style={{ fontSize: '2.8rem', marginBottom: 10 }}>👨‍🏫</div>
          <h3>{search || statusFilter !== 'all' ? 'No Matching Tutors' : 'No Tutors Added Yet'}</h3>
          <p>
            {search || statusFilter !== 'all'
              ? 'Try clearing your search or switching the status filter.'
              : 'Click "+ Add New Tutor" to create your first tutor account.'}
          </p>
          {!search && statusFilter === 'all' && (
            <button type="button" className="at-btn-pri" style={{ marginTop: 16 }} onClick={openCreateModal}>
              + Add New Tutor
            </button>
          )}
        </div>
      ) : (
        <div className="at-grid">
          {filteredTutors.map(tutor => {
            const isConfirming = confirmDeactivateId === tutor.id
            const isBusy = togglingId === tutor.id
            const courses = tutor.assigned_courses || []

            return (
              <article
                key={tutor.id}
                className={`at-card ${!tutor.is_active ? 'inactive' : ''}`}
              >
                {/* Card Top */}
                <div className="at-card-top">
                  <div className="at-avatar-box">{tutor.avatar || '👨‍🏫'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 className="at-name" title={tutor.name}>{tutor.name}</h3>
                    <div className="at-login-line">
                      {tutor.username ? (
                        <span className="at-user-pill">@{tutor.username}</span>
                      ) : (
                        <span className="at-user-pill none">No login account</span>
                      )}
                    </div>
                  </div>
                  <span className={`at-status ${tutor.is_active ? 'active' : 'inactive'}`}>
                    {tutor.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {/* Details */}
                <div className="at-details">
                  <div>
                    <span className="k">Qualification:</span>{' '}
                    <span className="v">{tutor.qualification || '—'}</span>
                  </div>
                  {tutor.email && (
                    <div>
                      <span className="k">Email:</span>{' '}
                      <span className="v">{tutor.email}</span>
                    </div>
                  )}
                  {tutor.phone && (
                    <div>
                      <span className="k">Phone:</span>{' '}
                      <span className="v">{tutor.phone}</span>
                    </div>
                  )}
                  {tutor.bio && (
                    <p className="at-bio">{tutor.bio}</p>
                  )}
                </div>

                {/* Assigned courses */}
                <div className="at-courses-box">
                  <div className="at-courses-lbl">
                    Assigned Courses ({courses.length})
                  </div>
                  {courses.length === 0 ? (
                    <p className="at-no-courses">No courses assigned yet</p>
                  ) : (
                    <div className="at-course-chips">
                      {courses.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          className="at-course-chip"
                          title={`Edit ${c.title}`}
                          onClick={() => navigate(`/admin/courses/${c.id}`)}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="at-card-actions">
                  {isConfirming ? (
                    <div className="at-confirm">
                      <span>Deactivate?</span>
                      <button
                        type="button"
                        className="at-btn-danger sm"
                        disabled={isBusy}
                        onClick={() => handleDeactivate(tutor)}
                      >
                        {isBusy ? '…' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        className="at-btn-sec sm"
                        onClick={() => setConfirmDeactivateId(null)}
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="at-btn-outline"
                        style={{ flex: 1 }}
                        onClick={() => openEditModal(tutor)}
                      >
                        ✎ Edit / Login
                      </button>
                      {tutor.is_active ? (
                        <button
                          type="button"
                          className="at-btn-danger-outline"
                          onClick={() => setConfirmDeactivateId(tutor.id)}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="at-btn-pri sm"
                          disabled={isBusy}
                          onClick={() => handleReactivate(tutor)}
                        >
                          {isBusy ? '…' : 'Reactivate'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div
          className="at-modal-overlay"
          onClick={() => !saving && setShowModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="at-modal" onClick={e => e.stopPropagation()}>
            <div className="at-modal-head">
              <div>
                <div className="at-eyebrow" style={{ marginBottom: 2 }}>
                  {editingTutor ? 'Update Instructor' : 'New Instructor'}
                </div>
                <h3>{editingTutor ? editingTutor.name : 'Create Tutor Account'}</h3>
              </div>
              <button
                type="button"
                className="at-modal-close"
                disabled={saving}
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="at-alert error" style={{ marginBottom: 14 }}>
                <span>⚠️ {formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="at-modal-form">
              <div className="at-field">
                <label className="at-label">Avatar</label>
                <div className="at-avatar-picker">
                  {AVATAR_PRESETS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      className={`at-emoji-btn ${form.avatar === emoji ? 'active' : ''}`}
                      onClick={() => setForm(prev => ({ ...prev, avatar: emoji }))}
                    >
                      {emoji}
                    </button>
                  ))}
                  <input
                    type="text"
                    maxLength={4}
                    className="at-input emoji"
                    value={form.avatar}
                    onChange={e => setForm(prev => ({ ...prev, avatar: e.target.value }))}
                    title="Custom emoji"
                  />
                </div>
              </div>

              <div className="at-field">
                <label className="at-label">
                  Full Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="at-input"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Dr. K. Silva"
                  autoFocus
                />
              </div>

              <div className="at-grid-2">
                <div className="at-field">
                  <label className="at-label">
                    Login Username {!editingTutor && '(optional)'}
                  </label>
                  <input
                    type="text"
                    className="at-input"
                    value={form.username}
                    onChange={e => setForm(prev => ({ ...prev, username: e.target.value.replace(/\s+/g, '') }))}
                    placeholder="tutor_silva"
                  />
                </div>
                <div className="at-field">
                  <label className="at-label">
                    Password {editingTutor?.username ? '(leave blank to keep)' : form.username.trim() ? '*' : '(optional)'}
                  </label>
                  <div className="at-pw-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="at-input"
                      value={form.password}
                      onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                      placeholder={editingTutor?.username ? 'New password…' : 'Min 6 characters'}
                    />
                    <button
                      type="button"
                      className="at-pw-eye"
                      onClick={() => setShowPassword(p => !p)}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="at-grid-2">
                <div className="at-field">
                  <label className="at-label">Email</label>
                  <input
                    type="email"
                    className="at-input"
                    value={form.email}
                    onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="tutor@example.com"
                  />
                </div>
                <div className="at-field">
                  <label className="at-label">Phone Number</label>
                  <input
                    type="text"
                    className="at-input"
                    value={form.phone}
                    onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="0771234567"
                  />
                </div>
              </div>

              <div className="at-field">
                <label className="at-label">Qualification / Title</label>
                <input
                  type="text"
                  className="at-input"
                  value={form.qualification}
                  onChange={e => setForm(prev => ({ ...prev, qualification: e.target.value }))}
                  placeholder="e.g. Senior Combined Maths Lecturer, BSc"
                />
              </div>

              <div className="at-field">
                <label className="at-label">Bio / Experience</label>
                <textarea
                  rows={2}
                  className="at-textarea"
                  value={form.bio}
                  onChange={e => setForm(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Experience, teaching style, achievements…"
                />
              </div>

              <label className="at-check">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                />
                <span>Tutor account active (allows Tutor Panel login)</span>
              </label>

              <div className="at-modal-actions">
                <button
                  type="button"
                  className="at-btn-sec"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="at-btn-pri" disabled={saving}>
                  {saving ? 'Saving…' : editingTutor ? '✓ Update Tutor' : '+ Create Tutor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

function Styles() {
  return (
    <style>{`
      .at-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 22px;
        font-family: ${FONT_STACK};
      }
      .at-eyebrow {
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: #04AA6D;
        margin-bottom: 3px;
      }
      .at-h1 {
        font-family: 'Nunito', sans-serif;
        font-weight: 900;
        font-size: clamp(1.6rem, 3vw, 2.15rem);
        color: #0F2E14;
        line-height: 1.15;
      }
      .at-sub { font-size: 0.88rem; color: #5A705E; margin-top: 4px; max-width: 600px; }

      .at-alert {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 11px 16px;
        border-radius: 12px;
        font-size: 0.86rem;
        font-weight: 600;
        margin-bottom: 16px;
        font-family: ${FONT_STACK};
      }
      .at-alert button { background: none; border: none; color: inherit; font-weight: 900; cursor: pointer; }
      .at-alert.error { background: #FEE2E2; border: 1.5px solid #FCA5A5; color: #991B1B; }
      .at-alert.success { background: #DCFCE7; border: 1.5px solid #86EFAC; color: #166534; }

      .at-stats {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 20px;
        font-family: ${FONT_STACK};
      }
      @media (max-width: 900px) { .at-stats { grid-template-columns: repeat(2, 1fr); } }
      .at-stat {
        background: #FFFFFF;
        border: 1.5px solid #DCE8DE;
        border-radius: 18px;
        padding: 16px 18px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.03);
      }
      .at-stat-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
        flex-shrink: 0;
      }
      .at-stat-val { font-family: 'Nunito', sans-serif; font-weight: 900; font-size: 1.5rem; color: #0F2E14; line-height: 1.1; }
      .at-stat-lbl { font-size: 0.74rem; color: #64748B; font-weight: 700; }

      .at-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 20px;
        font-family: ${FONT_STACK};
      }
      .at-search-wrap {
        flex: 1;
        min-width: 240px;
        max-width: 440px;
        display: flex;
        align-items: center;
        gap: 8px;
        background: #FFFFFF;
        border: 1.5px solid #D5E3D8;
        border-radius: 99px;
        padding: 8px 14px;
      }
      .at-search {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font-family: inherit;
        font-size: 0.88rem;
        color: #0F172A;
      }
      .at-clear { border: none; background: none; color: #64748B; font-size: 1.1rem; cursor: pointer; }
      .at-filter-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
      .at-filter-btn {
        padding: 7px 14px;
        border-radius: 99px;
        border: 1.5px solid #D5E3D8;
        background: #FFFFFF;
        color: #475569;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .at-filter-btn.active {
        background: #04AA6D;
        border-color: #04AA6D;
        color: #FFFFFF;
      }

      .at-loading, .at-empty {
        background: #FFFFFF;
        border: 1.5px dashed #CBD5E1;
        border-radius: 20px;
        padding: 56px 24px;
        text-align: center;
        color: #64748B;
        font-family: ${FONT_STACK};
      }
      .at-empty h3 { font-size: 1.2rem; font-weight: 800; color: #0F2E14; margin-bottom: 6px; }
      .at-spinner {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 3px solid #D1FAE5;
        border-top-color: #04AA6D;
        animation: atSpin 0.8s linear infinite;
        margin: 0 auto 12px;
      }
      @keyframes atSpin { to { transform: rotate(360deg); } }

      .at-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
        gap: 18px;
        font-family: ${FONT_STACK};
      }
      .at-card {
        background: #FFFFFF;
        border: 1.5px solid #DCE8DE;
        border-radius: 20px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        box-shadow: 0 2px 12px rgba(0,0,0,0.03);
        transition: transform 0.18s, border-color 0.18s, box-shadow 0.18s;
      }
      .at-card:hover {
        transform: translateY(-2px);
        border-color: #6EE7B7;
        box-shadow: 0 10px 26px rgba(4,170,109,0.09);
      }
      .at-card.inactive { opacity: 0.78; background: #FAFCFA; border-color: #E2E8F0; }

      .at-card-top { display: flex; align-items: flex-start; gap: 12px; }
      .at-avatar-box {
        width: 48px;
        height: 48px;
        border-radius: 14px;
        background: #ECFDF5;
        border: 1.5px solid #A7F3D0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.45rem;
        flex-shrink: 0;
      }
      .at-name {
        font-family: 'Noto Sans Sinhala', 'Nunito', sans-serif;
        font-size: 1.05rem;
        font-weight: 900;
        color: #0F2E14;
        line-height: 1.25;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .at-login-line { margin-top: 4px; }
      .at-user-pill {
        display: inline-block;
        font-size: 0.72rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 99px;
        background: #E8F5E9;
        color: #047857;
      }
      .at-user-pill.none { background: #F1F5F9; color: #64748B; }
      .at-status {
        font-size: 0.66rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 3px 9px;
        border-radius: 99px;
        flex-shrink: 0;
      }
      .at-status.active { background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; }
      .at-status.inactive { background: #FEE2E2; color: #991B1B; border: 1px solid #FCA5A5; }

      .at-details { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; }
      .at-details .k { color: #64748B; font-weight: 600; }
      .at-details .v { color: #1E293B; font-weight: 600; }
      .at-bio {
        margin-top: 6px;
        font-size: 0.78rem;
        color: #64748B;
        line-height: 1.5;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .at-courses-box {
        padding-top: 12px;
        border-top: 1px solid #EEF4EF;
        flex: 1;
      }
      .at-courses-lbl {
        font-size: 0.7rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #64748B;
        margin-bottom: 8px;
      }
      .at-no-courses { font-size: 0.78rem; color: #94A3B8; font-style: italic; }
      .at-course-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .at-course-chip {
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid #C8E6C9;
        background: #F4FAF5;
        color: #166534;
        font-size: 0.74rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .at-course-chip:hover { background: #DCFCE7; border-color: #04AA6D; }

      .at-card-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid #EEF4EF;
      }
      .at-confirm {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        width: 100%;
        font-size: 0.8rem;
        font-weight: 700;
        color: #991B1B;
      }

      .at-btn-pri {
        background: linear-gradient(135deg, #04AA6D, #047857);
        color: #FFFFFF;
        border: none;
        border-radius: 99px;
        padding: 10px 20px;
        font-size: 0.86rem;
        font-weight: 800;
        cursor: pointer;
        font-family: inherit;
        box-shadow: 0 4px 12px rgba(4,170,109,0.28);
        white-space: nowrap;
      }
      .at-btn-pri.sm { padding: 8px 14px; font-size: 0.8rem; }
      .at-btn-pri:disabled { opacity: 0.6; cursor: not-allowed; }
      .at-btn-sec {
        background: #FFFFFF;
        color: #334155;
        border: 1.5px solid #CBD5E1;
        border-radius: 99px;
        padding: 9px 18px;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .at-btn-sec.sm { padding: 6px 12px; font-size: 0.78rem; }
      .at-btn-outline {
        background: #ECFDF5;
        color: #047857;
        border: 1.5px solid #6EE7B7;
        border-radius: 99px;
        padding: 8px 14px;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .at-btn-outline:hover { background: #D1FAE5; }
      .at-btn-danger-outline {
        background: #FFFBFB;
        color: #DC2626;
        border: 1.5px solid #FCA5A5;
        border-radius: 99px;
        padding: 8px 14px;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .at-btn-danger-outline:hover { background: #FEE2E2; }
      .at-btn-danger.sm {
        background: #DC2626;
        color: #FFFFFF;
        border: none;
        border-radius: 99px;
        padding: 6px 12px;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }

      /* Modal */
      .at-modal-overlay {
        position: fixed;
        inset: 0;
        z-index: 200;
        background: rgba(15,23,42,0.55);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        overflow-y: auto;
        font-family: ${FONT_STACK};
      }
      .at-modal {
        background: #FFFFFF;
        border-radius: 22px;
        width: 100%;
        max-width: 540px;
        max-height: 92vh;
        overflow-y: auto;
        padding: 24px 26px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.25);
      }
      .at-modal-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        padding-bottom: 14px;
        margin-bottom: 16px;
        border-bottom: 1.5px solid #EEF4EF;
      }
      .at-modal-head h3 { font-family: 'Nunito', sans-serif; font-size: 1.25rem; font-weight: 900; color: #0F2E14; }
      .at-modal-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid #E2E8F0;
        background: #F8FAFC;
        color: #475569;
        font-size: 0.95rem;
        cursor: pointer;
      }
      .at-modal-close:hover { background: #FEE2E2; color: #DC2626; border-color: #FCA5A5; }

      .at-modal-form { display: flex; flex-direction: column; gap: 12px; }
      .at-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      @media (max-width: 560px) { .at-grid-2 { grid-template-columns: 1fr; } }
      .at-field { display: flex; flex-direction: column; gap: 5px; }
      .at-label { font-size: 0.72rem; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
      .req { color: #DC2626; }
      .at-input, .at-textarea {
        width: 100%;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1.5px solid #D5E3D8;
        background: #FAFCFA;
        color: #0F172A;
        font-family: ${FONT_STACK};
        font-size: 0.9rem;
        outline: none;
      }
      .at-textarea { resize: vertical; line-height: 1.6; }
      .at-input:focus, .at-textarea:focus { border-color: #04AA6D; background: #FFFFFF; box-shadow: 0 0 0 3px rgba(4,170,109,0.14); }
      .at-input.emoji { width: 50px; text-align: center; padding: 6px; font-size: 1.15rem; }

      .at-avatar-picker { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .at-emoji-btn {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        border: 1.5px solid #D5E3D8;
        background: #FFFFFF;
        font-size: 1.15rem;
        cursor: pointer;
      }
      .at-emoji-btn.active { border-color: #04AA6D; background: #ECFDF5; box-shadow: 0 0 0 2px rgba(4,170,109,0.2); }

      .at-pw-wrap { position: relative; display: flex; align-items: center; }
      .at-pw-wrap .at-input { padding-right: 38px; }
      .at-pw-eye {
        position: absolute;
        right: 8px;
        border: none;
        background: none;
        cursor: pointer;
        font-size: 0.95rem;
        opacity: 0.7;
      }
      .at-pw-eye:hover { opacity: 1; }

      .at-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.85rem;
        font-weight: 600;
        color: #334155;
        cursor: pointer;
        margin-top: 2px;
      }
      .at-check input { accent-color: #04AA6D; width: 16px; height: 16px; }

      .at-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        padding-top: 14px;
        margin-top: 6px;
        border-top: 1.5px solid #EEF4EF;
      }
    `}</style>
  )
}
