import React, { useContext, useState } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
// FIX: Import Student type for correct type casting.
import { Assignment, Submission, Class, User, Student } from '../../types';
import AssignmentCreator from './AssignmentCreator';
import SubmissionGrader from './SubmissionGrader';
import AIAssignmentGenerator from './AIAssignmentGenerator';
import { toast } from '../ui/Toaster';

const TeacherDashboard: React.FC = () => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  
  const [view, setView] = useState<'assignments' | 'create' | 'edit' | 'grade' | 'ai-generate'>('assignments');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null); // null means all folders view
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
    setCurrentFolderId(selectedClassId); // Automatically open the destination class folder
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
  if (view === 'ai-generate') {
    return (
      <AIAssignmentGenerator
        onBack={() => setView('assignments')}
        defaultClassId={currentFolderId && currentFolderId !== 'unpublished' ? currentFolderId : undefined}
        onSaveAssignment={(newAssignment, autoPublishToClassId) => {
          dispatch({ type: 'CREATE_ASSIGNMENT', payload: newAssignment });
          if (autoPublishToClassId) {
            setCurrentFolderId(autoPublishToClassId);
          } else {
            setCurrentFolderId('unpublished');
          }
          setView('assignments');
        }}
      />
    );
  }

  const unpublishedCount = state.assignments.filter(a => a.teacherId === teacherId && a.publishedToClassId === null).length;

  const getFolderAssignments = () => {
    if (currentFolderId === 'unpublished') {
      return state.assignments.filter(a => a.teacherId === teacherId && a.publishedToClassId === null);
    }
    return state.assignments.filter(a => a.teacherId === teacherId && a.publishedToClassId === currentFolderId);
  };

  const currentFolderName = currentFolderId === 'unpublished' 
    ? t('folderUnpublished')
    : state.classes.find(c => c.id === currentFolderId)?.name || '';

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
      {/* Sidebar: Class listing and creation */}
      <div className="md:col-span-1 space-y-6">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-md border border-slate-100 dark:border-slate-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">{t('myClasses')}</h2>
            <button 
              onClick={() => setIsClassModalOpen(true)} 
              className="p-1 px-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 transition"
              title={t('createClass')}
            >
              +
            </button>
          </div>
          {teacherClasses.length > 0 ? (
            <div className="space-y-2">
              {teacherClasses.map(c => (
                <button
                  key={c.id} 
                  onClick={() => setCurrentFolderId(c.id)}
                  className={`w-full p-2.5 text-left rounded-lg text-sm font-medium transition flex items-center justify-between ${
                    currentFolderId === c.id
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">📂 {c.name}</span>
                  <span className="text-xs bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded-full text-slate-500 dark:text-gray-400 font-bold">
                    {state.assignments.filter(a => a.teacherId === teacherId && a.publishedToClassId === c.id).length}
                  </span>
                </button>
              ))}
              <button
                onClick={() => setCurrentFolderId('unpublished')}
                className={`w-full p-2.5 text-left rounded-lg text-sm font-medium transition flex items-center justify-between ${
                  currentFolderId === 'unpublished'
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300'
                }`}
              >
                <span className="truncate">📝 {t('folderUnpublished')}</span>
                <span className="text-xs bg-amber-200 dark:bg-amber-800 px-1.5 py-0.5 rounded-full text-amber-700 dark:text-amber-300 font-bold font-mono">
                  {unpublishedCount}
                </span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400">{t('noClasses')}</p>
          )}
        </div>
      </div>

      {/* Main Panel: Folder view or nested assignments */}
      <div className="md:col-span-3 space-y-6">
        {currentFolderId === null ? (
          // 1. Folders grid (root view)
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-md border border-slate-100 dark:border-slate-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t('classFolders')}</h2>
                <p className="text-sm text-slate-400">{t('browseFolders')}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => setView('ai-generate')} 
                  className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 shadow flex items-center space-x-1"
                >
                  <span>✨ {t('generateWithAI')}</span>
                </button>
                <button 
                  onClick={() => setView('create')} 
                  className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow"
                >
                  {t('createAssignment')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Drafts folder card */}
              <div 
                onClick={() => setCurrentFolderId('unpublished')}
                className="p-5 rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/20 dark:bg-amber-950/10 cursor-pointer hover:shadow-md transition text-left group"
              >
                <div className="flex justify-between items-start">
                  <span className="text-4xl">📂</span>
                  <span className="px-2 py-0.5 text-xs font-bold uppercase rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    Drafts
                  </span>
                </div>
                <h3 className="font-bold text-lg text-slate-800 dark:text-white mt-4 group-hover:text-amber-600 transition">{t('folderUnpublished')}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {unpublishedCount} {t('assignments')?.toLowerCase()}
                </p>
              </div>

              {/* Class Folders cards */}
              {teacherClasses.map(c => {
                const count = state.assignments.filter(a => a.teacherId === teacherId && a.publishedToClassId === c.id).length;
                return (
                  <div 
                    key={c.id}
                    onClick={() => setCurrentFolderId(c.id)}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/10 cursor-pointer hover:shadow-md transition text-left group hover:border-blue-400 dark:hover:border-slate-600"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-4xl text-blue-500">📁</span>
                      <span className="px-2 py-0.5 text-xs font-bold uppercase rounded bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                        {c.name.split(' ')[0] || 'Class'}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-800 dark:text-white mt-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">{c.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {count} {t('assignments')?.toLowerCase()}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          // 2. Open folder view
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-md border border-slate-100 dark:border-slate-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b dark:border-slate-700 mb-6 gap-4">
              <div>
                <button 
                  onClick={() => setCurrentFolderId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center uppercase mb-1"
                >
                  &larr; {t('backToAllFolders')}
                </button>
                <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center">
                  <span className="mr-2 text-3xl">{currentFolderId === 'unpublished' ? '📝' : '📁'}</span>
                  {currentFolderName}
                </h2>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => setView('ai-generate')} 
                  className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 shadow flex items-center space-x-1"
                >
                  <span>✨ {t('generateWithAI')}</span>
                </button>
                <button 
                  onClick={() => setView('create')} 
                  className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow"
                >
                  {t('createAssignment')}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {getFolderAssignments().length > 0 ? (
                getFolderAssignments().map(assignment => {
                  const hasSubmissions = state.submissions.some(s => s.assignmentId === assignment.id);
                  const publishedClass = state.classes.find(c => c.id === assignment.publishedToClassId);
                  return (
                    <div 
                      key={assignment.id} 
                      className={`p-4 rounded-xl border dark:border-slate-700 transition-all ${
                        selectedAssignment?.id === assignment.id 
                          ? 'bg-blue-50/65 dark:bg-blue-950/20 border-blue-400 dark:border-slate-600 shadow-sm' 
                          : 'bg-white dark:bg-slate-800 border-slate-100 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="cursor-pointer flex-grow text-left" onClick={() => setSelectedAssignment(assignment)}>
                          <h3 className="font-bold text-slate-800 dark:text-white">{assignment.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">{assignment.subject} &bull; {assignment.timeLimit} мин</p>
                          <p className={`text-xs mt-1.5 font-bold flex items-center ${publishedClass ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`}>
                            {publishedClass ? `✓ ${t('publishedTo')}: ${publishedClass.name}` : `⌛ ${t('notPublished')}`}
                          </p>
                        </div>
                        <div className="flex space-x-2 flex-shrink-0 ml-4">
                          <button 
                            onClick={() => handleEditAssignment(assignment)} 
                            disabled={hasSubmissions} 
                            title={hasSubmissions ? t('cannotEditSubmitted') : t('editAssignment')} 
                            className="px-3 py-1.5 text-xs font-bold bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-700 transition"
                          >
                            {t('edit')}
                          </button>
                          <button 
                            onClick={() => openPublishModal(assignment)} 
                            className="px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                          >
                            {t('publish')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-slate-50/50 dark:bg-slate-900/10 rounded-xl border border-dashed text-slate-500 dark:text-slate-400 space-y-4">
                  <p className="text-sm">{t('noAssignmentsInFolder')}</p>
                  <div className="flex justify-center space-x-2">
                    <button 
                      onClick={() => setView('ai-generate')}
                      className="px-4 py-2 text-xs font-bold text-purple-700 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-lg"
                    >
                      ✨ {t('generateWithAI')}
                    </button>
                    <button 
                      onClick={() => setView('create')}
                      className="px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg"
                    >
                      {t('createAssignment')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {selectedAssignment && (
              <div className="mt-8 border-t dark:border-slate-700 pt-6 animate-fadeIn">
                {renderSubmissions()}
              </div>
            )}
          </div>
        )}
      </div>

      {isClassModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{t('createClass')}</h3>
            <input type="text" value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder={t('className')} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-white" />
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
            <p className="mb-2 font-semibold text-slate-700 dark:text-slate-300">{assignmentToPublish?.title}</p>
            <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-white">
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