import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton,
  TextField, MenuItem, CircularProgress, Alert,
} from '@mui/material';
import { Refresh, WhatsApp } from '@mui/icons-material';
import MainLayout from '../components/Layout/MainLayout';
import ListSummary from '../components/ListSummary';
import { studentService } from '../services/studentService';
import { batchService } from '../services/batchService';
import { Student, Batch } from '../types';
import { formatCurrency } from '../utils/formatters';
import { useAcademicYear } from '../contexts/AcademicYearContext';

/** Students with fees still due (selected year). Reminder opens WhatsApp with a ready message. */
const PendingFeesPage: React.FC = () => {
  const { selected: year } = useAcademicYear();
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [q, setQ] = useState('');
  const [batchId, setBatchId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, b] = await Promise.all([studentService.getAll(), batchService.getAll()]);
      setStudents(s);
      setBatches(b);
    } catch { setError('Could not load pending fees'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, year]);

  const batchName = (id?: number) => batches.find((b) => b.id === id)?.name || '-';
  const due = (s: Student) => s.total_fees - s.paid_fees;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return students
      .filter((s) => !s.cancelled_at && due(s) > 0)
      .filter((s) => !batchId || String(s.batch_id) === batchId)
      .filter((s) => !t || s.name.toLowerCase().includes(t) || s.roll_number.toLowerCase().includes(t) || (s.contact_number || '').includes(t))
      .sort((a, b) => due(b) - due(a));
  }, [students, q, batchId]);

  const remind = (s: Student) => {
    const phone = (s.parent_contact || s.contact_number || '').replace(/\D/g, '');
    if (!phone) return;
    const msg = `Dear Parent, this is a reminder from P4 Mindset Tutorials. Fees pending for ${s.name} (${s.roll_number}) for ${year || 'this year'}: ${formatCurrency(due(s))}. Kindly pay at the earliest. Thank you.`;
    window.open(`https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>Pending Fees</Typography>
          <Typography variant="body2" color="text.secondary">Students with fees still due, highest first</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={load}>Refresh</Button>
      </Box>

      <Box sx={{ mb: 2, display: 'flex', gap: 2 }}>
        <TextField fullWidth size="small" variant="outlined" placeholder="Search by name, roll number or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        <TextField select size="small" label="Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)} sx={{ minWidth: 220 }}>
          <MenuItem value="">All batches</MenuItem>
          {batches.map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.name}</MenuItem>)}
        </TextField>
      </Box>

      <ListSummary noun="students with dues" count={rows.length} filtered={!!q || !!batchId}
        items={[{ label: 'Total pending', value: formatCurrency(rows.reduce((t, s) => t + due(s), 0)) }]} />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ textAlign: 'center', mt: 4 }}><CircularProgress /></Box> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Student</TableCell><TableCell>Roll</TableCell><TableCell>Batch</TableCell><TableCell>Phone</TableCell>
                <TableCell align="right">Total</TableCell><TableCell align="right">Paid</TableCell><TableCell align="right">Pending</TableCell>
                <TableCell align="right">Remind</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.name}</TableCell>
                  <TableCell>{s.roll_number}</TableCell>
                  <TableCell>{batchName(s.batch_id)}</TableCell>
                  <TableCell>{s.parent_contact || s.contact_number || '-'}</TableCell>
                  <TableCell align="right">{formatCurrency(s.total_fees)}</TableCell>
                  <TableCell align="right">{formatCurrency(s.paid_fees)}</TableCell>
                  <TableCell align="right" sx={{ color: 'error.main', fontWeight: 'bold' }}>{formatCurrency(due(s))}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" color="success" title="Send WhatsApp reminder" onClick={() => remind(s)}><WhatsApp /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={8}>No pending fees</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </MainLayout>
  );
};

export default PendingFeesPage;
