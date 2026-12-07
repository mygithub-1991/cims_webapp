import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, FormControlLabel, Checkbox, Alert, Tooltip,
} from '@mui/material';
import { Add, Refresh, Edit, Delete, PhoneCallback, PersonAdd, ThumbDown } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/Layout/MainLayout';
import ListSummary from '../components/ListSummary';
import { useAcademicYear } from '../contexts/AcademicYearContext';
import { Enquiry, EnquiryStatus, ENQUIRY_STATUSES, enquiryService } from '../services/enquiryService';
import { Offer, offerService, offerLabel } from '../services/offerService';

const SOURCES = ['Walk-in', 'Phone call', 'Referral', 'Social media', 'Poster / hoarding', 'Other'];
const LOST_REASONS = ['Fees too high', 'Location', 'Timing', 'Joined elsewhere', 'Not interested', 'Other'];
const COLORS: Record<EnquiryStatus, 'default' | 'info' | 'warning' | 'success' | 'error' | 'primary'> =
  { new: 'info', contacted: 'primary', visited: 'warning', offer_given: 'warning', converted: 'success', lost: 'error' };
const fmt = (ms?: number) => (ms ? new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const toInput = (ms?: number) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');
const fromInput = (v: string) => (v ? new Date(v + 'T10:00:00').getTime() : undefined);
const EMPTY = { child_name: '', parent_name: '', contact_number: '', class_name: '', school_name: '', source: 'Walk-in', referred_by: '', offer_id: '', next_followup: '', notes: '' };

const EnquiriesPage: React.FC = () => {
  const navigate = useNavigate();
  const { selected: year } = useAcademicYear();
  const [list, setList] = useState<Enquiry[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [due, setDue] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);   // stops a double click creating two records
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [follow, setFollow] = useState<{ e: Enquiry; note: string; next: string; status: string } | null>(null);
  const [lost, setLost] = useState<{ e: Enquiry; reason: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      setList(await enquiryService.getAll({ academic_year: year || undefined, q: q || undefined, due: due || undefined }));
    } catch { setError('Could not load enquiries'); }
  }, [year, q, due]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { offerService.getAll(true).then(setOffers).catch(() => {}); }, []);

  // status chips filter on the client so the funnel counts stay visible
  const shown = status ? list.filter((e) => e.status === status) : list;
  const counts = ENQUIRY_STATUSES.map((s) => [s, list.filter((e) => e.status === s).length] as const);
  // funnel by source: which channel actually brings admissions
  const bySource = Object.entries(list.reduce((m, e) => {
    const k = e.source || 'Unknown';
    m[k] = m[k] || { n: 0, won: 0 };
    m[k].n++; if (e.status === 'converted') m[k].won++;
    return m;
  }, {} as Record<string, { n: number; won: number }>)).sort((a, b) => b[1].n - a[1].n);
  const offerName = (id?: number) => (id ? offers.find((o) => o.id === id)?.name || `#${id}` : '');

  const openForm = (e?: Enquiry) => {
    setEditing(e || null);
    setForm(e ? { child_name: e.child_name, parent_name: e.parent_name || '', contact_number: e.contact_number, class_name: e.class_name || '', school_name: e.school_name || '',
      source: e.source || 'Walk-in', referred_by: e.referred_by || '', offer_id: e.offer_id ? String(e.offer_id) : '', next_followup: toInput(e.next_followup), notes: '' } : EMPTY);
    setError('');
    setFormOpen(true);
  };

  const save = async () => {
    if (saving) return;
    if (!form.child_name.trim() || !form.contact_number.trim()) { setError('Child name and phone are required'); return; }
    setSaving(true);
    try {
      // duplicate phone is a warning, never a block
      const dup = await enquiryService.check(form.contact_number.trim());
      const others = dup.enquiries - (editing && editing.contact_number === form.contact_number.trim() ? 1 : 0) + dup.students;
      if (others > 0 && !window.confirm(`This number already exists (${dup.enquiries} enquiries, ${dup.students} students). Save anyway?`)) return;
      const { notes, next_followup, offer_id, ...rest } = form;
      const data: any = { ...rest, offer_id: offer_id ? parseInt(offer_id) : undefined, next_followup: fromInput(next_followup) };
      if (editing) await enquiryService.update(editing.id, data);
      else await enquiryService.create({ ...data, notes, academic_year: year || undefined });
      setFormOpen(false);
      load();
    } catch (e: any) { setError(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not save'); }
    finally { setSaving(false); }
  };

  const saveFollow = async () => {
    if (!follow || !follow.note.trim()) return;
    await enquiryService.followUp(follow.e.id, { note: follow.note.trim(), next_followup: fromInput(follow.next), status: (follow.status || undefined) as EnquiryStatus | undefined });
    setFollow(null);
    load();
  };

  const saveLost = async () => {
    if (!lost || !lost.reason) return;
    await enquiryService.update(lost.e.id, { status: 'lost', lost_reason: lost.reason });
    setLost(null);
    load();
  };

  const convert = (e: Enquiry) =>
    // StudentsPage opens its Add dialog pre-filled and marks the enquiry converted after saving
    navigate('/students', { state: { prefill: { name: e.child_name, contact_number: e.contact_number, parent_name: e.parent_name, offer_id: e.offer_id }, enquiryId: e.id } });

  const remove = async (e: Enquiry) => {
    if (!window.confirm(`Delete enquiry for ${e.child_name}?`)) return;
    await enquiryService.delete(e.id);
    load();
  };

  const set = (k: keyof typeof EMPTY) => (ev: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: ev.target.value });
  const isOpen = (e: Enquiry) => e.status !== 'converted' && e.status !== 'lost';

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>Enquiries</Typography>
          <Typography variant="body2" color="text.secondary">Track admission enquiries and follow-ups</Typography>
        </Box>
        <Box>
          <Button variant="outlined" startIcon={<Refresh />} onClick={load} sx={{ mr: 2 }}>Refresh</Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>New enquiry</Button>
        </Box>
      </Box>
      <Box sx={{ mb: 2 }}>
        <TextField fullWidth size="small" variant="outlined" placeholder="Search by child name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
      </Box>
      <ListSummary noun="enquiries" count={shown.length} filtered={!!q || !!status || due} items={[{ label: 'Follow-ups overdue', value: list.filter((e) => isOpen(e) && !!e.next_followup && e.next_followup < Date.now()).length }]} />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        {counts.map(([s, n]) => <Chip key={s} color={COLORS[s]} variant={status === s ? 'filled' : 'outlined'} label={`${s.replace('_', ' ')}: ${n}`} onClick={() => setStatus(status === s ? '' : s)} />)}
      </Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <FormControlLabel control={<Checkbox checked={due} onChange={(e) => setDue(e.target.checked)} />} label="Follow-ups due" />
      </Box>
      {bySource.length > 0 && (
        <TableContainer component={Paper} sx={{ mb: 2 }}>
          <Table size="small">
            <TableHead><TableRow><TableCell>Source</TableCell><TableCell align="right">Enquiries</TableCell><TableCell align="right">Admitted</TableCell><TableCell align="right">Conversion</TableCell></TableRow></TableHead>
            <TableBody>
              {bySource.map(([s, v]) => (
                <TableRow key={s}><TableCell>{s}</TableCell><TableCell align="right">{v.n}</TableCell><TableCell align="right">{v.won}</TableCell><TableCell align="right">{Math.round((v.won / v.n) * 100)}%</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {error && !formOpen && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead><TableRow><TableCell>Child</TableCell><TableCell>Phone</TableCell><TableCell>Class</TableCell><TableCell>Source</TableCell><TableCell>Offer</TableCell><TableCell>Status</TableCell><TableCell>Next follow-up</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {shown.map((e) => (
              <TableRow key={e.id} hover>
                <TableCell>{e.child_name}{e.parent_name ? <Typography variant="caption" display="block" color="text.secondary">{e.parent_name}</Typography> : null}</TableCell>
                <TableCell>{e.contact_number}</TableCell>
                <TableCell>{e.class_name}</TableCell>
                <TableCell>{e.source}</TableCell>
                <TableCell>{offerName(e.offer_id)}</TableCell>
                <TableCell><Chip size="small" color={COLORS[e.status]} label={e.status.replace('_', ' ')} />{e.lost_reason ? <Typography variant="caption" display="block">{e.lost_reason}</Typography> : null}</TableCell>
                <TableCell sx={{ color: isOpen(e) && e.next_followup && e.next_followup < Date.now() ? 'error.main' : undefined }}>{fmt(e.next_followup)}</TableCell>
                <TableCell align="right">
                  {isOpen(e) && <>
                    <Tooltip title="Add follow-up"><IconButton onClick={() => setFollow({ e, note: '', next: '', status: '' })}><PhoneCallback /></IconButton></Tooltip>
                    <Tooltip title="Convert to admission"><IconButton color="success" onClick={() => convert(e)}><PersonAdd /></IconButton></Tooltip>
                    <Tooltip title="Mark lost"><IconButton color="warning" onClick={() => setLost({ e, reason: '' })}><ThumbDown /></IconButton></Tooltip>
                  </>}
                  <Tooltip title="Edit / history"><IconButton onClick={() => openForm(e)}><Edit /></IconButton></Tooltip>
                  <IconButton color="error" onClick={() => remove(e)}><Delete /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && <TableRow><TableCell colSpan={8}>No enquiries</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit enquiry' : 'New enquiry'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <TextField fullWidth margin="dense" label="Child name *" value={form.child_name} onChange={set('child_name')} />
          <TextField fullWidth margin="dense" label="Parent name" value={form.parent_name} onChange={set('parent_name')} />
          <TextField fullWidth margin="dense" label="Phone *" value={form.contact_number} onChange={set('contact_number')} />
          <TextField fullWidth margin="dense" label="Class" value={form.class_name} onChange={set('class_name')} />
          <TextField fullWidth margin="dense" label="School" value={form.school_name} onChange={set('school_name')} />
          <TextField select fullWidth margin="dense" label="Source" value={form.source} onChange={set('source')}>{SOURCES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField>
          <TextField fullWidth margin="dense" label="Referred by" value={form.referred_by} onChange={set('referred_by')} />
          <TextField select fullWidth margin="dense" label="Offer" value={form.offer_id} onChange={set('offer_id')}>
            <MenuItem value="">No offer</MenuItem>{offers.map((o) => <MenuItem key={o.id} value={String(o.id)}>{offerLabel(o)}</MenuItem>)}
          </TextField>
          <TextField fullWidth margin="dense" type="date" label="Next follow-up" InputLabelProps={{ shrink: true }} value={form.next_followup} onChange={set('next_followup')} />
          {!editing && <TextField fullWidth margin="dense" multiline minRows={2} label="Notes" value={form.notes} onChange={set('notes')} />}
          {editing?.notes && <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 2 }} color="text.secondary">{editing.notes}</Typography>}
        </DialogContent>
        <DialogActions><Button onClick={() => setFormOpen(false)}>Cancel</Button><Button variant="contained" disabled={saving} onClick={save}>Save</Button></DialogActions>
      </Dialog>

      <Dialog open={!!follow} onClose={() => setFollow(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Follow-up: {follow?.e.child_name}</DialogTitle>
        <DialogContent>
          <TextField fullWidth margin="dense" multiline minRows={2} label="What happened? *" value={follow?.note || ''} onChange={(e) => follow && setFollow({ ...follow, note: e.target.value })} />
          <TextField select fullWidth margin="dense" label="Move to status (optional)" value={follow?.status || ''} onChange={(e) => follow && setFollow({ ...follow, status: e.target.value })}>
            <MenuItem value="">Keep current</MenuItem>{['contacted', 'visited', 'offer_given'].map((s) => <MenuItem key={s} value={s}>{s.replace('_', ' ')}</MenuItem>)}
          </TextField>
          <TextField fullWidth margin="dense" type="date" label="Next follow-up" InputLabelProps={{ shrink: true }} value={follow?.next || ''} onChange={(e) => follow && setFollow({ ...follow, next: e.target.value })} />
        </DialogContent>
        <DialogActions><Button onClick={() => setFollow(null)}>Cancel</Button><Button variant="contained" onClick={saveFollow}>Save</Button></DialogActions>
      </Dialog>

      <Dialog open={!!lost} onClose={() => setLost(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Why was {lost?.e.child_name} lost?</DialogTitle>
        <DialogContent>
          <TextField select fullWidth margin="dense" label="Reason *" value={lost?.reason || ''} onChange={(e) => lost && setLost({ ...lost, reason: e.target.value })}>{LOST_REASONS.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}</TextField>
        </DialogContent>
        <DialogActions><Button onClick={() => setLost(null)}>Cancel</Button><Button variant="contained" color="error" disabled={!lost?.reason} onClick={saveLost}>Mark lost</Button></DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default EnquiriesPage;
