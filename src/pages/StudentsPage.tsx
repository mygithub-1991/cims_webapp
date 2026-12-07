import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  DialogContentText,
} from '@mui/material';
import { FormControlLabel, Switch } from '@mui/material';
import { Add, Edit, Delete, Refresh, Visibility, DeleteForever, TrendingUp, Block, Undo } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import MainLayout from '../components/Layout/MainLayout';
import { studentService } from '../services/studentService';
import { batchService } from '../services/batchService';
import { Offer, offerService, offerDiscount, offerLabel } from '../services/offerService';
import { enquiryService } from '../services/enquiryService';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAcademicYear } from '../contexts/AcademicYearContext';
import { Student, Batch } from '../types';
import { formatDate } from '../utils/dateUtils';
import { formatCurrency } from '../utils/formatters';
import ListSummary from '../components/ListSummary';

const StudentsPage: React.FC = () => {
  const canWrite = useAuth().can('students', true);
  const { years, selected: selectedYear, setSelected: selectYear } = useAcademicYear();
  const location = useLocation();
  const navigate = useNavigate();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [enquiryId, setEnquiryId] = useState<number | null>(null);   // set when admitting from an enquiry
  const [promoting, setPromoting] = useState<Student | null>(null);
  const [promoteForm, setPromoteForm] = useState({
    to_year: '', batch_id: '', total_fees: '', payment_mode: '', installment_type: '', roll_number: '',
  });
  const [targetBatches, setTargetBatches] = useState<Batch[]>([]);
  const [promoteError, setPromoteError] = useState('');
  const [promoteBusy, setPromoteBusy] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleteType, setDeleteType] = useState<'soft' | 'hard'>('soft');
  const { hasRole } = useAuth();
  const isAdmin = hasRole([UserRole.ADMIN]);
  const [showCancelled, setShowCancelled] = useState(false);
  const [cancelling, setCancelling] = useState<Student | null>(null);
  const [cancelForm, setCancelForm] = useState({ reason: '', refund: '', mode: 'Cash', refundReason: '', reference: '' });
  const [cancelError, setCancelError] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    roll_number: '',
    payment_mode: 'Installments',
    installment_type: 'Monthly',
    contact_number: '',
    batch_id: '',
    parent_name: '',
    parent_contact: '',
    total_fees: '',   // LIST fee: the saved total_fees is this minus the offer discount
    offer_id: '',
    date_of_joining: new Date().getTime(),
  });

  useEffect(() => { offerService.getAll(true).then(setOffers).catch(() => {}); }, []);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCancelled]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [studentsData, batchesData] = await Promise.all([
        studentService.getAll({ include_cancelled: showCancelled, limit: 5000 } as any),
        batchService.getAll(),
      ]);
      setStudents(studentsData);
      setBatches(batchesData);
    } catch (error) {
      console.error('Failed to load students:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTargetBatches = async (year: string) => {
    const list = await batchService.getAll({ academic_year: year, limit: 200 } as any);
    setTargetBatches(list);
    // pre-select the student's own batch (same name) so no batch is picked at random
    const own = batches.find((b) => b.id === promoting?.batch_id);
    const match = list.find((b) => b.name === own?.name);
    setPromoteForm((f) => ({ ...f, batch_id: match ? String(match.id) : '' }));
    return list;
  };

  const handleOpenPromote = async (student: Student) => {
    const later = years.filter((y) => y.label > selectedYear);
    const target = (later[0] || years[years.length - 1])?.label || '';
    setPromoting(student);
    setPromoteError('');
    setPromoteForm({
      to_year: target,
      batch_id: '',
      total_fees: String(student.total_fees ?? ''),   // pre-filled from this year; change if different
      payment_mode: student.payment_mode || '',
      installment_type: student.installment_type || '',
      roll_number: student.roll_number,
    });
    if (target) await loadTargetBatches(target);
  };

  const handlePromoteYearChange = async (year: string) => {
    setPromoteForm((f) => ({ ...f, to_year: year, batch_id: '' }));
    await loadTargetBatches(year);
  };

  const handleCopyBatches = async () => {
    try {
      await batchService.copyYear(selectedYear, promoteForm.to_year, promoting?.batch_id ? [promoting.batch_id] : undefined);
      await loadTargetBatches(promoteForm.to_year);
    } catch (e: any) {
      setPromoteError(e?.response?.data?.detail || 'Could not copy batches');
    }
  };

  const handleConfirmPromote = async () => {
    if (!promoting) return;
    setPromoteBusy(true);
    setPromoteError('');
    try {
      await studentService.promote(promoting.id, {
        to_academic_year: promoteForm.to_year,
        batch_id: parseInt(promoteForm.batch_id),
        total_fees: parseFloat(promoteForm.total_fees),
        payment_mode: promoteForm.payment_mode,
        installment_type: promoteForm.installment_type || undefined,
        roll_number: promoteForm.roll_number || undefined,
      });
      const target = promoteForm.to_year;
      setPromoting(null);
      selectYear(target);   // jump to the new year to show the promoted student
    } catch (e: any) {
      setPromoteError(e?.response?.data?.detail || 'Promotion failed');
    } finally {
      setPromoteBusy(false);
    }
  };

  // Arriving from "Convert to admission" on the Enquiries page: open the Add dialog pre-filled
  useEffect(() => {
    const st = (location.state || {}) as { prefill?: any; enquiryId?: number };
    if (!st.prefill || loading) return;   // wait for the list so the next roll number can be suggested
    handleOpenDialog();
    setFormData((f) => ({ ...f, name: st.prefill.name || '', contact_number: st.prefill.contact_number || '', parent_name: st.prefill.parent_name || '', offer_id: st.prefill.offer_id ? String(st.prefill.offer_id) : '' }));
    setEnquiryId(st.enquiryId || null);
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleOpenDialog = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({
        name: student.name,
        email: '',
        roll_number: student.roll_number,
        payment_mode: student.payment_mode || 'Installments',
        installment_type: student.installment_type || 'Monthly',
        contact_number: student.contact_number || '',
        batch_id: student.batch_id?.toString() || '',
        parent_name: student.parent_name || '',
        parent_contact: student.parent_contact || '',
        total_fees: ((student.total_fees || 0) + (student.discount_amount || 0)).toString(),
        offer_id: student.offer_id ? String(student.offer_id) : '',
        date_of_joining: student.date_of_joining || new Date().getTime(),
      });
    } else {
      setEditingStudent(null);
      // Suggest the next roll number (P4165 -> P4166) so it is never left blank
      const nums = students
        .map((s) => /^([A-Za-z]*)(\d+)$/.exec(s.roll_number))
        .filter((m): m is RegExpExecArray => !!m);
      const last = nums.sort((a, b) => parseInt(a[2], 10) - parseInt(b[2], 10)).pop();
      const nextRoll = last ? `${last[1]}${parseInt(last[2], 10) + 1}` : '';
      setFormData({
        name: '',
        email: '',
        roll_number: nextRoll,
        payment_mode: 'Installments',
        installment_type: 'Monthly',
        contact_number: '',
        batch_id: '',
        parent_name: '',
        parent_contact: '',
        total_fees: '',
        offer_id: '',
        date_of_joining: new Date().getTime(),
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingStudent(null);
  };

  const handleSubmit = async () => {
    try {
      const offer = offers.find((o) => String(o.id) === formData.offer_id) || null;
      const listFee = parseFloat(formData.total_fees);
      const discount = offerDiscount(listFee, offer);
      const data: any = {
        ...formData,
        batch_id: formData.batch_id ? parseInt(formData.batch_id) : undefined,
        total_fees: listFee - discount,   // net fee: revenue, pending and refunds keep working unchanged
        discount_amount: discount,
        offer_id: offer ? offer.id : null,
        installment_type: formData.payment_mode === 'Installments' ? formData.installment_type : undefined,
      };
      if (editingStudent) delete data.roll_number;   // roll number is not changed from the edit form

      if (editingStudent) {
        await studentService.update(editingStudent.id, data);
      } else {
        await studentService.create(data);
        if (enquiryId) { await enquiryService.update(enquiryId, { status: 'converted' }); setEnquiryId(null); }
      }

      handleCloseDialog();
      loadData();
    } catch (error) {
      console.error('Failed to save student:', error);
      alert((error as any)?.response?.data?.detail && typeof (error as any).response.data.detail === 'string' ? (error as any).response.data.detail : 'Could not save student. Please check the details and try again.');
    }
  };

  const handleOpenViewDialog = (student: Student) => {
    setViewingStudent(student);
    setViewDialogOpen(true);
  };

  const handleCloseViewDialog = () => {
    setViewDialogOpen(false);
    setViewingStudent(null);
  };

  const handleOpenCancel = (student: Student) => {
    setCancelling(student);
    setCancelForm({ reason: '', refund: '', mode: 'Cash', refundReason: '', reference: '' });
    setCancelError('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelling) return;
    const refund = parseFloat(cancelForm.refund) || 0;
    try {
      await studentService.cancelAdmission(cancelling.id, {
        reason: cancelForm.reason.trim(),
        refund_amount: refund,
        refund_mode: refund > 0 ? cancelForm.mode : undefined,
        refund_reason: refund > 0 ? cancelForm.refundReason.trim() : undefined,
        reference: refund > 0 ? cancelForm.reference.trim() || undefined : undefined,
      });
      setCancelling(null);
      loadData();
    } catch (e: any) {
      setCancelError(e?.response?.data?.detail || 'Could not cancel the admission');
    }
  };

  const handleReinstate = async (student: Student) => {
    if (!window.confirm(`Reinstate ${student.name}? A refund already given stays on record.`)) return;
    try {
      await studentService.reinstate(student.id);
      loadData();
    } catch (e: any) {
      window.alert(e?.response?.data?.detail || 'Could not reinstate');
    }
  };

  const handleOpenDeleteDialog = (student: Student, type: 'soft' | 'hard') => {
    setDeletingStudent(student);
    setDeleteType(type);
    setDeleteReason('');
    setDeleteError('');
    setDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeletingStudent(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent || !deleteReason.trim()) return;

    try {
      if (deleteType === 'soft') {
        await studentService.softDelete(deletingStudent.id, deleteReason.trim());
      } else {
        await studentService.hardDelete(deletingStudent.id, deleteReason.trim());
      }
      handleCloseDeleteDialog();
      loadData();
    } catch (error: any) {
      // e.g. 409 "student has fee records" - keep the dialog open and say why
      setDeleteError(error?.response?.data?.detail || 'Failed to delete student');
    }
  };

  const getBatchName = (batchId?: number) => {
    if (!batchId) return '-';
    const batch = batches.find((b) => b.id === batchId);
    return batch?.name || '-';
  };

  const getPendingFees = (student: Student) => {
    return student.cancelled_at ? 0 : student.total_fees - student.paid_fees;  // cancelled: balance written off
  };

  const [batchFilter, setBatchFilter] = useState<string>('');   // '' = all batches

  const filteredStudents = students.filter((student) => {
    if (batchFilter && String(student.batch_id) !== batchFilter) return false;
    const query = searchQuery.toLowerCase();
    return (
      student.name.toLowerCase().includes(query) ||
      student.roll_number.toLowerCase().includes(query) ||
      (student.contact_number && student.contact_number.toLowerCase().includes(query)) ||
      (student.parent_name && student.parent_name.toLowerCase().includes(query))
    );
  });

  if (loading) {
    return (
      <MainLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
          <CircularProgress />
        </Box>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Students
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage student records
          </Typography>
        </Box>
        <Box>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadData}
            sx={{ mr: 2 }}
          >
            Refresh
          </Button>
          {canWrite && <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Student
          </Button>}
        </Box>
      </Box>

      <Box sx={{ mb: 2, display: 'flex', gap: 2 }}>
        <TextField
          select
          label="Batch"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          size="small"
          sx={{ minWidth: 220 }}
        >
          <MenuItem value="">All batches</MenuItem>
          {batches.map((b) => (
            <MenuItem key={b.id} value={String(b.id)}>
              {b.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          fullWidth
          placeholder="Search students by name, roll number, contact, or parent name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          variant="outlined"
          size="small"
        />
      </Box>

      {isAdmin && (
        <FormControlLabel
          control={<Switch checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />}
          label="Show cancelled admissions"
        />
      )}

      <ListSummary
        noun="students"
        count={filteredStudents.length}
        filtered={!!searchQuery || !!batchFilter}
        items={[
          { label: 'Total fees', value: formatCurrency(filteredStudents.reduce((s, x) => s + (x.total_fees || 0), 0)) },
          { label: 'Collected', value: formatCurrency(filteredStudents.reduce((s, x) => s + (x.paid_fees || 0), 0)) },
          { label: 'Pending', value: formatCurrency(filteredStudents.reduce((s, x) => s + Math.max(0, getPendingFees(x)), 0)) },
        ]}
      />

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Batch</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Parent</TableCell>
              <TableCell>Total Fees</TableCell>
              <TableCell>Paid</TableCell>
              <TableCell>Pending</TableCell>
              <TableCell>Joining Date</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredStudents.map((student) => (
              <TableRow key={student.id}>
                <TableCell>
                  {student.name}
                  {student.cancelled_at && (
                    <Chip label="Cancelled" size="small" color="default" sx={{ ml: 1 }} title={student.cancel_reason} />
                  )}
                </TableCell>
                <TableCell>
                  <Chip label={getBatchName(student.batch_id)} size="small" />
                </TableCell>
                <TableCell>{student.contact_number || '-'}</TableCell>
                <TableCell>{student.parent_name || '-'}</TableCell>
                <TableCell>{formatCurrency(student.total_fees)}</TableCell>
                <TableCell>{formatCurrency(student.paid_fees)}</TableCell>
                <TableCell>
                  <Chip
                    label={formatCurrency(getPendingFees(student))}
                    color={getPendingFees(student) > 0 ? 'error' : 'success'}
                    size="small"
                  />
                </TableCell>
                <TableCell>{student.date_of_joining ? formatDate(student.date_of_joining) : '-'}</TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    onClick={() => handleOpenViewDialog(student)}
                    title="View Details"
                  >
                    <Visibility />
                  </IconButton>
                  {isAdmin && canWrite && student.cancelled_at && (
                    <IconButton size="small" onClick={() => handleReinstate(student)} title="Reinstate admission">
                      <Undo />
                    </IconButton>
                  )}
                  {isAdmin && canWrite && !student.cancelled_at && (
                    <IconButton size="small" onClick={() => handleOpenCancel(student)} title="Cancel admission" color="warning">
                      <Block />
                    </IconButton>
                  )}
                  {canWrite && <IconButton
                    size="small"
                    disabled={!!student.cancelled_at}
                    onClick={() => handleOpenPromote(student)}
                    title="Promote to another academic year"
                    color="primary"
                  >
                    <TrendingUp />
                  </IconButton>}
                  {canWrite && <IconButton
                    size="small"
                    onClick={() => handleOpenDialog(student)}
                    title="Edit"
                  >
                    <Edit />
                  </IconButton>}
                  {canWrite && <IconButton
                    size="small"
                    onClick={() => handleOpenDeleteDialog(student, 'soft')}
                    title="Soft Delete"
                    color="warning"
                  >
                    <Delete />
                  </IconButton>}
                  {canWrite && <IconButton
                    size="small"
                    onClick={() => handleOpenDeleteDialog(student, 'hard')}
                    title="Permanent Delete"
                    color="error"
                  >
                    <DeleteForever />
                  </IconButton>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Cancel admission: fees are non-refundable; a refund is an approved exception */}
      <Dialog open={!!cancelling} onClose={() => setCancelling(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Cancel admission of {cancelling?.name}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1 }}>
            Paid so far: <strong>{formatCurrency(cancelling?.paid_fees || 0)}</strong>. Fees already paid are kept (non-refundable)
            and the unpaid balance is written off. Enter a refund only for an approved exception.
          </DialogContentText>
          {cancelError && <Typography color="error" sx={{ mb: 1 }}>{cancelError}</Typography>}
          <TextField
            autoFocus fullWidth required margin="dense" multiline minRows={2} label="Reason for cancelling"
            value={cancelForm.reason} inputProps={{ maxLength: 500 }}
            onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })}
          />
          <TextField
            fullWidth margin="dense" type="number" label="Refund amount (0 = no refund)" value={cancelForm.refund}
            inputProps={{ min: 0, max: cancelling?.paid_fees || 0 }}
            onChange={(e) => setCancelForm({ ...cancelForm, refund: e.target.value })}
          />
          {(parseFloat(cancelForm.refund) || 0) > 0 && (
            <>
              <TextField
                select fullWidth margin="dense" label="Refund mode" value={cancelForm.mode}
                onChange={(e) => setCancelForm({ ...cancelForm, mode: e.target.value })}
              >
                {['Cash', 'UPI', 'Cheque', 'Bank Transfer'].map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </TextField>
              <TextField
                fullWidth required margin="dense" label="Why is a refund being given?" value={cancelForm.refundReason}
                onChange={(e) => setCancelForm({ ...cancelForm, refundReason: e.target.value })}
              />
              <TextField
                fullWidth margin="dense" label="Reference (UPI / cheque no.)" value={cancelForm.reference}
                onChange={(e) => setCancelForm({ ...cancelForm, reference: e.target.value })}
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelling(null)}>Back</Button>
          <Button
            variant="contained" color="warning" onClick={handleConfirmCancel}
            disabled={!cancelForm.reason.trim() || ((parseFloat(cancelForm.refund) || 0) > 0 && !cancelForm.refundReason.trim())}
          >
            Cancel admission
          </Button>
        </DialogActions>
      </Dialog>

      {/* Promote to another academic year */}
      <Dialog open={!!promoting} onClose={() => setPromoting(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Promote {promoting?.name}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Creates a new admission in the chosen year for the same student. Details are copied from
            {' '}{selectedYear}; change anything that is different this year. Fee history of {selectedYear} stays as it is.
          </DialogContentText>
          {promoteError && <Typography color="error" sx={{ mb: 1 }}>{promoteError}</Typography>}
          <TextField
            select fullWidth margin="dense" label="Promote to academic year"
            value={promoteForm.to_year}
            onChange={(e) => handlePromoteYearChange(e.target.value)}
          >
            {years.filter((y) => y.label !== selectedYear).map((y) => (
              <MenuItem key={y.id} value={y.label}>{y.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select fullWidth margin="dense" label="Batch"
            value={promoteForm.batch_id}
            onChange={(e) => setPromoteForm({ ...promoteForm, batch_id: e.target.value })}
            helperText={targetBatches.length === 0 ? `No batches in ${promoteForm.to_year} yet` : ''}
          >
            {targetBatches.map((b) => (
              <MenuItem key={b.id} value={b.id.toString()}>{b.name}{b.time ? ` (${b.time})` : ''}</MenuItem>
            ))}
          </TextField>
          {!targetBatches.some((b) => b.name === batches.find((x) => x.id === promoting?.batch_id)?.name) && (
            <Button size="small" onClick={handleCopyBatches} sx={{ mb: 1 }}>
              Create this student's batch in {promoteForm.to_year}
            </Button>
          )}
          <TextField
            fullWidth margin="dense" label="Roll number" value={promoteForm.roll_number}
            onChange={(e) => setPromoteForm({ ...promoteForm, roll_number: e.target.value })}
          />
          <TextField
            fullWidth margin="dense" label="Total fees" type="number" value={promoteForm.total_fees}
            onChange={(e) => setPromoteForm({ ...promoteForm, total_fees: e.target.value })}
          />
          <TextField
            fullWidth margin="dense" label="Payment mode" value={promoteForm.payment_mode}
            onChange={(e) => setPromoteForm({ ...promoteForm, payment_mode: e.target.value })}
          />
          <TextField
            fullWidth margin="dense" label="Installment type" value={promoteForm.installment_type}
            onChange={(e) => setPromoteForm({ ...promoteForm, installment_type: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPromoting(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleConfirmPromote}
            disabled={promoteBusy || !promoteForm.to_year || !promoteForm.batch_id || !promoteForm.total_fees || !promoteForm.payment_mode}
          >
            Promote
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingStudent ? 'Edit Student' : 'Add Student'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Contact Number"
            value={formData.contact_number}
            onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            select
            label="Batch"
            value={formData.batch_id}
            onChange={(e) => setFormData({ ...formData, batch_id: e.target.value })}
            margin="normal"
          >
            <MenuItem value="">None</MenuItem>
            {batches.map((batch) => (
              <MenuItem key={batch.id} value={batch.id}>
                {batch.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            label="Parent Name"
            value={formData.parent_name}
            onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Parent Contact"
            value={formData.parent_contact}
            onChange={(e) => setFormData({ ...formData, parent_contact: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Roll Number"
            value={formData.roll_number}
            onChange={(e) => setFormData({ ...formData, roll_number: e.target.value })}
            margin="normal"
            required
            disabled={!!editingStudent}
          />
          <TextField
            fullWidth
            select
            label="Payment Mode"
            value={formData.payment_mode}
            onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
            margin="normal"
            required
          >
            <MenuItem value="Installments">Installments</MenuItem>
            <MenuItem value="One-time">One-time</MenuItem>
          </TextField>
          {formData.payment_mode === 'Installments' && (
            <TextField
              fullWidth
              select
              label="Installment Type"
              value={formData.installment_type}
              onChange={(e) => setFormData({ ...formData, installment_type: e.target.value })}
              margin="normal"
            >
              <MenuItem value="Monthly">Monthly</MenuItem>
              <MenuItem value="Quarterly">Quarterly</MenuItem>
              <MenuItem value="Half-yearly">Half-yearly</MenuItem>
            </TextField>
          )}
          <TextField
            fullWidth
            label="Total Fees"
            type="number"
            value={formData.total_fees}
            onChange={(e) => setFormData({ ...formData, total_fees: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            select
            fullWidth
            label="Offer (optional)"
            value={formData.offer_id}
            onChange={(e) => setFormData({ ...formData, offer_id: e.target.value })}
            margin="normal"
            helperText={(() => {
              const o = offers.find((x) => String(x.id) === formData.offer_id);
              const d = offerDiscount(parseFloat(formData.total_fees), o);
              return o && d > 0 ? `Discount ${formatCurrency(d)} -> Net fee ${formatCurrency(parseFloat(formData.total_fees) - d)}` : o?.description || ' ';
            })()}
          >
            <MenuItem value="">No offer</MenuItem>
            {offers.map((o) => <MenuItem key={o.id} value={String(o.id)}>{offerLabel(o)}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingStudent ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={handleCloseViewDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Student Details</DialogTitle>
        <DialogContent>
          {viewingStudent && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">id</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.id}</Typography>

              <Typography variant="subtitle2" color="text.secondary">roll_number</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.roll_number}</Typography>

              <Typography variant="subtitle2" color="text.secondary">name</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.name}</Typography>

              <Typography variant="subtitle2" color="text.secondary">batch_id</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {viewingStudent.batch_id ? `${viewingStudent.batch_id} (${getBatchName(viewingStudent.batch_id)})` : 'null'}
              </Typography>

              <Typography variant="subtitle2" color="text.secondary">contact_number</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.contact_number || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">parent_name</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.parent_name || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">parent_contact</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.parent_contact || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">total_fees</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{formatCurrency(viewingStudent.total_fees)}{viewingStudent.discount_amount ? ` (after ${formatCurrency(viewingStudent.discount_amount)} discount)` : ''}</Typography>

              <Typography variant="subtitle2" color="text.secondary">paid_fees</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{formatCurrency(viewingStudent.paid_fees)}</Typography>

              <Typography variant="subtitle2" color="text.secondary">payment_mode</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.payment_mode || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">installment_type</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.installment_type || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">referred_by</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.referred_by || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">board</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.board || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">school_id</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.school_id || 'null'}</Typography>

              <Typography variant="subtitle2" color="text.secondary">date_of_joining</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {viewingStudent.date_of_joining ? formatDate(viewingStudent.date_of_joining) : 'null'}
              </Typography>

              <Typography variant="subtitle2" color="text.secondary">is_deleted</Typography>
              <Box sx={{ mb: 2 }}>
                <Chip
                  label={viewingStudent.is_deleted ? 'true' : 'false'}
                  color={viewingStudent.is_deleted ? 'error' : 'success'}
                  size="small"
                />
              </Box>

              <Typography variant="subtitle2" color="text.secondary">created_at</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{formatDate(viewingStudent.created_at)}</Typography>

              <Typography variant="subtitle2" color="text.secondary">updated_at</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{formatDate(viewingStudent.updated_at)}</Typography>

              <Typography variant="subtitle2" color="text.secondary">deleted_at</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {viewingStudent.deleted_at ? formatDate(viewingStudent.deleted_at) : 'null'}
              </Typography>

              <Typography variant="subtitle2" color="text.secondary">last_synced_at</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {viewingStudent.last_synced_at ? formatDate(viewingStudent.last_synced_at) : 'null'}
              </Typography>

              <Typography variant="subtitle2" color="text.secondary">sync_status</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>{viewingStudent.sync_status || 'null'}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseViewDialog}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={handleCloseDeleteDialog}>
        <DialogTitle>
          {deleteType === 'soft' ? 'Confirm Soft Delete' : 'Confirm Permanent Delete'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteType === 'soft' ? (
              <>
                Are you sure you want to soft delete <strong>{deletingStudent?.name}</strong>?
                <br />
                <br />
                This will mark the student as deleted but can be restored later.
              </>
            ) : (
              <>
                <strong style={{ color: 'red' }}>WARNING: This action cannot be undone!</strong>
                <br />
                <br />
                Are you sure you want to permanently delete <strong>{deletingStudent?.name}</strong>?
                <br />
                <br />
                All data will be permanently removed from the database.
              </>
            )}
          </DialogContentText>
          <TextField
            autoFocus fullWidth margin="dense" required multiline minRows={2}
            label="Reason for deleting" value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            inputProps={{ maxLength: 500 }}
          />
          {deleteError && <Typography color="error" sx={{ mt: 1 }}>{deleteError}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog}>Cancel</Button>
          <Button
            onClick={handleConfirmDelete}
            disabled={!deleteReason.trim()}
            color={deleteType === 'soft' ? 'warning' : 'error'}
            variant="contained"
          >
            {deleteType === 'soft' ? 'Soft Delete' : 'Permanently Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default StudentsPage;
