import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Chip, FormControlLabel, Switch, Alert,
} from '@mui/material';
import { Add, Refresh, Edit, Delete } from '@mui/icons-material';
import MainLayout from '../components/Layout/MainLayout';
import ListSummary from '../components/ListSummary';
import { Offer, offerService } from '../services/offerService';

const EMPTY = { name: '', offer_type: 'percent' as Offer['offer_type'], value: '', description: '', is_active: true };

/** Admin-only master list. Anyone can link an active offer to an enquiry or admission. */
const OffersPage: React.FC = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);   // stops a double click creating two records

  const load = async () => setOffers(await offerService.getAll());
  useEffect(() => { load().catch(() => setError('Could not load offers')); }, []);

  const openForm = (o?: Offer) => {
    setEditing(o || null);
    setForm(o ? { name: o.name, offer_type: o.offer_type, value: String(o.value), description: o.description || '', is_active: o.is_active } : EMPTY);
    setError('');
    setOpen(true);
  };

  const save = async () => {
    if (saving) return;
    const value = form.offer_type === 'perk' ? 0 : parseFloat(form.value);
    if (!form.name.trim() || isNaN(value) || value < 0 || (form.offer_type === 'percent' && value > 100)) {
      setError('Enter a name and a valid value (percent must be 0-100)');
      return;
    }
    setSaving(true);
    try {
      const data = { name: form.name.trim(), offer_type: form.offer_type, value, description: form.description, is_active: form.is_active };
      if (editing) await offerService.update(editing.id, data); else await offerService.create(data);
      setOpen(false);
      load();
    } catch (e: any) {
      setError(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not save offer');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (o: Offer) => {
    if (!window.confirm(`Delete offer "${o.name}"? Students already linked keep their discount.`)) return;
    await offerService.delete(o.id);
    load();
  };

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>Offers</Typography>
          <Typography variant="body2" color="text.secondary">Discounts and perks that can be linked to enquiries and admissions</Typography>
        </Box>
        <Box>
          <Button variant="outlined" startIcon={<Refresh />} onClick={() => load().catch(() => setError('Could not load offers'))} sx={{ mr: 2 }}>Refresh</Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>Add offer</Button>
        </Box>
      </Box>
      <ListSummary noun="offers" count={offers.length} items={[{ label: 'Active', value: offers.filter((o) => o.is_active).length }]} />
      {error && !open && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow><TableCell>Name</TableCell><TableCell>Type</TableCell><TableCell>Value</TableCell><TableCell>Description</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {offers.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.name}</TableCell>
                <TableCell>{o.offer_type}</TableCell>
                <TableCell>{o.offer_type === 'percent' ? `${o.value}%` : o.offer_type === 'flat' ? `₹${o.value}` : '-'}</TableCell>
                <TableCell>{o.description}</TableCell>
                <TableCell><Chip size="small" label={o.is_active ? 'Active' : 'Inactive'} color={o.is_active ? 'success' : 'default'} /></TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => openForm(o)}><Edit /></IconButton>
                  <IconButton color="error" onClick={() => remove(o)}><Delete /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {offers.length === 0 && <TableRow><TableCell colSpan={6}>No offers yet. Add e.g. "Sibling 20% off", "Free picnic" (perk).</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editing ? 'Edit offer' : 'New offer'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
          <TextField fullWidth margin="dense" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <TextField select fullWidth margin="dense" label="Type" value={form.offer_type} onChange={(e) => setForm({ ...form, offer_type: e.target.value as Offer['offer_type'] })}>
            <MenuItem value="percent">Percent off</MenuItem>
            <MenuItem value="flat">Flat amount off</MenuItem>
            <MenuItem value="perk">Perk (no money off, e.g. free picnic)</MenuItem>
          </TextField>
          {form.offer_type !== 'perk' && (
            <TextField fullWidth margin="dense" type="number" label={form.offer_type === 'percent' ? 'Percent' : 'Amount (₹)'} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          )}
          <TextField fullWidth margin="dense" label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormControlLabel control={<Switch checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />} label="Active" />
        </DialogContent>
        <DialogActions><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="contained" disabled={saving} onClick={save}>Save</Button></DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default OffersPage;
