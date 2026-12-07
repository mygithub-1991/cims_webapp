import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton,
  TextField, CircularProgress, Alert,
} from '@mui/material';
import { Refresh, WhatsApp } from '@mui/icons-material';
import MainLayout from '../components/Layout/MainLayout';
import ListSummary from '../components/ListSummary';
import { studentService } from '../services/studentService';
import { attendanceService } from '../services/attendanceService';
import { Student } from '../types';
import { formatCurrency } from '../utils/formatters';
import { useAcademicYear } from '../contexts/AcademicYearContext';

const DAYS = 30;

interface Row { s: Student; present: number; total: number; }

/** Per-student monthly summary (attendance + fees) the parent can get on WhatsApp in one tap. */
const ParentUpdatesPage: React.FC = () => {
  const { selected: year } = useAcademicYear();
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const now = Date.now();
      const [students, att] = await Promise.all([
        studentService.getAll(),
        attendanceService.getAll({ start_date: now - DAYS * 86400000, end_date: now, limit: 20000 } as any),
      ]);
      const counts = new Map<number, { present: number; total: number }>();
      att.filter((a) => !a.is_deleted).forEach((a) => {
        const c = counts.get(a.student_id) || { present: 0, total: 0 };
        c.total++; if (a.is_present) c.present++;
        counts.set(a.student_id, c);
      });
      setRows(students.filter((s) => !s.cancelled_at).map((s) => ({ s, ...(counts.get(s.id) || { present: 0, total: 0 }) })));
    } catch { setError('Could not load data'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, year]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => !t || r.s.name.toLowerCase().includes(t) || r.s.roll_number.toLowerCase().includes(t) || (r.s.contact_number || '').includes(t));
  }, [rows, q]);

  const pct = (r: Row) => (r.total ? Math.round((r.present / r.total) * 100) : null);
  const due = (r: Row) => Math.max(0, r.s.total_fees - r.s.paid_fees);

  const send = (r: Row) => {
    const phone = (r.s.parent_contact || r.s.contact_number || '').replace(/\D/g, '');
    if (!phone) return;
    const att = r.total ? `${r.present} of ${r.total} classes (${pct(r)}%)` : 'not recorded';
    const fees = due(r) > 0 ? `${formatCurrency(due(r))} pending of ${formatCurrency(r.s.total_fees)}` : 'fully paid';
    const msg = `Dear Parent, monthly update for ${r.s.name} (${r.s.roll_number}) from P4 Mindset Tutorials.\nAttendance, last ${DAYS} days: ${att}.\nFees ${year || ''}: ${fees}.\nThank you.`;
    window.open(`https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>Parent Updates</Typography>
          <Typography variant="body2" color="text.secondary">Send each parent a monthly attendance and fee summary on WhatsApp</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={load}>Refresh</Button>
      </Box>
      <Box sx={{ mb: 2 }}>
        <TextField fullWidth size="small" variant="outlined" placeholder="Search by name, roll number or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
      </Box>
      <ListSummary noun="students" count={shown.length} filtered={!!q} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ textAlign: 'center', mt: 4 }}><CircularProgress /></Box> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell>Student</TableCell><TableCell>Roll</TableCell><TableCell>Phone</TableCell><TableCell align="right">Attendance (30 days)</TableCell><TableCell align="right">Fees pending</TableCell><TableCell align="right">Send</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.s.id}>
                  <TableCell>{r.s.name}</TableCell>
                  <TableCell>{r.s.roll_number}</TableCell>
                  <TableCell>{r.s.parent_contact || r.s.contact_number || '-'}</TableCell>
                  <TableCell align="right">{r.total ? `${r.present}/${r.total} (${pct(r)}%)` : '-'}</TableCell>
                  <TableCell align="right" sx={{ color: due(r) > 0 ? 'error.main' : undefined }}>{formatCurrency(due(r))}</TableCell>
                  <TableCell align="right"><IconButton size="small" color="success" title="Send WhatsApp update" onClick={() => send(r)}><WhatsApp /></IconButton></TableCell>
                </TableRow>
              ))}
              {shown.length === 0 && <TableRow><TableCell colSpan={6}>No students</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </MainLayout>
  );
};

export default ParentUpdatesPage;
