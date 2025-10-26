
import React, { useContext } from 'react';
import { AppContext } from './context/AppContext';
import AuthScreen from './components/AuthScreen';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import Header from './components/Header';
import { Toaster } from './components/ui/Toaster';

const App: React.FC = () => {
  const { state } = useContext(AppContext);

  const renderContent = () => {
    if (!state.currentUser) {
      return <AuthScreen />;
    }
    if (state.currentUser.role === 'teacher') {
      return <TeacherDashboard />;
    }
    if (state.currentUser.role === 'student') {
      return <StudentDashboard />;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        {renderContent()}
      </main>
      <Toaster />
    </div>
  );
};

export default App;
