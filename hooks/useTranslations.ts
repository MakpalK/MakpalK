
import { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { translations } from '../constants';

export const useTranslations = () => {
  const { state } = useContext(AppContext);
  const { language } = state;

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  return t;
};
