import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Divider,
  Box,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Dashboard,
  People,
  School,
  Group,
  CheckCircle,
  AttachMoney,
  Receipt,
  Assessment,
  RestoreFromTrash,
  ManageAccounts,
  Logout,
  AccountBalance,
  ContactPhone,
  LocalOffer,
  MoneyOff,
  EventBusy,
  Campaign,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types';

const drawerWidth = 240;

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactElement;
  path: string;
  module?: string;   // backend module; hidden when the user cannot read it
  write?: boolean;
  parentOnly?: boolean;
}

const menuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
  { id: 'my-children', label: 'My Children', icon: <People />, path: '/my-children', parentOnly: true },
  { id: 'students', label: 'Students', icon: <People />, path: '/students', module: 'students' },
  { id: 'teachers', label: 'Teachers', icon: <School />, path: '/teachers', module: 'teachers' },
  { id: 'batches', label: 'Batches', icon: <Group />, path: '/batches', module: 'batches' },
  { id: 'schools', label: 'Schools', icon: <AccountBalance />, path: '/schools', module: 'schools' },
  { id: 'parent-updates', label: 'Parent Updates', icon: <Campaign />, path: '/parent-updates', module: 'fee_records' },
  { id: 'absentees', label: 'Absentees', icon: <EventBusy />, path: '/absentees', module: 'attendance' },
  { id: 'pending-fees', label: 'Pending Fees', icon: <MoneyOff />, path: '/pending-fees', module: 'fee_records' },
  { id: 'enquiries', label: 'Enquiries', icon: <ContactPhone />, path: '/enquiries', module: 'enquiries' },
  { id: 'offers', label: 'Offers', icon: <LocalOffer />, path: '/offers', module: 'offers', write: true },
  { id: 'attendance', label: 'Attendance', icon: <CheckCircle />, path: '/attendance', module: 'attendance' },
  { id: 'fees', label: 'Fees', icon: <AttachMoney />, path: '/fees', module: 'fee_records' },
  { id: 'expenses', label: 'Expenses', icon: <Receipt />, path: '/expenses', module: 'expenses' },
  { id: 'reports', label: 'Reports', icon: <Assessment />, path: '/reports', module: 'reports' },
  { id: 'recovery', label: 'Recovery', icon: <RestoreFromTrash />, path: '/recovery', module: 'recovery' },
  { id: 'users', label: 'User Management', icon: <ManageAccounts />, path: '/users', module: 'users' },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onClose }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, can } = useAuth();

  const handleNavigation = (path: string) => {
    navigate(path);
    if (!isDesktop) onClose();
  };

  // Filter menu items based on user role
  const isParent = user?.role === UserRole.PARENT;
  const filteredMenuItems = menuItems.filter((item) => {
    if (isParent) return !!item.parentOnly;
    if (item.parentOnly) return false;
    return !item.module || can(item.module, item.write);
  });

  return (
    <Drawer
      variant={isDesktop ? 'permanent' : 'temporary'}
      open={isDesktop ? true : mobileOpen}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
        },
      }}
    >
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
          <School sx={{ mr: 1, color: 'primary.main' }} />
          <Box>
            <Typography variant="h6" noWrap>
              CIMS
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.full_name}
            </Typography>
          </Box>
        </Box>
      </Toolbar>

      <Divider />

      <List>
        {filteredMenuItems.map((item) => (
          <ListItem key={item.id} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => handleNavigation(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Divider />

      <List sx={{ mt: 'auto' }}>
        <ListItem disablePadding>
          <ListItemButton onClick={logout}>
            <ListItemIcon>
              <Logout />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </ListItem>
      </List>
    </Drawer>
  );
};

export default Sidebar;
