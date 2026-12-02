import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Chip, Select, MenuItem, FormControl, InputLabel, Tooltip } from '@mui/material';
import { Notifications, AccountCircle, Menu as MenuIcon, Brightness4, Brightness7, SettingsBrightness } from '@mui/icons-material';
import { useColorMode } from '../../contexts/ColorModeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useAcademicYear } from '../../contexts/AcademicYearContext';
import { formatRole } from '../../utils/formatters';

interface HeaderProps {
  onMenuClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user } = useAuth();
  const { mode, cycleMode } = useColorMode();
  const modeLabel = mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System';
  const { years, selected, setSelected } = useAcademicYear();

  return (
    <AppBar
      position="fixed"
      sx={{
        width: { xs: '100%', md: `calc(100% - 240px)` },
        ml: { xs: 0, md: `240px` },
        bgcolor: 'background.paper',
        color: 'text.primary',
        boxShadow: 1,
      }}
    >
      <Toolbar sx={{ gap: 1 }}>
        <IconButton color="inherit" edge="start" onClick={onMenuClick} sx={{ display: { md: 'none' } }} aria-label="Open menu">
          <MenuIcon />
        </IconButton>
        <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }}>
          Coaching Institute Management System
        </Typography>
        <Box sx={{ flexGrow: 1, display: { sm: 'none' } }} />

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

          <Tooltip title={`Theme: ${modeLabel} (click to change)`}>
            <IconButton color="inherit" onClick={cycleMode} aria-label="Change theme">
              {mode === 'light' ? <Brightness7 /> : mode === 'dark' ? <Brightness4 /> : <SettingsBrightness />}
            </IconButton>
          </Tooltip>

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
