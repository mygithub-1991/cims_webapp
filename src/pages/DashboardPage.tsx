import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
} from '@mui/material';
import {
  People,
  School,
  Group,
  AttachMoney,
  Receipt,
  TrendingUp,
  CheckCircle,
  Warning,
  ContactPhone,
} from '@mui/icons-material';
import { studentService } from '../services/studentService';
import { enquiryService } from '../services/enquiryService';
import { teacherService } from '../services/teacherService';
import { batchService } from '../services/batchService';
import { feeService } from '../services/feeService';
import { expenseService } from '../services/expenseService';
import { formatCurrency } from '../utils/formatters';
import MainLayout from '../components/Layout/MainLayout';
import ExpenseAnalyzer from '../components/ExpenseAnalyzer';
import { useAcademicYear } from '../contexts/AcademicYearContext';
import { Expense } from '../types';

interface Stats {
  totalStudents: number;
  totalTeachers: number;
  totalBatches: number;
  totalRevenue: number;
  totalExpenses: number;
  pendingFees: number;
}

// the API caps lists at 100 rows by default, which silently under-counted totals
const ALL = 5000;

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalStudents: 0,
    totalTeachers: 0,
    totalBatches: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    pendingFees: 0,
  });
  const [loading, setLoading] = useState(true);
  const [followUpsDue, setFollowUpsDue] = useState(0);
  const [expenseList, setExpenseList] = useState<Expense[]>([]);
  const { selected: academicYear } = useAcademicYear();

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [academicYear]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // a role without access to one module (403) still gets the rest of the dashboard
      const orEmpty = <T,>(p: Promise<T[]>): Promise<T[]> => p.catch(() => [] as T[]);
      const [students, teachers, batches, fees, expenses] = await Promise.all([
        orEmpty(studentService.getAll({ limit: ALL } as any)),
        orEmpty(teacherService.getAll({ limit: ALL } as any)),
        orEmpty(batchService.getAll({ limit: ALL } as any)),
        orEmpty(feeService.getAll({ limit: ALL })),
        orEmpty(expenseService.getAll({ limit: ALL } as any)),
      ]);

      const totalRevenue = fees.reduce((sum, fee) => sum + fee.amount_paid, 0);
      const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
      const pendingFees = students.reduce(
        (sum, student) => sum + Math.max(0, student.total_fees - student.paid_fees),
        0
      );

      // optional: a failed enquiry call must not blank the dashboard
      enquiryService.getAll({ academic_year: academicYear || undefined, due: true }).then((r) => setFollowUpsDue(r.length)).catch(() => setFollowUpsDue(0));
      setExpenseList(expenses);
      setStats({
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalBatches: batches.length,
        totalRevenue,
        totalExpenses,
        pendingFees,
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({
    title,
    value,
    icon,
    color,
    format = 'number',
  }: {
    title: string;
    value: number;
    icon: React.ReactElement;
    color: string;
    format?: 'number' | 'currency';
  }) => (
    <Card sx={{ height: '100%', minWidth: 200 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography color="text.secondary" gutterBottom variant="overline">
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {format === 'currency' ? formatCurrency(value) : value}
            </Typography>
          </Box>
          <Box
            sx={{
              bgcolor: color,
              borderRadius: 2,
              p: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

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
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Welcome to CIMS Dashboard
        </Typography>
      </Box>

      {/* Stats Cards using Flexbox */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Box sx={{ flex: '1 1 calc(25% - 16px)', minWidth: 200 }}>
          <StatCard
            title="Total Students"
            value={stats.totalStudents}
            icon={<People sx={{ color: 'white' }} />}
            color="#1976d2"
          />
        </Box>

        <Box sx={{ flex: '1 1 calc(25% - 16px)', minWidth: 200 }}>
          <StatCard
            title="Total Teachers"
            value={stats.totalTeachers}
            icon={<School sx={{ color: 'white' }} />}
            color="#2e7d32"
          />
        </Box>

        <Box sx={{ flex: '1 1 calc(25% - 16px)', minWidth: 200 }}>
          <StatCard
            title="Total Batches"
            value={stats.totalBatches}
            icon={<Group sx={{ color: 'white' }} />}
            color="#ed6c02"
          />
        </Box>

        <Box sx={{ flex: '1 1 calc(25% - 16px)', minWidth: 200 }}>
          <StatCard
            title="Pending Fees"
            value={stats.pendingFees}
            icon={<Warning sx={{ color: 'white' }} />}
            color="#d32f2f"
            format="currency"
          />
        </Box>
      </Box>

      {/* Financial Stats Row */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Box sx={{ flex: '1 1 calc(33.333% - 16px)', minWidth: 250 }}>
          <StatCard
            title="Total Revenue"
            value={stats.totalRevenue}
            icon={<AttachMoney sx={{ color: 'white' }} />}
            color="#388e3c"
            format="currency"
          />
        </Box>

        <Box sx={{ flex: '1 1 calc(33.333% - 16px)', minWidth: 250 }}>
          <StatCard
            title="Total Expenses"
            value={stats.totalExpenses}
            icon={<Receipt sx={{ color: 'white' }} />}
            color="#f57c00"
            format="currency"
          />
        </Box>

        <Box sx={{ flex: '1 1 calc(33.333% - 16px)', minWidth: 250 }}>
          <StatCard
            title="Net Profit"
            value={stats.totalRevenue - stats.totalExpenses}
            icon={<TrendingUp sx={{ color: 'white' }} />}
            color="#0288d1"
            format="currency"
          />
        </Box>
      </Box>

      <Box sx={{ mb: 3, maxWidth: 320, cursor: 'pointer' }} onClick={() => navigate('/enquiries')}>
        <StatCard title="Enquiry follow-ups due" value={followUpsDue} icon={<ContactPhone sx={{ color: 'white' }} />} color={followUpsDue > 0 ? '#d32f2f' : '#2e7d32'} />
      </Box>

      {/* Expense Analyzer */}
      <ExpenseAnalyzer expenses={expenseList} feesCollected={stats.totalRevenue} academicYear={academicYear} />

      {/* Quick Actions */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Quick Actions
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
            <Box
              onClick={() => navigate('/attendance')}
              sx={{
                p: 2,
                bgcolor: 'primary.light',
                borderRadius: 1,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'primary.main', color: 'white' },
                transition: 'all 0.3s',
              }}
            >
              <CheckCircle />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Mark Attendance
              </Typography>
            </Box>

            <Box
              onClick={() => navigate('/fees')}
              sx={{
                p: 2,
                bgcolor: 'success.light',
                borderRadius: 1,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'success.main', color: 'white' },
                transition: 'all 0.3s',
              }}
            >
              <AttachMoney />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Collect Fee
              </Typography>
            </Box>

            <Box
              onClick={() => navigate('/students')}
              sx={{
                p: 2,
                bgcolor: 'warning.light',
                borderRadius: 1,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'warning.main', color: 'white' },
                transition: 'all 0.3s',
              }}
            >
              <People />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Add Student
              </Typography>
            </Box>

            <Box
              onClick={() => navigate('/expenses')}
              sx={{
                p: 2,
                bgcolor: 'info.light',
                borderRadius: 1,
                cursor: 'pointer',
                '&:hover': { bgcolor: 'info.main', color: 'white' },
                transition: 'all 0.3s',
              }}
            >
              <Receipt />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Add Expense
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </MainLayout>
  );
};

export default DashboardPage;
