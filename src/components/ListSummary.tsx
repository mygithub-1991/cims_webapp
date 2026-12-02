import React from 'react';
import { Paper, Typography, Box } from '@mui/material';

export interface SummaryItem {
  label: string;
  value: React.ReactNode;
}

interface Props {
  /** What is being counted, plural: "students", "batches"... */
  noun: string;
  /** Number of rows currently shown (after search/filter). */
  count: number;
  /** True when a search/filter is narrowing the list. */
  filtered?: boolean;
  /** Extra totals shown to the right (e.g. total fees, pending). */
  items?: SummaryItem[];
}

/** Total-records strip shown above a list. */
const ListSummary: React.FC<Props> = ({ noun, count, filtered, items = [] }) => (
  <Paper
    sx={{ mb: 2, p: 2, display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'center', justifyContent: 'space-between' }}
  >
    <Box>
      <Typography variant="caption" color="text.secondary">
        Total {noun}{filtered ? ' (filtered)' : ''}
      </Typography>
      <Typography variant="h5" fontWeight="bold">
        {count}
      </Typography>
    </Box>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {items.map((item) => (
        <Box key={item.label} sx={{ textAlign: 'right' }}>
          <Typography variant="caption" color="text.secondary">
            {item.label}
          </Typography>
          <Typography variant="h6" fontWeight="bold">
            {item.value}
          </Typography>
        </Box>
      ))}
    </Box>
  </Paper>
);

export default ListSummary;
