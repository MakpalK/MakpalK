import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import { useTranslations } from '../hooks/useTranslations';
import { toast } from './ui/Toaster';
import { Teacher, Student } from '../types';

type Role = 'teacher' | 'student';

const AuthScreen: React.FC = () => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem('rememberedUser'));


  // Register state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (rememberMe) {
      const rememberedUserJSON = localStorage.getItem('rememberedUser');
      if (rememberedUserJSON) {
        const { username: rememberedUsername } = JSON.parse(rememberedUserJSON);
        setUsername(rememberedUsername);
      }
    }
  }, [rememberMe]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = state.users.find(u => u.username === username && u.password === password);
    if (user) {
      if (rememberMe) {
        localStorage.setItem('rememberedUser', JSON.stringify({ username, password }));
      } else {
        localStorage.removeItem('rememberedUser');
      }
      dispatch({ type: 'LOGIN', payload: user });
    } else {
      toast(t('invalidCredentials'), 'error');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const baseFields = firstName && lastName && newUsername && newPassword;
    const teacherField = role === 'teacher' && subject;
    const studentField = role === 'student' && className;

    if (!baseFields || (!teacherField && !studentField)) {
        toast(t('allFieldsRequired'), 'error');
        return;
    }
    const userExists = state.users.some(u => u.username === newUsername);
    if (userExists) {
        toast(t('usernameExists'), 'error');
        return;
    }

    let newUser;
    const baseUser = {
        id: `user-${Date.now()}`,
        username: newUsername,
        password: newPassword,
        firstName,
        lastName,
    };

    if (role === 'teacher') {
        newUser = { ...baseUser, role: 'teacher', subject } as Teacher;
    } else {
        newUser = { ...baseUser, role: 'student', className } as Student;
    }

    dispatch({ type: 'REGISTER_USER', payload: newUser });
    toast(t('registrationSuccess'), 'success');
  }

  return (
    <div className="flex items-center justify-center pt-16">
      <div className="w-full max-w-md">
        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="bg-white dark:bg-slate-800 shadow-lg rounded-xl px-8 pt-6 pb-8 mb-4">
            <h2 className="text-2xl font-bold text-center mb-6 text-gray-800 dark:text-gray-200">{t('login')}</h2>
            <div className="mb-4">
              <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="username">
                {t('username')}
              </label>
              <input
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 dark:text-gray-200 dark:bg-slate-700 dark:border-slate-600 leading-tight focus:outline-none focus:shadow-outline"
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="password">
                {t('password')}
              </label>
              <div className="relative">
                <input
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 dark:text-gray-200 dark:bg-slate-700 dark:border-slate-600 pr-10 leading-tight focus:outline-none focus:shadow-outline"
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 dark:text-gray-400"
                    aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                >
                    {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                            <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.018 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781z" clipRule="evenodd" />
                            <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A10.025 10.025 0 00.458 10c1.274 4.057 5.018 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                        </svg>
                    )}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <input 
                        id="remember-me" 
                        name="remember-me" 
                        type="checkbox"
                        checked={rememberMe}
                        onChange={e => setRememberMe(e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-slate-500 rounded"
                    />
                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                        {t('rememberMe')}
                    </label>
                </div>
            </div>
            <div className="flex items-center justify-between">
              <button
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full"
                type="submit"
              >
                {t('login')}
              </button>
            </div>
             <p className="text-center text-sm mt-4">
                {t('noAccount')}{' '}
                <button type="button" onClick={() => setMode('register')} className="font-bold text-blue-600 hover:text-blue-800">
                    {t('register')}
                </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="bg-white dark:bg-slate-800 shadow-lg rounded-xl px-8 pt-6 pb-8 mb-4">
            <h2 className="text-2xl font-bold text-center mb-6 text-gray-800 dark:text-gray-200">{t('register')}</h2>
            <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="role">{t('role')}</label>
                <select id="role" value={role} onChange={e => setRole(e.target.value as Role)} className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600">
                    <option value="student">{t('student')}</option>
                    <option value="teacher">{t('teacher')}</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="firstName">{t('firstName')}</label>
                    <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="firstName" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} />
                </div>
                 <div>
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="lastName">{t('lastName')}</label>
                    <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="lastName" type="text" value={lastName} onChange={e => setLastName(e.target.value)} />
                </div>
            </div>
             <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="new-username">{t('username')}</label>
                <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="new-username" type="text" value={newUsername} onChange={e => setNewUsername(e.target.value)} />
            </div>
             <div className="mb-4">
                <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="new-password">{t('password')}</label>
                <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            </div>
            {role === 'teacher' && (
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="subject">{t('subject')}</label>
                    <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="subject" type="text" value={subject} onChange={e => setSubject(e.target.value)} />
                </div>
            )}
            {role === 'student' && (
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2" htmlFor="className">{t('className')}</label>
                    <input className="shadow appearance-none border rounded w-full py-2 px-3 dark:bg-slate-700 dark:border-slate-600" id="className" type="text" value={className} onChange={e => setClassName(e.target.value)} />
                </div>
            )}
            <div className="flex items-center justify-between">
              <button className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full" type="submit">
                {t('createAccount')}
              </button>
            </div>
            <p className="text-center text-sm mt-4">
                {t('alreadyHaveAccount')}{' '}
                <button type="button" onClick={() => setMode('login')} className="font-bold text-blue-600 hover:text-blue-800">
                    {t('login')}
                </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthScreen;