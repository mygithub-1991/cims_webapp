import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, FormControlLabel, Switch, Alert, CircularProgress,
  Autocomplete,
} from '@mui/material';
import { Add, Edit, Delete, Refresh, VpnKey, ChildCare, Campaign } from '@mui/icons-material';
import MainLayout from '../components/Layout/MainLayout';
import ListSummary from '../components/ListSummary';
import { api } from '../services/api';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { formatDate } from '../utils/dateUtils';
import { useAuth } from '../contexts/AuthContext';

interface AppUser { id: number; username: string; email: string; full_name: string; role: string; is_active: boolean; created_at: number; last_login_at?: number; }
interface Linked { student_id: number; name: string; roll_number: string; }

const ROLES: { value: string; label: string; help: string }[] = [
  { value: 'admin', label: 'Admin', help: 'Everything, including users' },
  { value: 'accountant', label: 'Accountant', help: 'Fees and expenses, view students and reports' },
  { value: 'reception', label: 'Reception', help: 'Students and enquiries, view fees' },
  { value: 'teacher', label: 'Teacher', help: 'Attendance, view students and batches' },
  { value: 'parent', label: 'Parent', help: 'Sees only their own children' },
];
const EMPTY = { username: '', email: '', full_name: '', password: '', role: 'reception', is_active: true };
const err = (e: any, fallback: string) => (typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : fallback);

