import React, { useState, useContext, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
import { Submission, Assignment, Question, Student, TableQuestion, MatchingQuestion, FillInTheBlanksQuestion } from '../../types';
import { toast } from '../ui/Toaster';

declare const html2canvas: any;
declare const jspdf: any;

interface SubmissionGraderProps {
  submission: Submission;
  assignment: Assignment;
  onBack: () => void;
}

const SubmissionGrader: React.FC<SubmissionGraderProps> = ({ submission, assignment, onBack }) => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  const [scores, setScores] = useState(submission.scores);
  const printableAreaRef = useRef<HTMLDivElement>(null);

  const student = state.users.find(u => u.id === submission.studentId) as Student;

  const handleScoreChange = (questionId: string, value: number | null) => {
    setScores(prev => prev.map(s => s.questionId === questionId ? { ...s, score: value } : s));
  };
  
  const handleFeedbackChange = (questionId: string, value: string) => {
    setScores(prev => prev.map(s => s.questionId === questionId ? { ...s, feedback: value } : s));
  };

  const handleSaveGrades = () => {
    dispatch({
        type: 'GRADE_SUBMISSION',
        payload: { submissionId: submission.id, scores }
    });
    toast(t('gradesSaved'), 'success');
    onBack();
  }

  const handleDownloadPdf = () => {
    const element = printableAreaRef.current;
    if (element) {
        html2canvas(element, { scale: 2 }).then((canvas: any) => {
            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / canvasHeight;
            const width = pdfWidth;
            const height = width / ratio;

            // Check if content exceeds page height
            if (height > pdfHeight) {
                // simple split, can be improved
                const pageHeight = pdf.internal.pageSize.height;
                let position = 0;
                pdf.addImage(imgData, 'PNG', 0, position, width, height);
                let heightLeft = height - pageHeight;
                while (heightLeft >= 0) {
                    position = heightLeft - height;
                    pdf.addPage();
                    pdf.addImage(imgData, 'PNG', 0, position, width, height);
                    heightLeft -= pageHeight;
                }
            } else {
                 pdf.addImage(imgData, 'PNG', 0, 0, width, height);
            }

            pdf.save(`${student.lastName}_${assignment.title}.pdf`);
        });
    }
  }

  const renderAnswer = (question: Question, answerValue: any) => {
    if (answerValue === undefined || answerValue === null) return <p className="italic text-gray-500">No answer provided.</p>;
    
    switch(question.type) {
        case 'table':
            const tableValue = (answerValue || []) as string[][];
            return (
                <div className="overflow-x-auto mt-2">
                    <table className="min-w-full border-collapse border dark:border-slate-600 bg-white dark:bg-slate-800">
                        <tbody>
                            {tableValue.map((row, rIndex) => (
                                <tr key={rIndex}>
                                    {row.map((cell, cIndex) => (
                                        <td key={cIndex} className="border dark:border-slate-600 p-2">{cell}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        case 'matching':
            const studentMatches = (answerValue || {}) as Record<string, string>;
            return (
                <div className="mt-2 space-y-2">
                    {question.pairs.map((pair, index) => (
                        <div key={index} className="grid grid-cols-2 gap-2 items-center">
                            <span>{pair.prompt}</span>
                            <span className="p-2 bg-gray-100 dark:bg-slate-700 rounded-md">{studentMatches[pair.prompt] || 'No match'}</span>
                        </div>
                    ))}
                </div>
            );
        case 'math-equation':
        case 'chemistry-equation':
            return (
                <div
                    className="p-2 bg-gray-100 dark:bg-slate-700 rounded-md min-h-[40px]"
                    dangerouslySetInnerHTML={{ __html: answerValue || '' }}
                />
            );
        default:
          return <pre className="p-2 bg-gray-100 dark:bg-slate-700 rounded-md whitespace-pre-wrap font-sans">{JSON.stringify(answerValue, null, 2)}</pre>;
      }
  }
  
  const totalScore = scores.reduce((acc, s) => acc + (s.score || 0), 0);
  const maxScore = assignment.questions.reduce((acc, q) => acc + q.maxScore, 0);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <button onClick={onBack} className="text-blue-600 hover:underline">
            &larr; {t('backToSubmissions')}
        </button>
        <button onClick={handleDownloadPdf} className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
            {t('downloadPdf')}
        </button>
      </div>
      <div id="printableArea" ref={printableAreaRef} className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-start mb-4 border-b pb-4 dark:border-slate-700">
          <div>
            <h2 className="text-2xl font-bold">{assignment.title}</h2>
            <p className="text-sm text-gray-500">{t('submissionFrom')}: {student?.firstName} {student?.lastName}</p>
          </div>
          <div className="text-right">
             {student?.photo && <img src={student.photo} alt="Student" className="w-16 h-16 rounded-full object-cover ml-auto mb-2"/>}
            <p className="text-lg font-semibold">
                {t('totalScore')}: {totalScore} / {maxScore}
            </p>
          </div>
        </div>
        
        <div className="space-y-6">
          {assignment.questions.map((q, i) => {
            const answer = submission.answers.find(a => a.questionId === q.id);
            return (
              <div key={q.id}>
                <p className="font-semibold">{i + 1}. {q.text} <span className="font-normal text-gray-500">({q.maxScore} pts)</span></p>
                <div className="pl-4 mt-2">
                  <p className="font-medium text-sm text-gray-600 dark:text-gray-400">{t('yourAnswers')}:</p>
                  {renderAnswer(q, answer?.value)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
       <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md mt-4">
        <h3 className="text-xl font-bold mb-4">Grading</h3>
         <div className="space-y-6">
            {assignment.questions.map((q) => {
                const score = scores.find(s => s.questionId === q.id);
                return (
                    <div key={q.id} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        <p className="font-semibold">{q.text}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium">{t('score')} (out of {q.maxScore})</label>
                                <input 
                                    type="number"
                                    value={score?.score ?? ''}
                                    onChange={(e) => handleScoreChange(q.id, e.target.value === '' ? null : Number(e.target.value))}
                                    max={q.maxScore}
                                    min={0}
                                    className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium">{t('feedback')}</label>
                                <input 
                                    type="text"
                                    value={score?.feedback || ''}
                                    onChange={(e) => handleFeedbackChange(q.id, e.target.value)}
                                    className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600"
                                />
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={handleSaveGrades} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            {t('saveGrades')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SubmissionGrader;