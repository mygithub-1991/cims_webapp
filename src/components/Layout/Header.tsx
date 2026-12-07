import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Chip, Select, MenuItem, FormControl, InputLabel, Tooltip } from '@mui/material';
import { Logout, Menu as MenuIcon, Brightness4, Brightness7, SettingsBrightness } from '@mui/icons-material';
import { useColorMode } from '../../contexts/ColorModeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useAcademicYear } from '../../contexts/AcademicYearContext';
import { formatRole } from '../../utils/formatters';
import { UserRole } from '../../types';

interface HeaderProps {
  onMenuClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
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
        <Typography variant="h6" noWrap component="div" sx={{ display: { xs: 'none', sm: 'block' } }}>
          Coaching Institute Management System
        </Typography>
        {years.length > 0 && user?.role !== UserRole.PARENT && (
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
        <Box sx={{ flexGrow: 1 }} />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip label={formatRole(user?.role || '')} color="primary" size="small" variant="outlined" />

          <Tooltip title={`Theme: ${modeLabel} (click to change)`}>
            <IconButton color="inherit" onClick={cycleMode} aria-label="Change theme">
              {mode === 'light' ? <Brightness7 /> : mode === 'dark' ? <Brightness4 /> : <SettingsBrightness />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Log out">
            <IconButton color="inherit" onClick={logout} aria-label="Log out">
              <Logout />
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
