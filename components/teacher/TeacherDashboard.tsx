import React, { useContext, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
// FIX: Import Student type for correct type casting.
import { Assignment, Submission, Class, User, Student } from '../../types';
import AssignmentCreator from './AssignmentCreator';
import SubmissionGrader from './SubmissionGrader';
import { toast } from '../ui/Toaster';

const TeacherDashboard: React.FC = () => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  
  const [view, setView] = useState<'assignments' | 'create' | 'edit' | 'grade'>('assignments');
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [assignmentToEdit, setAssignmentToEdit] = useState<Assignment | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  // Class management state
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  
  // Publish management state
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [assignmentToPublish, setAssignmentToPublish] = useState<Assignment | null>(null);
  const [selectedClassId, setSelectedClassId] = useState('');

  if (!state.currentUser || state.currentUser.role !== 'teacher') return null;
  const teacherId = state.currentUser.id;
  const teacherClasses = state.classes.filter(c => c.teacherId === teacherId);

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    const newClass: Class = {
      id: `class-${Date.now()}`,
      name: newClassName.trim(),
      teacherId,
    };
    dispatch({ type: 'CREATE_CLASS', payload: newClass });
    toast(t('classCreated'), 'success');
    setIsClassModalOpen(false);
    setNewClassName('');
  };
  
  const handleEditAssignment = (assignment: Assignment) => {
    setAssignmentToEdit(assignment);
    setView('edit');
  };

  const openPublishModal = (assignment: Assignment) => {
    setAssignmentToPublish(assignment);
    setSelectedClassId(teacherClasses[0]?.id || '');
    setIsPublishModalOpen(true);
  };
  
  const handlePublishAssignment = () => {
    if (!assignmentToPublish || !selectedClassId) return;
    dispatch({ type: 'PUBLISH_ASSIGNMENT', payload: { assignmentId: assignmentToPublish.id, classId: selectedClassId } });
    toast(t('assignmentPublished'), 'success');
    setIsPublishModalOpen(false);
    setAssignmentToPublish(null);
  };
  
  const renderSubmissions = () => {
    if (!selectedAssignment) {
      return <p className="text-gray-500 mt-4">{t('selectAssignment')}</p>;
    }
    const submissions = state.submissions.filter(sub => sub.assignmentId === selectedAssignment.id);
    if (submissions.length === 0) {
      return <p className="text-gray-500 mt-4">{t('noSubmissions')}</p>;
    }

    // FIX: Cast filtered students to Student[] to allow access to className property.
    const students = state.users.filter(u => u.role === 'student') as Student[];
    
    // Group submissions by class name
    const submissionsByClass = submissions.reduce((acc, sub) => {
      const student = students.find(s => s.id === sub.studentId);
      const className = student?.className || 'Unknown Class';
      if (!acc[className]) {
        acc[className] = [];
      }
      acc[className].push(sub);
      return acc;
    }, {} as Record<string, Submission[]>);


    return (
      <div className="mt-6">
        <h3 className="text-xl font-semibold mb-2">{t('submissions')} for {selectedAssignment.title}</h3>
        {/* FIX: Use Object.keys and direct property access to avoid potential type inference issues with Object.entries. */}
        {Object.keys(submissionsByClass).map((className) => (
          <div key={className} className="mb-6">
            <h4 className="font-bold text-lg mb-2">{className}</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b dark:border-slate-700">
                    <th className="p-2">{t('student')}</th>
                    <th className="p-2">{t('status')}</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {submissionsByClass[className].map(sub => {
                    const student = students.find(u => u.id === sub.studentId);
                    return (
                      <tr key={sub.id} className="border-b dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700/50">
                        <td className="p-2">{student?.firstName} {student?.lastName}</td>
                        <td className={`p-2 font-semibold ${sub.status === 'graded' ? 'text-green-500' : (sub.status === 'submitted' ? 'text-blue-500' : 'text-yellow-500')}`}>{t(sub.status)}</td>
                        <td className="p-2 text-right">
                          <button 
                            onClick={() => { setSelectedSubmission(sub); setView('grade');}}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                            disabled={sub.status === 'pending'}>
                            {sub.status === 'graded' ? t('view') : t('grade')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    );
  };
  
  if (view === 'create') {
    return <AssignmentCreator onBack={() => setView('assignments')} />;
  }
  if (view === 'edit' && assignmentToEdit) {
    return <AssignmentCreator onBack={() => { setView('assignments'); setAssignmentToEdit(null); }} assignmentToEdit={assignmentToEdit} />;
  }
  if (view === 'grade' && selectedAssignment && selectedSubmission) {
    return <SubmissionGrader submission={selectedSubmission} assignment={selectedAssignment} onBack={() => { setView('assignments'); setSelectedSubmission(null); }} />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="md:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">{t('assignments')}</h2>
          <button onClick={() => setView('create')} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">
            {t('createAssignment')}
          </button>
        </div>
        <div className="space-y-2">
          {state.assignments.filter(a => a.teacherId === teacherId).map(assignment => {
            const hasSubmissions = state.submissions.some(s => s.assignmentId === assignment.id);
            const publishedClass = state.classes.find(c => c.id === assignment.publishedToClassId);
            return (
            <div key={assignment.id} 
              className={`p-4 rounded-md border dark:border-slate-700 ${selectedAssignment?.id === assignment.id ? 'bg-blue-100 dark:bg-blue-900/50 border-blue-300 dark:border-blue-700' : ''}`}>
              <div className="flex justify-between items-start">
                  <div className="cursor-pointer flex-grow" onClick={() => setSelectedAssignment(assignment)}>
                      <h3 className="font-semibold">{assignment.title}</h3>
                      <p className="text-sm text-gray-500">{assignment.subject}</p>
                      <p className={`text-xs mt-1 font-semibold ${publishedClass ? 'text-green-600' : 'text-gray-500'}`}>
                        {publishedClass ? `${t('publishedTo')}: ${publishedClass.name}` : t('notPublished')}
                      </p>
                  </div>
                  <div className="flex space-x-2 flex-shrink-0 ml-4">
                      <button onClick={() => handleEditAssignment(assignment)} disabled={hasSubmissions} title={hasSubmissions ? t('cannotEditSubmitted') : t('editAssignment')} className="px-3 py-1 text-sm bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:bg-gray-400 disabled:cursor-not-allowed">{t('edit')}</button>
                      <button onClick={() => openPublishModal(assignment)} className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600">{t('publish')}</button>
                  </div>
              </div>
            </div>
          )})}
        </div>
        {renderSubmissions()}
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">{t('myClasses')}</h2>
          <button onClick={() => setIsClassModalOpen(true)} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">+</button>
        </div>
        {teacherClasses.length > 0 ? (
          <div className="space-y-2">
            {teacherClasses.map(c => (
              <div key={c.id} className="p-3 bg-gray-100 dark:bg-slate-700 rounded-md">
                <p className="font-semibold">{c.name}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">{t('noClasses')}</p>
        )}
      </div>

      {isClassModalOpen && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{t('createClass')}</h3>
            <input type="text" value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder={t('className')} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
            <div className="mt-4 flex justify-end space-x-2">
              <button onClick={() => setIsClassModalOpen(false)} className="px-4 py-2 bg-gray-300 dark:bg-slate-600 rounded-md">{t('cancel')}</button>
              <button onClick={handleCreateClass} className="px-4 py-2 bg-blue-600 text-white rounded-md">{t('createClass')}</button>
            </div>
          </div>
        </div>
      )}
      
      {isPublishModalOpen && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{t('publishAssignment')}</h3>
            <p className="mb-2">{assignmentToPublish?.title}</p>
            <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600">
              <option value="" disabled>{t('selectClass')}</option>
              {teacherClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="mt-4 flex justify-end space-x-2">
              <button onClick={() => setIsPublishModalOpen(false)} className="px-4 py-2 bg-gray-300 dark:bg-slate-600 rounded-md">{t('cancel')}</button>
              <button onClick={handlePublishAssignment} className="px-4 py-2 bg-blue-600 text-white rounded-md">{t('publish')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;