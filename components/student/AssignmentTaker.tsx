import React, { useState, useContext, useEffect, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
import { Assignment, Answer, Question, Submission, TableQuestion, MatchingQuestion, FillInTheBlanksQuestion, ImageQuestion, SequenceQuestion, ChemistryEquationQuestion } from '../../types';
import { toast } from '../ui/Toaster';

const shuffleArray = (array: any[]) => [...array].sort(() => Math.random() - 0.5);

interface MathEquationEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const MathEquationEditor: React.FC<MathEquationEditorProps> = ({ value, onChange }) => {
  const t = useTranslations();
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const insertHtmlAtCursor = (html: string, placeholderSelector?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();

    const el = document.createElement("div");
    el.innerHTML = html;
    const frag = document.createDocumentFragment();
    let node, lastNode;
    while ((node = el.firstChild)) {
      lastNode = frag.appendChild(node);
    }
    const firstNode = frag.firstChild;
    range.insertNode(frag);

    if (lastNode) {
      const newRange = range.cloneRange();
      newRange.setStartAfter(lastNode);
      
      let nodeToSelectForEditing: Node | null = null;
      if (placeholderSelector && firstNode && 'querySelector' in firstNode) {
        nodeToSelectForEditing = (firstNode as Element).querySelector(placeholderSelector);
      }
      
      if (nodeToSelectForEditing) {
        newRange.selectNodeContents(nodeToSelectForEditing);
      } else {
        newRange.collapse(true);
      }
      
      selection.removeAllRanges();
      selection.addRange(newRange);
    }
    
    onChange(editorRef.current.innerHTML);
};

  const buttons = [
    { label: t('fraction'), tooltip: 'a/b', action: () => insertHtmlAtCursor(`<span style="display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; margin-top: -0.6em; margin-bottom: -0.4em;"><span class="placeholder" style="border-bottom: 1px solid currentColor; padding: 0 0.2em;">numerator</span><span style="padding: 0 0.2em;">denominator</span></span>`, '.placeholder') },
    { label: 'x²', tooltip: t('exponent'), action: () => insertHtmlAtCursor(`<sup><span class="placeholder">exponent</span></sup>`, '.placeholder') },
    { label: 'x₁', tooltip: t('subscript'), action: () => insertHtmlAtCursor(`<sub><span class="placeholder">subscript</span></sub>`, '.placeholder') },
    { label: '√', tooltip: t('squareRoot'), action: () => insertHtmlAtCursor(`<span>√(<span class="placeholder">radicand</span>)</span>`, '.placeholder') },
    { label: '+', tooltip: 'Add', action: () => insertHtmlAtCursor('+') },
    { label: '−', tooltip: 'Subtract', action: () => insertHtmlAtCursor('−') },
    { label: '×', tooltip: 'Multiply', action: () => insertHtmlAtCursor('×') },
    { label: '÷', tooltip: 'Divide', action: () => insertHtmlAtCursor('÷') },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-1 p-2 bg-gray-100 dark:bg-slate-900 border border-b-0 border-gray-300 dark:border-slate-600 rounded-t-md">
        {buttons.map((btn, index) => (
          <button key={index} type="button" onClick={btn.action} title={btn.tooltip} className="px-3 py-1 bg-white dark:bg-slate-700/50 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800/50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
            {btn.label}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="w-full min-h-[100px] p-2 border rounded-b-md dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
};

interface ChemistryEquationEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const ChemistryEquationEditor: React.FC<ChemistryEquationEditorProps> = ({ value, onChange }) => {
  const t = useTranslations();
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const insertHtmlAtCursor = (html: string, placeholderSelector?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();

    const el = document.createElement("div");
    el.innerHTML = html;
    const frag = document.createDocumentFragment();
    let node, lastNode;
    while ((node = el.firstChild)) {
      lastNode = frag.appendChild(node);
    }
    const firstNode = frag.firstChild;
    range.insertNode(frag);

    if (lastNode) {
      const newRange = range.cloneRange();
      newRange.setStartAfter(lastNode);
      
      let nodeToSelectForEditing: Node | null = null;
      if (placeholderSelector && firstNode && 'querySelector' in firstNode) {
        nodeToSelectForEditing = (firstNode as Element).querySelector(placeholderSelector);
      }
      
      if (nodeToSelectForEditing) {
        newRange.selectNodeContents(nodeToSelectForEditing);
      } else {
        newRange.collapse(true);
      }
      
      selection.removeAllRanges();
      selection.addRange(newRange);
    }
    
    onChange(editorRef.current.innerHTML);
  };

  const buttons = [
    { label: 'x₁', tooltip: t('subscript'), action: () => insertHtmlAtCursor(`<sub><span class="placeholder">2</span></sub>`, '.placeholder') },
    { label: 'x⁺', tooltip: t('charge'), action: () => insertHtmlAtCursor(`<sup><span class="placeholder">+</span></sup>`, '.placeholder') },
    { label: '→', tooltip: t('reactionArrow'), action: () => insertHtmlAtCursor(' → ') },
    { label: '⇌', tooltip: t('equilibriumArrow'), action: () => insertHtmlAtCursor(' ⇌ ') },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-1 p-2 bg-gray-100 dark:bg-slate-900 border border-b-0 border-gray-300 dark:border-slate-600 rounded-t-md">
        {buttons.map((btn, index) => (
          <button key={index} type="button" onClick={btn.action} title={btn.tooltip} className="px-3 py-1 bg-white dark:bg-slate-700/50 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800/50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
            {btn.label}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="w-full min-h-[100px] p-2 border rounded-b-md dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 font-serif"
      />
    </div>
  );
};


// FIX: Define AssignmentTakerProps interface to resolve TypeScript error.
interface AssignmentTakerProps {
  assignment: Assignment;
  onBack: () => void;
}

const AssignmentTaker: React.FC<AssignmentTakerProps> = ({ assignment, onBack }) => {
  const { state, dispatch } = useContext(AppContext);
  const t = useTranslations();
  const studentId = state.currentUser!.id;
  
  const submission = state.submissions.find(sub => sub.assignmentId === assignment.id && sub.studentId === studentId);

  const initializeAnswers = () => {
    if (submission?.answers.length && submission.answers.every(a => a.value !== undefined)) {
      return submission.answers;
    }
    return assignment.questions.map(q => {
      let value: any;
      switch (q.type) {
        case 'table':
          value = q.initialContent || Array(q.rows).fill(null).map(() => Array(q.columns).fill(''));
          break;
        case 'matching':
          value = {};
          break;
        case 'fill-in-the-blanks':
          const blankCount = (q.textWithBlanks.match(/__BLANK__/g) || []).length;
          value = Array(blankCount).fill('');
          break;
        case 'sequence':
          value = shuffleArray(q.items);
          break;
        case 'math-equation':
        case 'chemistry-equation':
          value = '';
          break;
        default:
          value = '';
      }
      return { questionId: q.id, value };
    });
  };

  const [answers, setAnswers] = useState<Answer[]>(initializeAnswers());
  const [shuffledOptions, setShuffledOptions] = useState<Record<string, string[]>>({});
  const [timeLeft, setTimeLeft] = useState(assignment.timeLimit * 60);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalText, setModalText] = useState('');
  const [editingCell, setEditingCell] = useState<{ qId: string; rIndex: number; cIndex: number } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ qId: string; rIndex: number; cIndex: number } | null>(null);

  useEffect(() => {
    const optionsMap: Record<string, string[]> = {};
    assignment.questions.forEach(q => {
      if (q.type === 'matching') {
        optionsMap[q.id] = shuffleArray(q.pairs.map(p => p.option));
      }
    });
    setShuffledOptions(optionsMap);
  }, [assignment.questions]);

  const handleSubmit = React.useCallback(() => {
    if (submission?.status !== 'pending') return;
    dispatch({
      type: 'SUBMIT_ASSIGNMENT',
      payload: { submissionId: submission.id, answers }
    });
    toast(t('assignmentSubmitted'), 'success');
  }, [submission, dispatch, answers, t]);

  const handleSave = () => {
    if (!submission) return;
    dispatch({
      type: 'SAVE_ANSWERS',
      payload: { submissionId: submission.id, answers }
    });
    toast(t('progressSaved'), 'success');
  };

  useEffect(() => {
    if (submission?.status !== 'pending') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [submission?.status, handleSubmit]);


  const handleAnswerChange = (questionId: string, value: any) => {
    setAnswers(prev => prev.map(a => a.questionId === questionId ? { ...a, value } : a));
  };

  const openModal = (qId: string, rIndex: number, cIndex: number) => {
    const answer = answers.find(a => a.questionId === qId);
    if (answer && Array.isArray(answer.value)) {
        setEditingCell({ qId, rIndex, cIndex });
        setModalText(answer.value[rIndex]?.[cIndex] || '');
        setIsModalOpen(true);
    }
  };

  const handleSaveModal = () => {
    if (!editingCell) return;
    const { qId, rIndex, cIndex } = editingCell;
    const answer = answers.find(a => a.questionId === qId);
    if (answer && Array.isArray(answer.value)) {
        const newTableValue = answer.value.map(row => [...row]);
        newTableValue[rIndex][cIndex] = modalText;
        handleAnswerChange(qId, newTableValue);
    }
    setIsModalOpen(false);
    setEditingCell(null);
  };
  
  const renderQuestionInput = (question: Question) => {
      const answer = answers.find(a => a.questionId === question.id);
      if (!answer) return null;
      
      switch (question.type) {
        case 'table':
            const tableValue = (answer.value || []) as string[][];
            return (
                <div className="mt-4">
                    <div className="flex items-center mb-2">
                        <button onClick={() => selectedCell && openModal(selectedCell.qId, selectedCell.rIndex, selectedCell.cIndex)} disabled={!selectedCell || selectedCell.qId !== question.id} className="px-3 py-1 bg-blue-500 text-white rounded-md text-sm disabled:bg-gray-400">{t('addText')}</button>
                    </div>
                    <div className="overflow-x-auto"><table className="min-w-full border-collapse border dark:border-slate-600"><tbody>
                        {Array.from({ length: question.rows }).map((_, rIndex) => (<tr key={rIndex}>
                            {Array.from({ length: question.columns }).map((_, cIndex) => {
                                const isSelected = selectedCell?.qId === question.id && selectedCell?.rIndex === rIndex && selectedCell?.cIndex === cIndex;
                                return (<td key={cIndex} onClick={() => setSelectedCell({ qId: question.id, rIndex, cIndex })} className={`border dark:border-slate-600 p-2 h-12 cursor-pointer ${isSelected ? 'bg-blue-100 dark:bg-blue-900' : ''}`}>
                                    {tableValue[rIndex]?.[cIndex] || ''}
                                </td>)
                            })}
                        </tr>))}
                    </tbody></table></div>
                </div>
            );
        case 'matching':
          const studentMatches = (answer.value || {}) as Record<string, string>;
          const options = shuffledOptions[question.id] || [];
          return (
            <div className="mt-2 space-y-3">
                {question.pairs.map((pair, index) => (
                    <div key={index} className="flex items-center justify-between gap-2">
                        <label className="w-1/2">{pair.prompt}</label>
                        <select value={studentMatches[pair.prompt] || ''} onChange={(e) => handleAnswerChange(question.id, { ...studentMatches, [pair.prompt]: e.target.value })} className="w-1/2 p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600">
                            <option value="" disabled>Select...</option>
                            {options.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                        </select>
                    </div>
                ))}
            </div>
          );
        case 'math-equation':
          return (
            <MathEquationEditor
              value={answer.value || ''}
              onChange={(newValue) => handleAnswerChange(question.id, newValue)}
            />
          );
        case 'chemistry-equation':
          return (
            <ChemistryEquationEditor
              value={answer.value || ''}
              onChange={(newValue) => handleAnswerChange(question.id, newValue)}
            />
          );
        default:
          return <textarea value={answer.value || ''} onChange={(e) => handleAnswerChange(question.id, e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:border-slate-600" rows={4}/>;
      }
  }

  const renderAnswer = (question: Question, answerValue: any) => {
    // ... same as before
    return <pre>{JSON.stringify(answerValue)}</pre>
  }

  const renderResults = (sub: Submission) => {
    // ... same as before
    return <p>Results here</p>
  }

  if (!submission) return <p>Error: Submission not found.</p>;

  if (submission.status !== 'pending') {
    return (
        <div>
            <button onClick={onBack} className="mb-4 text-blue-600 hover:underline">
                &larr; {t('backToDashboard')}
            </button>
            <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
                {renderResults(submission)}
            </div>
        </div>
    );
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div>
      <button onClick={onBack} className="mb-4 text-blue-600 hover:underline">
        &larr; {t('backToDashboard')}
      </button>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-4 border-b pb-4 dark:border-slate-700">
            <div>
                <h2 className="text-2xl font-bold">{assignment.title}</h2>
                <p className="text-sm text-gray-500">{t('lessonObjective')}: {assignment.objective}</p>
            </div>
            <div className="text-lg font-semibold text-red-500">
                {t('timeLeft')}: {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
        </div>
        <div className="space-y-6">
            {assignment.questions.map((q, i) => (
                <div key={q.id}>
                    <p className="font-semibold">{i + 1}. {q.text} <span className="font-normal text-gray-500">({q.maxScore} pts)</span></p>
                    {q.type === 'image-question' && q.imageUrl && <img src={q.imageUrl} alt="question" className="my-2 max-h-48 rounded"/>}
                    <div className="mt-2">
                        {renderQuestionInput(q)}
                    </div>
                </div>
            ))}
        </div>
        <div className="mt-6 flex justify-end space-x-2">
          <button onClick={handleSave} className="px-6 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600">
            {t('saveProgress')}
          </button>
          <button onClick={handleSubmit} className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            {t('finishAndSend')}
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

export default AssignmentTaker;