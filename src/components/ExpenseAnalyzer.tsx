import React, { useMemo } from 'react';
import { Card, CardContent, Typography, Box, Divider, useTheme } from '@mui/material';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Expense } from '../types';
import { formatCurrency } from '../utils/formatters';
import { formatDate } from '../utils/dateUtils';

// One hue for magnitude (validated categorical slot 1); text always uses text tokens, never the series colour.
const BAR_LIGHT = '#257de0';
const BAR_DARK = '#338ced';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Props {
  expenses: Expense[];
  /** Fees collected in the same academic year, to show what is left after expenses. */
  feesCollected: number;
  /** e.g. "2026-2027" - sets the April-March month axis. */
  academicYear: string;
}

const compact = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(n % 100000 ? 1 : 0)}L` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);

const ChartTooltip: React.FC<any> = ({ active, payload, label }) => {
  const theme = useTheme();
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <Box sx={{ bgcolor: 'background.paper', border: `1px solid ${theme.palette.divider}`, borderRadius: 1, p: 1, boxShadow: 2 }}>
      <Typography variant="caption" color="text.secondary">{row.fullLabel || label}</Typography>
      <Typography variant="body2" fontWeight="bold">{formatCurrency(row.amount)}</Typography>
      {row.share !== undefined && <Typography variant="caption" color="text.secondary">{row.share}% of total</Typography>}
    </Box>
  );
};

const ExpenseAnalyzer: React.FC<Props> = ({ expenses, feesCollected, academicYear }) => {
  const theme = useTheme();
  const BAR = theme.palette.mode === 'dark' ? BAR_DARK : BAR_LIGHT;
  const GRID = theme.palette.divider;
  const AXIS = theme.palette.text.secondary;
  const LABEL = theme.palette.text.primary;
  const CURSOR = theme.palette.action.hover;
  const data = useMemo(() => {
    const active = expenses.filter((e) => !e.is_deleted);
    const total = active.reduce((s, e) => s + (e.amount || 0), 0);

    // ---- by month: the 12 months of the academic year (Apr..Mar) plus any month outside it that has data
    const startYear = parseInt(academicYear.slice(0, 4), 10) || new Date().getFullYear();
    const keys: string[] = [];
    for (let i = 0; i < 12; i++) {
      const m = (3 + i) % 12;
      keys.push(`${m < 3 ? startYear + 1 : startYear}-${m}`);
    }
    const byMonth: Record<string, number> = {};
    active.forEach((e) => {
      const d = new Date(e.expense_date);
      const k = `${d.getFullYear()}-${d.getMonth()}`;
      byMonth[k] = (byMonth[k] || 0) + (e.amount || 0);
      if (!keys.includes(k)) keys.push(k);
    });
    keys.sort((a, b) => {
      const [ya, ma] = a.split('-').map(Number);
      const [yb, mb] = b.split('-').map(Number);
      return ya * 12 + ma - (yb * 12 + mb);
    });
    const months = keys.map((k) => {
      const [y, m] = k.split('-').map(Number);
      return { label: MONTHS[m], fullLabel: `${MONTHS[m]} ${y}`, amount: byMonth[k] || 0 };
    });
    const activeMonths = months.filter((m) => m.amount > 0);
    const peak = activeMonths.reduce((a, b) => (b.amount > a.amount ? b : a), { fullLabel: '-', amount: 0, label: '' });

    // ---- by category, largest first
    const catMap: Record<string, number> = {};
    active.forEach((e) => {
      const c = e.category || 'Uncategorised';
      catMap[c] = (catMap[c] || 0) + (e.amount || 0);
    });
    const categories = Object.entries(catMap)
      .map(([label, amount]) => ({ label, fullLabel: label, amount, share: total ? Math.round((amount / total) * 100) : 0 }))
      .sort((a, b) => b.amount - a.amount);

    const top = [...active].sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5);
    return { active, total, months, activeMonths, peak, categories, top };
  }, [expenses, academicYear]);

  const { active, total, months, activeMonths, peak, categories, top } = data;
  const avg = activeMonths.length ? total / activeMonths.length : 0;
  const net = feesCollected - total;
  const catHeight = Math.max(160, categories.length * 34 + 20);

  const Kpi = ({ label, value, note }: { label: string; value: string; note?: string }) => (
    <Box sx={{ flex: '1 1 160px', minWidth: 160 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="h5" fontWeight="bold">{value}</Typography>
      {note && <Typography variant="caption" color="text.secondary">{note}</Typography>}
    </Box>
  );

  return (
    <Card sx={{ mb: 4 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Expense Analyzer · {academicYear}
        </Typography>

        {active.length === 0 ? (
          <Typography color="text.secondary">No expenses recorded in this academic year yet.</Typography>
        ) : (
          <>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mb: 3 }}>
              <Kpi label="Total spent" value={formatCurrency(total)} note={`${active.length} expenses`} />
              <Kpi label="Fees collected" value={formatCurrency(feesCollected)} />
              <Kpi
                label={net >= 0 ? 'Left after expenses' : 'Spent more than collected'}
                value={formatCurrency(Math.abs(net))}
                note={net >= 0 ? '▲ surplus' : '▼ shortfall'}
              />
              <Kpi label="Average per month" value={formatCurrency(Math.round(avg))} note={`over ${activeMonths.length} month(s) with spend`} />
              <Kpi label="Highest month" value={formatCurrency(peak.amount)} note={peak.fullLabel} />
            </Box>

            <Divider sx={{ mb: 2 }} />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              <Box sx={{ flex: '2 1 380px', minWidth: 320 }}>
                <Typography variant="subtitle2" gutterBottom>Spend by month</Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: AXIS, fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} width={44} tick={{ fill: AXIS, fontSize: 12 }} tickFormatter={compact} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: CURSOR }} />
                    <Bar dataKey="amount" fill={BAR} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>

              <Box sx={{ flex: '1 1 300px', minWidth: 280 }}>
                <Typography variant="subtitle2" gutterBottom>By category</Typography>
                <ResponsiveContainer width="100%" height={catHeight}>
                  <BarChart data={categories} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      type="category" dataKey="label" width={96} tickLine={false} axisLine={false}
                      tick={{ fill: AXIS, fontSize: 12 }}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: CURSOR }} />
                    <Bar
                      dataKey="amount" maxBarSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false}
                      label={{
                        position: 'right', fontSize: 12, fill: LABEL,
                        formatter: (v: any) => compact(Number(v)),
                      }}
                    >
                      {categories.map((c) => <Cell key={c.label} fill={BAR} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" gutterBottom>Largest expenses</Typography>
            {top.map((e) => (
              <Box key={e.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, gap: 2 }}>
                <Typography variant="body2" noWrap sx={{ flex: 1 }}>
                  {e.description || e.category}
                  <Typography component="span" variant="caption" color="text.secondary">
                    {' '}· {e.category} · {formatDate(e.expense_date)}
                  </Typography>
                </Typography>
                <Typography variant="body2" fontWeight="bold">{formatCurrency(e.amount)}</Typography>
              </Box>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ExpenseAnalyzer;
