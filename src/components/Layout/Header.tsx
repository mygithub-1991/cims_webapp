import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Chip, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Notifications, AccountCircle } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useAcademicYear } from '../../contexts/AcademicYearContext';
import { formatRole } from '../../utils/formatters';

const Header: React.FC = () => {
  const { user } = useAuth();
  const { years, selected, setSelected } = useAcademicYear();

  return (
    <AppBar
      position="fixed"
      sx={{
        width: `calc(100% - 240px)`,
        ml: `240px`,
        bgcolor: 'background.paper',
        color: 'text.primary',
        boxShadow: 1,
      }}
    >
      <Toolbar>
        <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
          Coaching Institute Management System
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {years.length > 0 && (
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel id="academic-year-label">Academic Year</InputLabel>
              <Select
                labelId="academic-year-label"
                label="Academic Year"
                value={years.some((y) => y.label === selected) ? selected : ''}
                onChange={(e) => setSelected(e.target.value as string)}
              >
                {years.map((y) => (
                  <MenuItem key={y.id} value={y.label}>
                    {y.label}{y.is_current ? ' (current)' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <Chip
            label={formatRole(user?.role || '')}
            color="primary"
            size="small"
            variant="outlined"
          />

          <IconButton color="inherit">
            <Notifications />
          </IconButton>

          <IconButton color="inherit">
            <AccountCircle />
          </IconButton>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
