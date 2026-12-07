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
import { formatDate } from '../utils/dateUtils';
import { useAcademicYear } from '../contexts/AcademicYearContext';

const DAYS = 30;       // look-back window
const MIN_STREAK = 2;  // consecutive latest sessions missed before a student is listed

interface Row { s: Student; streak: number; since: number; }

/** Students who missed their most recent sessions in a row. WhatsApp opens a ready message to the parent. */
const AbsenteesPage: React.FC = () => {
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
      const byId = new Map(students.filter((s) => !s.cancelled_at).map((s) => [s.id, s]));
      const perStudent = new Map<number, typeof att>();
      att.filter((a) => !a.is_deleted).forEach((a) => perStudent.set(a.student_id, [...(perStudent.get(a.student_id) || []), a]));
      const out: Row[] = [];
      perStudent.forEach((recs, id) => {
        const s = byId.get(id);
        if (!s) return;
        recs.sort((a, b) => b.date - a.date);
        let n = 0;
        while (n < recs.length && !recs[n].is_present) n++;
        if (n >= MIN_STREAK) out.push({ s, streak: n, since: recs[n - 1].date });
      });
      setRows(out.sort((a, b) => b.streak - a.streak));
    } catch { setError('Could not load attendance'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, year]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => !t || r.s.name.toLowerCase().includes(t) || r.s.roll_number.toLowerCase().includes(t) || (r.s.contact_number || '').includes(t));
  }, [rows, q]);

  const remind = (r: Row) => {
    const phone = (r.s.parent_contact || r.s.contact_number || '').replace(/\D/g, '');
    if (!phone) return;
    const msg = `Dear Parent, ${r.s.name} (${r.s.roll_number}) has been absent for the last ${r.streak} classes at P4 Mindset Tutorials. Please let us know if everything is fine. Thank you.`;
    window.open(`https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>Absentees</Typography>
          <Typography variant="body2" color="text.secondary">Students who missed their last {MIN_STREAK}+ classes in a row (last {DAYS} days)</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={load}>Refresh</Button>
      </Box>
      <Box sx={{ mb: 2 }}>
        <TextField fullWidth size="small" variant="outlined" placeholder="Search by name, roll number or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
      </Box>
      <ListSummary noun="absentees" count={shown.length} filtered={!!q} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ textAlign: 'center', mt: 4 }}><CircularProgress /></Box> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell>Student</TableCell><TableCell>Roll</TableCell><TableCell>Phone</TableCell><TableCell align="right">Classes missed in a row</TableCell><TableCell>Absent since</TableCell><TableCell align="right">Contact</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.s.id}>
                  <TableCell>{r.s.name}</TableCell>
                  <TableCell>{r.s.roll_number}</TableCell>
                  <TableCell>{r.s.parent_contact || r.s.contact_number || '-'}</TableCell>
                  <TableCell align="right" sx={{ color: 'error.main', fontWeight: 'bold' }}>{r.streak}</TableCell>
                  <TableCell>{formatDate(r.since)}</TableCell>
                  <TableCell align="right"><IconButton size="small" color="success" title="Send WhatsApp message" onClick={() => remind(r)}><WhatsApp /></IconButton></TableCell>
                </TableRow>
              ))}
              {shown.length === 0 && <TableRow><TableCell colSpan={6}>No absentees</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </MainLayout>
  );
};

export default AbsenteesPage;
