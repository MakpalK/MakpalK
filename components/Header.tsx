import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { useTranslations } from '../hooks/useTranslations';
import { languages } from '../constants';
import { Language } from '../types';

const Header: React.FC = () => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    dispatch({ type: 'SET_LANGUAGE', payload: e.target.value as Language });
  };

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  return (
    <header className="bg-white dark:bg-slate-800 shadow-md">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <h1 className="text-xl md:text-2xl font-bold text-blue-600 dark:text-blue-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v11.494m-9-5.747h18" />
             <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 21.75h4.5a2.25 2.25 0 002.25-2.25v-15a2.25 2.25 0 00-2.25-2.25h-4.5a2.25 2.25 0 00-2.25 2.25v15a2.25 2.25 0 002.25 2.25z" />
          </svg>
          {t('appTitle')}
        </h1>
        <div className="flex items-center space-x-4">
          <select
            value={state.language}
            onChange={handleLanguageChange}
            className="bg-gray-200 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md py-1 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Object.entries(languages).map(([key, value]) => (
              <option key={key} value={key}>{value}</option>
            ))}
          </select>
          {state.currentUser && (
             <div className="flex items-center space-x-2">
                <span className="text-sm hidden sm:inline">{state.currentUser.firstName} {state.currentUser.lastName}</span>
                <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                {t('logout')}
                </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;