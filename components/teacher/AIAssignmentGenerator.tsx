import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../../context/AppContext';
import { useTranslations } from '../../hooks/useTranslations';
import { GoogleGenAI, Type } from '@google/genai';
import { Question, Assignment, QuestionType, Language } from '../../types';
import { toast } from '../ui/Toaster';

interface AIAssignmentGeneratorProps {
  onBack: () => void;
  onSaveAssignment: (assignment: Assignment, autoPublishToClassId?: string) => void;
  defaultClassId?: string;
}

const AIAssignmentGenerator: React.FC<AIAssignmentGeneratorProps> = ({ onBack, onSaveAssignment, defaultClassId }) => {
  const { state } = useContext(AppContext);
  const t = useTranslations();

  // Selected parameters
  const [subject, setSubject] = useState(state.currentUser?.role === 'teacher' ? state.currentUser.subject : 'Informatics');
  const [grade, setGrade] = useState('7');
  const [topic, setTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(3);
  const [lang, setLang] = useState<Language>(state.language);
  
  // Choose question types
  const [allowedTypes, setAllowedTypes] = useState<QuestionType[]>([
    'multiple-choice',
    'short-answer',
    'matching'
  ]);

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [generatedAssignment, setGeneratedAssignment] = useState<Omit<Assignment, 'id' | 'teacherId' | 'publishedToClassId'> & { questions: any[] } | null>(null);
  
  // Choose destination class folder
  const [targetClassId, setTargetClassId] = useState<string>(defaultClassId || '');

  const availableClasses = state.currentUser ? state.classes.filter(c => c.teacherId === state.currentUser?.id) : [];

  useEffect(() => {
    if (availableClasses.length > 0 && !targetClassId) {
      setTargetClassId(availableClasses[0].id);
    }
  }, [availableClasses, targetClassId]);

  // Rotate funny and descriptive loading messages
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep(prev => (prev + 1) % 4);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const toggleType = (type: QuestionType) => {
    if (allowedTypes.includes(type)) {
      if (allowedTypes.length > 1) {
        setAllowedTypes(allowedTypes.filter(t => t !== type));
      } else {
        toast('Select at least one question type', 'error');
      }
    } else {
      setAllowedTypes([...allowedTypes, type]);
    }
  };

  const getLoadingMessage = () => {
    const langMap = {
      kk: [
        'Жасанды интеллект тақырыпты зерттеп жатыр...',
        'Сұрақтар мен логикалық жаттығулар құрастырылуда...',
        'Дұрыс жауаптар мен бағалау критерийлері әзірленуде...',
        'Тапсырма безендіріліп, дайын болып қалды!'
      ],
      ru: [
        'Искусственный интеллект изучает тему...',
        'Конструируются вопросы и логические задачи...',
        'Формируются правильные ответы и дескрипторы...',
        'Завершается сборка и оформление задания!'
      ],
      en: [
        'AI is analyzing the topic and objectives...',
        'Composing interactive questions and materials...',
        'Creating scoring guides and correct keys...',
        'Finalizing layout and polishing questions!'
      ]
    };

    const currentLangSuite = langMap[state.language] || langMap.en;
    return currentLangSuite[loadingStep];
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast(t('allFieldsRequired'), 'error');
      return;
    }

    setLoading(true);
    setLoadingStep(0);

    try {
      // Lazy init Gemini SDK
      const apiKey = process.env.GEMINI_API_KEY || '';
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not defined in the environment. Please set it in Settings.');
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `Generate a comprehensive high-quality school summative assessment/assignment targeted for Class Grade ${grade} students in Language: ${
        lang === 'kk' ? 'Kazakh (Қазақ тілі)' : lang === 'ru' ? 'Russian (Русский язык)' : 'English'
      }.
Subject: ${subject}
Learning objectives or Topic to test: "${topic}"
Number of questions: ${numQuestions}

Allowed question types (make sure to distribute questions from these types): ${allowedTypes.join(', ')}

Strict structural formatting rules for questions based on chosen types:
- 'multiple-choice': Ensure you provide "options" as an array of exactly 4 strings, and "correctAnswer" which is one of the strings from "options".
- 'short-answer': A conceptual question waiting for description.
- 'matching': Provide "pairs" with prompt & matching option.
- 'fill-in-the-blanks': Provide "textWithBlanks" parameter where the text contains correct answers in brackets, like: "Алгоритм дегеніміз - [нұсқаулар] жиынтығы".
- 'sequence': Provide "items" in their CORRECT mathematical/logical sequence, which the student will reorder.
- 'math-equation' or 'chemistry-equation': Provide solvable formula task, e.g. "Solve x^2 - 9 = 0".

Return a beautiful, curriculum-compliant JSON following the requested response schema exactly. All text must be in ${
        lang === 'kk' ? 'Kazakh' : lang === 'ru' ? 'Russian' : 'English'
      }.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: `You are an expert curriculum writer and pedagogy specialist for public schools in Kazakhstan. 
You write flawless and high-quality summative assessment tasks (ЖБ/БЖБ/ТЖБ) customized for grades 1-11.
You MUST output exactly valid JSON representing the assignment. Keep the questions highly scientific, challenging, and age-appropriate.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Punchy and localized topic title (e.g. "Ақпараттық қауіпсіздік негіздері" or "Компьютерлік желілер")' },
              subject: { type: Type.STRING },
              objective: { type: Type.STRING, description: 'Summarized focus objective or standards of Kazakh curricular syllabus' },
              timeLimit: { type: Type.INTEGER, description: 'Realistic time allocated in minutes, typically 15 to 40' },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, description: 'Must be one of the requested types' },
                    text: { type: Type.STRING, description: 'The question instruction or task text' },
                    maxScore: { type: Type.INTEGER, description: 'Max points, between 1 and 10' },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: 'Required only if type is multiple-choice'
                    },
                    correctAnswer: { type: Type.STRING, description: 'Required only if type is multiple-choice' },
                    pairs: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          prompt: { type: Type.STRING },
                          option: { type: Type.STRING }
                        },
                        required: ['prompt', 'option']
                      },
                      description: 'Required only if type is matching'
                    },
                    textWithBlanks: { type: Type.STRING, description: 'Required only if type is fill-in-the-blanks' },
                    items: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          text: { type: Type.STRING }
                        },
                        required: ['text']
                      },
                      description: 'Required only if type is sequence'
                    }
                  },
                  required: ['type', 'text', 'maxScore']
                }
              }
            },
            required: ['title', 'subject', 'objective', 'timeLimit', 'questions']
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        setGeneratedAssignment(parsed);
        toast(t('aiGenerationSuccess'), 'success');
      } else {
        throw new Error('Empty response from model');
      }
    } catch (err: any) {
      console.error(err);
      toast(err?.message || 'AI generation failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndAdd = () => {
    if (!generatedAssignment) return;

    // Convert draft questions to normal with ids
    const finalQuestions: Question[] = generatedAssignment.questions.map((q, idx) => {
      const baseQuest = {
        id: `genq-${Date.now()}-${idx}`,
        type: q.type,
        text: q.text,
        maxScore: q.maxScore || 5,
      };

      if (q.type === 'multiple-choice') {
        return {
          ...baseQuest,
          type: 'multiple-choice',
          options: q.options || [],
          correctAnswer: q.correctAnswer || ''
        } as Question;
      }
      if (q.type === 'matching') {
        return {
          ...baseQuest,
          type: 'matching',
          pairs: (q.pairs || []).map((p: any, pIdx: number) => ({
            id: `p-${Date.now()}-${pIdx}`,
            prompt: p.prompt,
            option: p.option
          }))
        } as Question;
      }
      if (q.type === 'fill-in-the-blanks') {
        return {
          ...baseQuest,
          type: 'fill-in-the-blanks',
          textWithBlanks: q.textWithBlanks || ''
        } as Question;
      }
      if (q.type === 'sequence') {
        return {
          ...baseQuest,
          type: 'sequence',
          items: (q.items || []).map((it: any, itIdx: number) => ({
            id: `seq-${Date.now()}-${itIdx}`,
            text: it.text
          }))
        } as Question;
      }
      if (q.type === 'table') {
        return {
          ...baseQuest,
          type: 'table',
          rows: 2,
          columns: 2,
          initialContent: [['', ''], ['', '']]
        } as Question;
      }
      
      return baseQuest as Question;
    });

    const assignment: Assignment = {
      id: `a-${Date.now()}`,
      teacherId: state.currentUser?.id || '',
      title: generatedAssignment.title,
      subject: generatedAssignment.subject,
      objective: generatedAssignment.objective,
      timeLimit: generatedAssignment.timeLimit || 15,
      questions: finalQuestions,
      publishedToClassId: targetClassId || null,
    };

    onSaveAssignment(assignment, targetClassId);
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center">
          &larr; {t('backToDashboard')}
        </button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center">
          <span className="p-1.5 bg-purple-100 text-purple-600 rounded-md mr-2">✨</span>
          {t('aiGeneratorTitle')}
        </h2>
      </div>

      {!generatedAssignment && !loading && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-700/30 dark:to-purple-900/10 p-4 rounded-xl border border-blue-100 dark:border-slate-700">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t('aiStyleExplain')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('subject')}</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white"
                placeholder="Informatics"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Grade / Сынып</label>
              <select
                value={grade}
                onChange={e => setGrade(e.target.value)}
                className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white"
              >
                {[...Array(11)].map((_, i) => (
                  <option key={i + 1} value={`${i + 1}`}>{i + 1} {t('grade') || 'сынып'}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('aiPromptLabel')}</label>
            <textarea
              value={topic}
              onChange={e => setTopic(e.target.value)}
              rows={3}
              className="w-full p-3 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white text-sm"
              placeholder={t('promptTopic')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">{t('numQuestions')}</label>
              <select
                value={numQuestions}
                onChange={e => setNumQuestions(Number(e.target.value))}
                className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Language / Тіл</label>
              <select
                value={lang}
                onChange={e => setLang(e.target.value as Language)}
                className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white"
              >
                <option value="kk">Қазақша (Kazakh)</option>
                <option value="ru">Русский (Russian)</option>
                <option value="en">English (English)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('questionTypesToGen')}</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { type: 'multiple-choice', label: 'Multiple Choice / Тест' },
                { type: 'short-answer', label: 'Short Answer / Термин' },
                { type: 'matching', label: 'Matching / Сәйкестендіру' },
                { type: 'fill-in-the-blanks', label: 'Fill Blanks / Толықтыру' },
                { type: 'sequence', label: 'Sequence / Реттілік' },
                { type: 'math-equation', label: 'Equations / Формула' }
              ].map(item => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => toggleType(item.type as QuestionType)}
                  className={`p-2.5 rounded-lg text-xs md:text-sm font-medium border text-left transition-all flex items-center justify-between ${
                    allowedTypes.includes(item.type as QuestionType)
                      ? 'bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-700'
                      : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                  {allowedTypes.includes(item.type as QuestionType) && <span className="text-purple-600">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {availableClasses.length > 0 && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('saveToFolder')}
              </label>
              <select
                value={targetClassId}
                onChange={e => setTargetClassId(e.target.value)}
                className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 text-slate-800 dark:text-white"
              >
                <option value="">{t('folderUnpublished')}</option>
                {availableClasses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="pt-4 flex justify-end">
            <button
              onClick={handleGenerate}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold shadow-md hover:from-blue-700 hover:to-purple-700 transition-all flex items-center space-x-2"
            >
              <span>✨ {t('generateWithAI')}</span>
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-16 text-center space-y-6">
          <div className="relative w-20 h-20 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-purple-100 dark:border-purple-900/40"></div>
            <div className="absolute inset-0 rounded-full border-4 border-purple-600 border-t-transparent animate-spin"></div>
            <div className="absolute inset-4 rounded-full bg-purple-50 dark:bg-slate-700 flex items-center justify-center text-xl">⏳</div>
          </div>
          <div className="max-w-md mx-auto">
            <h4 className="text-lg font-bold text-slate-800 dark:text-white mb-2">{t('generatingAI')}</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">{getLoadingMessage()}</p>
          </div>
        </div>
      )}

      {generatedAssignment && !loading && (
        <div className="space-y-6 animate-fadeIn">
          <div className="border-b dark:border-slate-700 pb-4">
            <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400 mb-2">{t('previewGenerated')}</h3>
            <p className="text-sm text-slate-500">{t('aiPromptLabel')}: <span className="italic">"{topic}"</span></p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-xl border dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">{t('title')}</span>
                <p className="text-lg font-bold text-slate-800 dark:text-white">{generatedAssignment.title}</p>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">{t('subject')}</span>
                <p className="text-lg font-bold text-slate-800 dark:text-white">{generatedAssignment.subject}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">{t('objective')}</span>
                <p className="text-sm text-slate-700 dark:text-slate-300">{generatedAssignment.objective}</p>
              </div>
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">{t('timeLimitMinutes')}</span>
                <p className="text-sm text-slate-700 dark:text-slate-300">{generatedAssignment.timeLimit} мин</p>
              </div>
            </div>

            <div className="border-t dark:border-slate-800 pt-4 mt-4">
              <span className="text-xs uppercase tracking-wider font-bold text-slate-400 block mb-4">
                {t('assignments') || 'Тапсырмалар'} ({generatedAssignment.questions.length})
              </span>
              
              <div className="space-y-4">
                {generatedAssignment.questions.map((q, idx) => (
                  <div key={idx} className="bg-white dark:bg-slate-800 p-4 rounded-lg border dark:border-slate-700 space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-bold text-slate-500">№{idx + 1} ({q.type})</span>
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800 text-xs font-semibold rounded">
                        {q.maxScore || 5} балл
                      </span>
                    </div>

                    <p className="font-semibold text-slate-800 dark:text-white text-sm">{q.text}</p>

                    {/* Question details visualization based on type */}
                    {q.type === 'multiple-choice' && q.options && (
                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt: string, oIdx: number) => (
                          <div
                            key={oIdx}
                            className={`p-2 rounded text-xs border text-left flex items-center ${
                              opt === q.correctAnswer
                                ? 'bg-green-50 border-green-300 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
                                : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-700/50 dark:border-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <span className="font-bold mr-1.5">{String.fromCharCode(65 + oIdx)})</span>
                            <span>{opt}</span>
                            {opt === q.correctAnswer && <span className="ml-auto text-green-600 text-xs">✓ DUB</span>}
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === 'matching' && q.pairs && (
                      <div className="pt-2 space-y-1.5 text-xs">
                        {q.pairs.map((p: any, pIdx: number) => (
                          <div key={pIdx} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-700/50 p-2 rounded">
                            <span className="font-semibold">{p.prompt}</span>
                            <span className="text-slate-400">&harr;</span>
                            <span className="text-blue-600 dark:text-blue-400">{p.option}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === 'fill-in-the-blanks' && q.textWithBlanks && (
                      <div className="pt-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 p-2 rounded italic">
                        {q.textWithBlanks}
                      </div>
                    )}

                    {q.type === 'sequence' && q.items && (
                      <div className="pt-2 space-y-1">
                        {q.items.map((it: any, itIdx: number) => (
                          <div key={itIdx} className="bg-slate-50 dark:bg-slate-700/50 px-2 py-1 text-xs rounded border border-dashed text-slate-700 dark:text-slate-300">
                            <span className="font-semibold text-slate-400 mr-2">{itIdx + 1}.</span>
                            {it.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-t dark:border-slate-700 pt-4">
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <label className="text-xs font-bold text-slate-400 uppercase whitespace-nowrap">{t('saveToFolder')}</label>
              <select
                value={targetClassId}
                onChange={e => setTargetClassId(e.target.value)}
                className="p-2 border rounded-lg text-sm dark:bg-slate-700 dark:border-slate-600 focus:outline-none text-slate-800 dark:text-white w-full sm:w-48"
              >
                <option value="">{t('folderUnpublished')}</option>
                {availableClasses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
              <button
                onClick={() => setGeneratedAssignment(null)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-300"
              >
                {t('retake') || 'Қайта жасау'}
              </button>
              <button
                onClick={handleSaveAndAdd}
                className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg text-sm hover:bg-blue-700 shadow flex items-center space-x-1"
              >
                <span>🚀 {t('saveGrades') || 'Сақтау'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAssignmentGenerator;
