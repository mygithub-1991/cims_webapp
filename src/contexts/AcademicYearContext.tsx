import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { getSelectedYear, setSelectedYear } from '../academicYear';

export interface AcademicYear {
  id: number;
  label: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

interface AcademicYearContextType {
  years: AcademicYear[];
  selected: string;
  setSelected: (label: string) => void;
  refresh: () => Promise<void>;
}

const AcademicYearContext = createContext<AcademicYearContextType>({
  years: [],
  selected: '',
  setSelected: () => {},
  refresh: async () => {},
});

export const AcademicYearProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [selected, setSelectedState] = useState<string>(getSelectedYear() || '');

  const refresh = useCallback(async () => {
    const list = await api.get<AcademicYear[]>('/academic-years/');
    setYears(list);
    const stored = getSelectedYear();
    const valid = stored && list.some((y) => y.label === stored);
    if (!valid) {
      const current = list.find((y) => y.is_current) || list[list.length - 1];
      if (current) {
        setSelectedYear(current.label);
        setSelectedState(current.label);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refresh().catch((e) => console.error('Failed to load academic years:', e));
    }
  }, [isAuthenticated, refresh]);

  const setSelected = (label: string) => {
    setSelectedYear(label);
    setSelectedState(label);
  };

  return (
    <AcademicYearContext.Provider value={{ years, selected, setSelected, refresh }}>
      {children}
    </AcademicYearContext.Provider>
  );
};

export const useAcademicYear = () => useContext(AcademicYearContext);

/** Remounts everything below it when the selected year changes, so each page reloads its data. */
export const YearRemount: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { selected } = useAcademicYear();
  return <React.Fragment key={selected}>{children}</React.Fragment>;
};
