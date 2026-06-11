import React, { useState, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
// FIX: Import all specific question types for creating a robust DraftQuestion type.
import { Question, Assignment, QuestionType, TableQuestion, MatchingQuestion, MatchingPair, ShortAnswerQuestion, MultipleChoiceQuestion, FillInTheBlanksQuestion, ImageQuestion, SequenceQuestion, MathEquationQuestion, ChemistryEquationQuestion } from '../../types';
import { toast } from '../ui/Toaster';

interface AssignmentCreatorProps {
  onBack: () => void;
  assignmentToEdit?: Assignment | null;
}

// FIX: Redefine DraftQuestion as a proper discriminated union to allow for type narrowing and optional 'id'.
type DraftQuestion = { tempId: string; id?: string; } & (
    | Omit<ShortAnswerQuestion, "id">
    | Omit<MultipleChoiceQuestion, "id">
    | Omit<TableQuestion, "id">
    | Omit<MatchingQuestion, "id">
    | Omit<FillInTheBlanksQuestion, "id">
    | Omit<ImageQuestion, "id">
    | Omit<SequenceQuestion, "id">
    | Omit<MathEquationQuestion, "id">
    | Omit<ChemistryEquationQuestion, "id">
);


const AssignmentCreator: React.FC<AssignmentCreatorProps> = ({ onBack, assignmentToEdit }) => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  const isEditMode = !!assignmentToEdit;

  const [title, setTitle] = useState(assignmentToEdit?.title || '');
  const [subject, setSubject] = useState(assignmentToEdit?.subject || '');
  const [objective, setObjective] = useState(assignmentToEdit?.objective || '');
  const [timeLimit, setTimeLimit] = useState(assignmentToEdit?.timeLimit || 15);
  const [publishedToClassId, setPublishedToClassId] = useState<string | null>(assignmentToEdit?.publishedToClassId || null);
  const [questions, setQuestions] = useState<DraftQuestion[]>(
    assignmentToEdit?.questions.map(q => ({ ...q, tempId: q.id })) || []
  );

  const teacherClasses = state.classes.filter(c => c.teacherId === state.currentUser?.id);

  // Modal state for table cell editing
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalText, setModalText] = useState('');
  const [editingCell, setEditingCell] = useState<{ qId: string; rIndex: number; cIndex: number } | null>(null);
  
  if (!state.currentUser || state.currentUser.role !== 'teacher') return null;

  const addQuestion = (type: QuestionType) => {
    // FIX: Remove explicit type annotation to allow TypeScript to infer the correct type for each question kind.
    let newQuestion;
    switch(type) {
        case 'table':
            newQuestion = { type, text: '', maxScore: 10, rows: 2, columns: 2, initialContent: [['',''],['','']] };
            break;
        case 'matching':
            newQuestion = { type, text: '', maxScore: 10, pairs: [{id: `p-${Date.now()}`, prompt: '', option: ''}] };
            break;
        case 'math-equation':
            newQuestion = { type: 'math-equation', text: '', maxScore: 10 };
            break;
        case 'chemistry-equation':
            newQuestion = { type: 'chemistry-equation', text: '', maxScore: 10 };
            break;
        // Add cases for other specific types if they have unique initial structures
        case 'short-answer':
             newQuestion = { type: 'short-answer', text: '', maxScore: 10 };
             break;
        case 'multiple-choice':
            newQuestion = { type: 'multiple-choice', text: '', maxScore: 10, options: [''], correctAnswer: '' };
            break;
        case 'fill-in-the-blanks':
            newQuestion = { type: 'fill-in-the-blanks', text: '', maxScore: 10, textWithBlanks: '' };
            break;
        case 'image-question':
            newQuestion = { type: 'image-question', text: '', maxScore: 10, imageUrl: '' };
            break;
        case 'sequence':
            newQuestion = { type: 'sequence', text: '', maxScore: 10, items: [] };
            break;
        default:
            newQuestion = { type, text: '', maxScore: 10 };
            break;
    }
    setQuestions([...questions, { ...newQuestion, tempId: `q-${Date.now()}` }]);
  };

  const updateQuestion = (index: number, updatedQuestion: DraftQuestion) => {
    const newQuestions = [...questions];
    newQuestions[index] = updatedQuestion;
    setQuestions(newQuestions);
  };
  
  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  }

  const handleSubmit = () => {
    if (!title || !subject || questions.length === 0) {
      toast(t('allFieldsRequired'), 'error');
      return;
    }

    // FIX: The new DraftQuestion type with optional 'id' resolves the error on 'q.id'.
    const finalQuestions = questions.map(({ tempId, ...q }) => ({ ...q, id: isEditMode && q.id ? q.id : tempId })) as Question[];

    if (isEditMode) {
        const updatedAssignment: Assignment = {
            ...assignmentToEdit,
            title,
            subject,
            objective,
            timeLimit,
            questions: finalQuestions,
            publishedToClassId,
        };
        dispatch({ type: 'UPDATE_ASSIGNMENT', payload: updatedAssignment });
        toast(t('assignmentUpdated'), 'success');
    } else {
        const newAssignment: Assignment = {
            id: `a-${Date.now()}`,
            teacherId: state.currentUser!.id,
            title,
            subject,
            objective,
            timeLimit,
            questions: finalQuestions,
            publishedToClassId,
        };
        dispatch({ type: 'CREATE_ASSIGNMENT', payload: newAssignment });
        toast(t('assignmentCreated'), 'success');
    }
    onBack();
  };

  const openModal = (qId: string, rIndex: number, cIndex: number) => {
    // FIX: Use type guard instead of unsafe cast.
    const question = questions.find(q => q.tempId === qId);
    if (question && question.type === 'table') {
        setEditingCell({ qId, rIndex, cIndex });
        setModalText(question.initialContent?.[rIndex]?.[cIndex] || '');
        setIsModalOpen(true);
    }
  };

  const handleSaveModal = () => {
    if (!editingCell) return;
    const { qId, rIndex, cIndex } = editingCell;
    const qIndex = questions.findIndex(q => q.tempId === qId);
    if (qIndex === -1) return;

    // FIX: Use type guard instead of unsafe cast.
    const question = questions[qIndex];
    if (question.type !== 'table') return;

    const newContent = (question.initialContent || []).map(row => [...row]);
    newContent[rIndex][cIndex] = modalText;
    
    updateQuestion(qIndex, { ...question, initialContent: newContent });
    setIsModalOpen(false);
    setEditingCell(null);
  };
  
  const handleTableDimensionChange = (index: number, dimension: 'rows' | 'columns', change: 1 | -1) => {
    // FIX: Use type guard instead of unsafe cast.
    const question = questions[index];
    if (question.type !== 'table') return;
    const newSize = question[dimension] + change;
    if (newSize < 1) return;

    let newContent = (question.initialContent || []).map(row => [...row]);

    if (dimension === 'rows') {
        if (change === 1) newContent.push(Array(question.columns).fill(''));
        else newContent.pop();
    } else { // columns
        if (change === 1) newContent.forEach(row => row.push(''));
        else newContent.forEach(row => row.pop());
    }
    
    updateQuestion(index, { ...question, [dimension]: newSize, initialContent: newContent });
  };
  
  const handleMatchingPairChange = (qIndex: number, pIndex: number, field: 'prompt' | 'option', value: string) => {
      // FIX: Use type guard instead of unsafe cast.
      const question = questions[qIndex];
      if (question.type !== 'matching') return;
      const newPairs = question.pairs.map((p, idx) => idx === pIndex ? {...p, [field]: value} : p);
      updateQuestion(qIndex, { ...question, pairs: newPairs });
  };
  
  const addMatchingPair = (qIndex: number) => {
      // FIX: Use type guard instead of unsafe cast.
      const question = questions[qIndex];
      if (question.type !== 'matching') return;
      const newPairs = [...question.pairs, {id: `p-${Date.now()}`, prompt: '', option: ''}];
      updateQuestion(qIndex, { ...question, pairs: newPairs });
  };
  
  const removeMatchingPair = (qIndex: number, pIndex: number) => {
      // FIX: Use type guard instead of unsafe cast.
      const question = questions[qIndex];
      if (question.type !== 'matching') return;
      if (question.pairs.length <= 1) return;
      const newPairs = question.pairs.filter((_, idx) => idx !== pIndex);
      updateQuestion(qIndex, { ...question, pairs: newPairs });
  };

  const renderQuestionFields = (q: DraftQuestion, i: number) => {
    switch (q.type) {
        case 'table':
            return (
                <div className="mt-2">
                    <div className="flex items-center space-x-4 mb-2">
                        <div className="flex items-center space-x-2">
                           <button onClick={() => handleTableDimensionChange(i, 'rows', -1)} className="px-2 py-1 bg-red-500 text-white rounded">-</button>
                           {/* FIX: `q` is now correctly narrowed, so `q.rows` is accessible. */}
                           <span>{q.rows} {t('rows')}</span>
                           <button onClick={() => handleTableDimensionChange(i, 'rows', 1)} className="px-2 py-1 bg-green-500 text-white rounded">+</button>
                        </div>
                         <div className="flex items-center space-x-2">
                           <button onClick={() => handleTableDimensionChange(i, 'columns', -1)} className="px-2 py-1 bg-red-500 text-white rounded">-</button>
                           {/* FIX: `q` is now correctly narrowed, so `q.columns` is accessible. */}
                           <span>{q.columns} {t('columns')}</span>
                           <button onClick={() => handleTableDimensionChange(i, 'columns', 1)} className="px-2 py-1 bg-green-500 text-white rounded">+</button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full border-collapse border dark:border-slate-600">
                            <tbody>
                                {/* FIX: `q.rows` and `q.columns` accessible after type narrowing. */}
                                {Array.from({ length: q.rows }).map((_, rIndex) => (
                                    <tr key={rIndex}>{Array.from({ length: q.columns }).map((_, cIndex) => (
                                        <td key={cIndex} className="border dark:border-slate-600 p-2 h-12 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-700" onClick={() => openModal(q.tempId, rIndex, cIndex)}>
                                            {/* FIX: `q.initialContent` accessible after type narrowing. */}
                                            {q.initialContent?.[rIndex]?.[cIndex] || ''}
                                        </td>
                                    ))}</tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            );
        case 'matching':
            return (
                <div className="mt-2 space-y-2">
                    {/* FIX: `q.pairs` accessible after type narrowing. */}
                    {q.pairs.map((pair, pIndex) => (
                        <div key={pair.id} className="flex items-center gap-2">
                            <input type="text" value={pair.prompt} onChange={e => handleMatchingPairChange(i, pIndex, 'prompt', e.target.value)} placeholder={t('prompt')} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
                            <input type="text" value={pair.option} onChange={e => handleMatchingPairChange(i, pIndex, 'option', e.target.value)} placeholder={t('option')} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
                            <button onClick={() => removeMatchingPair(i, pIndex)} className="text-red-500 hover:text-red-700 p-2">&times;</button>
                        </div>
                    ))}
                    <button onClick={() => addMatchingPair(i)} className="text-sm text-blue-600 hover:underline">{t('addPair')}</button>
                </div>
            )
        // Add other cases here
        default: return null;
    }
  }

  return (
    <div>
      <button onClick={onBack} className="mb-4 text-blue-600 hover:underline">
        &larr; {t('backToDashboard')}
      </button>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4">{isEditMode ? t('editAssignment') : t('createAssignment')}</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">{t('title')}</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
            </div>
             <div>
              <label className="block text-sm font-medium">{t('subject')}</label>
              <input type="text" value={subject} onChange={e => setSubject(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">{t('objective')}</label>
            <input type="text" value={objective} onChange={e => setObjective(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('timeLimitMinutes')}</label>
            <select value={timeLimit} onChange={e => setTimeLimit(Number(e.target.value))} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600">
                {[...Array(16)].map((_, i) => <option key={i+5} value={i+5}>{i+5}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">{t('saveToFolder')}</label>
            <select
              value={publishedToClassId || ''}
              onChange={e => setPublishedToClassId(e.target.value || null)}
              className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('folderUnpublished')}</option>
              {teacherClasses.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <hr className="dark:border-slate-700"/>

          {questions.map((q, i) => (
            <div key={q.tempId} className="p-4 border rounded-md dark:border-slate-700 space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold">Question {i + 1}</h4>
                <button onClick={() => removeQuestion(i)} className="text-red-500 hover:text-red-700">{t('remove')}</button>
              </div>
              <div>
                <label className="block text-sm font-medium">{t('questionText')}</label>
                <input type="text" value={q.text || ''} onChange={e => updateQuestion(i, {...q, text: e.target.value})} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium">{t('questionType')}</label>
                  <input type="text" value={q.type} readOnly className="w-full p-2 border rounded-md dark:bg-slate-600 dark:border-slate-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium">{t('maxScore')}</label>
                  <select value={q.maxScore || 10} onChange={e => updateQuestion(i, {...q, maxScore: Number(e.target.value)})} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600">
                    {[...Array(10)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                  </select>
                </div>
              </div>
              {renderQuestionFields(q, i)}
            </div>
          ))}
          
          <div className="p-2 border-2 border-dashed rounded-md dark:border-slate-600">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <button onClick={() => addQuestion('short-answer')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">Short Answer</button>
                <button onClick={() => addQuestion('table')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">Table</button>
                <button onClick={() => addQuestion('matching')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">Matching</button>
                <button onClick={() => addQuestion('fill-in-the-blanks')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">Fill Blanks</button>
                <button onClick={() => addQuestion('math-equation')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">{t('mathEquation')}</button>
                 <button onClick={() => addQuestion('chemistry-equation')} className="py-2 hover:bg-gray-50 dark:hover:bg-slate-700/50">{t('chemistryEquation')}</button>
            </div>
          </div>

        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={handleSubmit} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            {isEditMode ? t('updateAssignment') : t('saveAssignment')}
          </button>
        </div>
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{t('editCell')}</h3>
            <textarea value={modalText} onChange={(e) => setModalText(e.target.value)} className="w-full h-40 p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" />
            <div className="mt-4 flex justify-end space-x-2">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-300 dark:bg-slate-600 rounded-md">{t('cancel')}</button>
              <button onClick={handleSaveModal} className="px-4 py-2 bg-blue-600 text-white rounded-md">{t('save')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentCreator;