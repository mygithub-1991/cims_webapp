import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Card, CardContent, Table, TableBody, TableCell, TableHead, TableRow, Chip, CircularProgress, Alert,
} from '@mui/material';
import { Refresh } from '@mui/icons-material';
import MainLayout from '../components/Layout/MainLayout';
import { api } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import { formatDate } from '../utils/dateUtils';

interface Payment { receipt_id: string; amount: number; method: string; date: number; }
interface YearFees { academic_year: string; total_fees: number; paid_fees: number; pending: number; payments: Payment[]; }
interface Notice { id: number; title: string; message: string; created_at: number; }
interface Child {
  name: string; roll_number: string; batch?: string;
  attendance_30d: { present: number; total: number };
  years: YearFees[];
}

/** What a parent sees after signing in: only their own children's attendance, fees and receipts. */
const ParentPortalPage: React.FC = () => {
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [seen, setSeen] = useState(0);   // in-app notification: ids above this are NEW (swap for push once Firebase is set up)

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError(''); setChildren(await api.get<Child[]>('/parent/children'));
      const list = (await api.get<Notice[]>('/parent/announcements').catch(() => [] as Notice[])).slice(0, 5);
      setNotices(list); setSeen(Number(localStorage.getItem('seen_announcement') || 0));
      if (list.length) localStorage.setItem('seen_announcement', String(Math.max(...list.map((n) => n.id))));
    }
    catch { setError('Could not load your children'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>My Children</Typography>
          <Typography variant="body2" color="text.secondary">Attendance, fees and receipts</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={load}>Refresh</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ textAlign: 'center', mt: 4 }}><CircularProgress /></Box> : (
        <>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Announcements</Typography>
              {notices.length === 0 && <Typography variant="body2" color="text.secondary">No announcements yet.</Typography>}
              {notices.map((n) => (
                <Box key={n.id} sx={{ mb: 1.5 }}>
                  <Typography fontWeight="bold">{n.id > seen && <Chip size="small" color="primary" label="NEW" sx={{ mr: 1 }} />}{n.title}</Typography>
                  <Typography variant="body2">{n.message}</Typography>
                  <Typography variant="caption" color="text.secondary">{formatDate(n.created_at)}</Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
          {children.length === 0 && !error && <Alert severity="info">No children are linked to your login yet. Please ask the institute office.</Alert>}
          {children.map((c) => {
            const a = c.attendance_30d;
            return (
              <Card key={c.roll_number} sx={{ mb: 3 }}>
                <CardContent>
                  <Typography variant="h5">{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>Roll {c.roll_number}{c.batch ? ` · ${c.batch}` : ''}</Typography>
                  <Typography sx={{ mb: 2 }}>
                    Attendance, last 30 days: <b>{a.total ? `${a.present} of ${a.total} classes (${Math.round((a.present / a.total) * 100)}%)` : 'not recorded'}</b>
                  </Typography>
                  {c.years.map((y) => (
                    <Box key={y.academic_year} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle1" fontWeight="bold">{y.academic_year}</Typography>
                        <Chip size="small" label={y.pending > 0 ? `Pending ${formatCurrency(y.pending)}` : 'Fully paid'} color={y.pending > 0 ? 'error' : 'success'} />
                        <Typography variant="body2" color="text.secondary">{formatCurrency(y.paid_fees)} paid of {formatCurrency(y.total_fees)}</Typography>
                      </Box>
                      {y.payments.length > 0 && (
                        <Table size="small">
                          <TableHead><TableRow><TableCell>Receipt</TableCell><TableCell>Date</TableCell><TableCell>Method</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead>
                          <TableBody>
                            {y.payments.map((p) => (
                              <TableRow key={p.receipt_id}><TableCell>{p.receipt_id}</TableCell><TableCell>{formatDate(p.date)}</TableCell><TableCell>{p.method}</TableCell><TableCell align="right">{formatCurrency(p.amount)}</TableCell></TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </Box>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </>
      )}
    </MainLayout>
  );
};

export default ParentPortalPage;
