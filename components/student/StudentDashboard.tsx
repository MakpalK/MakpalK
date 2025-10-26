import React, { useContext, useState, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
import { Assignment, Student, Submission } from '../../types';
import AssignmentTaker from './AssignmentTaker';
import { toast } from '../ui/Toaster';

const StudentDashboard: React.FC = () => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  if (!state.currentUser || state.currentUser.role !== 'student') {
    return null;
  }
  
  const student = state.currentUser as Student;

  const handleStartAssignment = (assignment: Assignment) => {
    dispatch({
        type: 'START_ASSIGNMENT',
        payload: { assignmentId: assignment.id, studentId: student.id }
    });
    setSelectedAssignment(assignment);
  };

  const handleViewAssignment = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
  };

  const openCamera = async () => {
    setCapturedImage(null);
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setIsCameraOpen(true);
        } catch (err) {
            console.error("Error accessing camera: ", err);
            toast(t('cameraError'), 'error');
        }
    }
  };

  const closeCamera = () => {
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
      }
      setIsCameraOpen(false);
      setCapturedImage(null);
  };

  const capturePhoto = () => {
      if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const context = canvas.getContext('2d');
          if (context) {
              context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
              const dataUrl = canvas.toDataURL('image/jpeg');
              setCapturedImage(dataUrl);
          }
      }
  };

  const savePhoto = () => {
      if (capturedImage) {
          dispatch({ type: 'SET_STUDENT_PHOTO', payload: { studentId: student.id, photo: capturedImage } });
          toast(t('photoUpdated'), 'success');
          closeCamera();
      }
  };
  
  if (selectedAssignment) {
    return <AssignmentTaker assignment={selectedAssignment} onBack={() => setSelectedAssignment(null)} />;
  }

  const publishedAssignments = state.assignments.filter(a => a.publishedToClassId);
  const studentAssignments = publishedAssignments.filter(a => {
      const studentClass = state.classes.find(c => c.name.toLowerCase() === student.className.toLowerCase());
      return a.publishedToClassId === studentClass?.id;
  });

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md text-center">
            <h2 className="text-2xl font-bold mb-4">{t('welcome')}, {student.firstName}!</h2>
            {student.photo ? (
              <img src={student.photo} alt="Profile" className="w-32 h-32 rounded-full mx-auto mb-4 object-cover border-4 border-blue-500" />
            ) : (
              <div className="w-32 h-32 rounded-full mx-auto mb-4 bg-gray-200 dark:bg-slate-700 flex items-center justify-center border-4 border-gray-300 dark:border-slate-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            <p className="text-lg font-semibold">{student.firstName} {student.lastName}</p>
            <p className="text-gray-500 dark:text-gray-400">{student.className}</p>
            <button onClick={openCamera} className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
              {t('updatePhoto')}
            </button>
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">{t('myAssignments')}</h2>
            <div className="space-y-4">
              {studentAssignments.length > 0 ? studentAssignments.map(assignment => {
                const submission = state.submissions.find(s => s.assignmentId === assignment.id && s.studentId === student.id);
                return (
                  <div key={assignment.id} className="p-4 border rounded-md dark:border-slate-700 flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold">{assignment.title}</h3>
                      <p className="text-sm text-gray-500">{assignment.subject}</p>
                      {submission && <p className="text-xs mt-1 font-semibold">{t('status')}: <span className={submission.status === 'graded' ? 'text-green-500' : 'text-blue-500'}>{t(submission.status)}</span></p>}
                    </div>
                    <div>
                      {!submission ? (
                        <button onClick={() => handleStartAssignment(assignment)} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                          {t('start')}
                        </button>
                      ) : (
                        <button onClick={() => handleViewAssignment(assignment)} className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                          {submission.status === 'pending' ? t('continue') : t('viewResults')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              }) : (
                <p className="text-gray-500">{t('noAssignments')}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {isCameraOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-lg">
            <h3 className="text-lg font-bold mb-4 text-center">{capturedImage ? t('savePhoto') : t('updatePhoto')}</h3>
            <div className="relative aspect-video bg-black rounded overflow-hidden">
              {capturedImage ? (
                <img src={capturedImage} alt="Captured" className="w-full h-full object-contain" />
              ) : (
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain"></video>
              )}
              <canvas ref={canvasRef} className="hidden"></canvas>
            </div>
            <div className="mt-4 flex justify-between items-center">
                <div>
                    {capturedImage ? (
                        <button onClick={() => setCapturedImage(null)} className="px-4 py-2 bg-yellow-500 text-white rounded-md">{t('retake')}</button>
                    ) : (
                       <span></span> // placeholder
                    )}
                </div>
                <div className="flex items-center space-x-2">
                    {capturedImage ? (
                         <button onClick={savePhoto} className="px-4 py-2 bg-green-600 text-white rounded-md">{t('savePhoto')}</button>
                    ): (
                         <button onClick={capturePhoto} className="px-6 py-3 bg-blue-600 text-white rounded-full text-lg shadow-lg hover:bg-blue-700">{t('capture')}</button>
                    )}
                </div>
                <div>
                    <button onClick={closeCamera} className="px-4 py-2 bg-gray-300 dark:bg-slate-600 rounded-md">{t('cancel')}</button>
                </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default StudentDashboard;