/** Admin-only: create staff and parent logins, change roles, reset passwords, link parents to children. */
const UsersPage: React.FC = () => {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState<{ u: AppUser; value: string } | null>(null);
  const [link, setLink] = useState<{ u: AppUser; value: Linked[] } | null>(null);
  const [students, setStudents] = useState<Student[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try { setError(''); setUsers(await api.get<AppUser[]>('/auth/users')); }
    catch { setError('Could not load users'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = users.filter((u) => !q.trim() || [u.full_name, u.username, u.email].some((v) => v.toLowerCase().includes(q.trim().toLowerCase())));

  const openForm = (u?: AppUser) => {
    setEditing(u || null);
    setForm(u ? { username: u.username, email: u.email, full_name: u.full_name, password: '', role: u.role, is_active: u.is_active } : EMPTY);
    setError('');
    setFormOpen(true);
  };

  const save = async () => {
    if (saving) return;
    if (!form.full_name.trim() || !form.email.trim() || (!editing && (!form.username.trim() || form.password.length < 6))) {
      setError('Fill name, email, username and a password of at least 6 characters');
      return;
    }
    setSaving(true);
    try {
      if (editing) await api.put(`/auth/users/${editing.id}`, { full_name: form.full_name.trim(), email: form.email.trim(), role: form.role, is_active: form.is_active });
      else await api.post('/auth/register', { username: form.username.trim(), email: form.email.trim(), password: form.password, full_name: form.full_name.trim(), role: form.role });
      setFormOpen(false);
      load();
    } catch (e: any) { setError(err(e, 'Could not save user')); }
    finally { setSaving(false); }
  };

  const remove = async (u: AppUser) => {
    if (!window.confirm(`Delete user "${u.username}"? They can no longer sign in.`)) return;
    try { await api.delete(`/auth/users/${u.id}`); load(); } catch (e: any) { setError(err(e, 'Could not delete user')); }
  };

  const savePw = async () => {
    if (!pw) return;
    try { await api.put(`/auth/users/${pw.u.id}/password`, { new_password: pw.value }); setPw(null); }
    catch (e: any) { setError(err(e, 'Could not change password')); }
  };

  const openLink = async (u: AppUser) => {
    setError('');
    try {
      const [linked, all] = await Promise.all([api.get<Linked[]>(`/parent/links/${u.id}`), studentService.getAll()]);
      setStudents(all);
      setLink({ u, value: linked });
    } catch (e: any) { setError(err(e, 'Could not load children')); }
  };

  const [notice, setNotice] = useState('');
  const [ann, setAnn] = useState<{ title: string; message: string } | null>(null);
  const [published, setPublished] = useState<{ id: number; title: string; created_at: number }[]>([]);
  const openAnn = async () => {
    setError(''); setAnn({ title: '', message: '' });
    setPublished(await api.get<{ id: number; title: string; created_at: number }[]>('/parent/announcements').catch(() => []));
  };
  const unpublish = async (id: number) => {
    try { await api.delete(`/parent/announcements/${id}`); setPublished((p) => p.filter((x) => x.id !== id)); }
    catch (e: any) { setError(err(e, 'Could not delete')); }
  };
  const publish = async () => {
    if (!ann) return;
    try { await api.post('/parent/announcements', ann); setAnn(null); setNotice('Published - parents see it in their portal and app'); }
    catch (e: any) { setError(err(e, 'Could not publish')); }
  };

  const saveLink = async () => {
    if (!link) return;
    try { await api.put(`/parent/links/${link.u.id}`, { student_ids: link.value.map((v) => v.student_id) }); setLink(null); }
    catch (e: any) { setError(err(e, 'Could not save links')); }
  };

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>User Management</Typography>
          <Typography variant="body2" color="text.secondary">Staff and parent logins, and what each role can do</Typography>
        </Box>
        <Box>
          <Button variant="outlined" startIcon={<Campaign />} onClick={openAnn} sx={{ mr: 2 }}>Announce to parents</Button>
          <Button variant="outlined" startIcon={<Refresh />} onClick={load} sx={{ mr: 2 }}>Refresh</Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>Add User</Button>
        </Box>
      </Box>
      <Box sx={{ mb: 2 }}>
        <TextField fullWidth size="small" variant="outlined" placeholder="Search by name, username or email..." value={q} onChange={(e) => setQ(e.target.value)} />
      </Box>
      <ListSummary noun="users" count={shown.length} filtered={!!q} items={[{ label: 'Active', value: users.filter((u) => u.is_active).length }]} />
      {notice && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}
      {error && !formOpen && !pw && !link && !ann && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? <Box sx={{ textAlign: 'center', mt: 4 }}><CircularProgress /></Box> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell>Name</TableCell><TableCell>Username</TableCell><TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell><TableCell>Last login</TableCell><TableCell align="right">Actions</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {shown.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.full_name}</TableCell>
                  <TableCell>{u.username}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Chip size="small" label={u.role} color={u.role === 'admin' ? 'primary' : u.role === 'parent' ? 'secondary' : 'default'} /></TableCell>
                  <TableCell><Chip size="small" label={u.is_active ? 'Active' : 'Inactive'} color={u.is_active ? 'success' : 'default'} /></TableCell>
                  <TableCell>{u.last_login_at ? formatDate(u.last_login_at) : '-'}</TableCell>
                  <TableCell align="right">
                    {u.role === 'parent' && <IconButton size="small" title="Link children" onClick={() => openLink(u)}><ChildCare /></IconButton>}
                    <IconButton size="small" title="Edit" onClick={() => openForm(u)}><Edit /></IconButton>
                    <IconButton size="small" title="Reset password" color="warning" onClick={() => setPw({ u, value: '' })}><VpnKey /></IconButton>
                    <IconButton size="small" title="Delete" color="error" disabled={u.id === me?.id} onClick={() => remove(u)}><Delete /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {shown.length === 0 && <TableRow><TableCell colSpan={7}>No users</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit User' : 'Add User'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <TextField fullWidth required margin="normal" label="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <TextField fullWidth required margin="normal" label="Username" disabled={!!editing} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <TextField fullWidth required margin="normal" type="email" label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {!editing && <TextField fullWidth required margin="normal" type="password" label="Password (min 6 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
          <TextField select fullWidth margin="normal" label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
            helperText={ROLES.find((r) => r.value === form.role)?.help}>
            {ROLES.map((r) => <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>)}
          </TextField>
          {editing && <FormControlLabel control={<Switch checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />} label="Active (can sign in)" />}
          {form.role === 'parent' && !editing && <Alert severity="info" sx={{ mt: 1 }}>After saving, use the child icon on the row to link this parent to their children.</Alert>}
        </DialogContent>
        <DialogActions><Button onClick={() => setFormOpen(false)}>Cancel</Button><Button variant="contained" disabled={saving} onClick={save}>Save</Button></DialogActions>
      </Dialog>

      <Dialog open={!!ann} onClose={() => setAnn(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Announce to all parents</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <TextField fullWidth required autoFocus margin="normal" label="Title" value={ann?.title || ''} onChange={(e) => ann && setAnn({ ...ann, title: e.target.value })} />
          <TextField fullWidth required multiline minRows={3} margin="normal" label="Message" value={ann?.message || ''} onChange={(e) => ann && setAnn({ ...ann, message: e.target.value })} />
          {published.length > 0 && <Typography variant="subtitle2" sx={{ mt: 2 }}>Already published</Typography>}
          {published.map((p) => (
            <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="body2">{p.title} · {formatDate(p.created_at)}</Typography>
              <IconButton size="small" title="Delete" color="error" onClick={() => unpublish(p.id)}><Delete fontSize="small" /></IconButton>
            </Box>
          ))}
        </DialogContent>
        <DialogActions><Button onClick={() => setAnn(null)}>Cancel</Button><Button variant="contained" disabled={!ann?.title.trim() || !ann?.message.trim()} onClick={publish}>Publish</Button></DialogActions>
      </Dialog>

      <Dialog open={!!pw} onClose={() => setPw(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reset password: {pw?.u.username}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <TextField fullWidth autoFocus margin="normal" type="password" label="New password (min 6 characters)" value={pw?.value || ''} onChange={(e) => pw && setPw({ ...pw, value: e.target.value })} />
        </DialogContent>
        <DialogActions><Button onClick={() => setPw(null)}>Cancel</Button><Button variant="contained" disabled={(pw?.value.length || 0) < 6} onClick={savePw}>Update</Button></DialogActions>
      </Dialog>

      <Dialog open={!!link} onClose={() => setLink(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Children of {link?.u.full_name}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <Autocomplete multiple sx={{ mt: 1 }}
            options={students.map((s) => ({ student_id: s.id, name: s.name, roll_number: s.roll_number }))}
            value={link?.value || []}
            onChange={(_, v) => link && setLink({ ...link, value: v })}
            isOptionEqualToValue={(a, b) => a.student_id === b.student_id}
            getOptionLabel={(s) => `${s.name} (${s.roll_number})`}
            renderInput={(params) => <TextField {...params} label="Children (type to search)" />} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>The link follows the child into later academic years.</Typography>
        </DialogContent>
        <DialogActions><Button onClick={() => setLink(null)}>Cancel</Button><Button variant="contained" onClick={saveLink}>Save</Button></DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default UsersPage;
