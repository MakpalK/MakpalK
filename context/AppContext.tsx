import React, { createContext, useReducer, Dispatch, ReactNode, useEffect } from 'react';
import { User, Assignment, Submission, Language, Answer, Score, Class } from '../types';

interface AppState {
  currentUser: User | null;
  users: User[];
  assignments: Assignment[];
  submissions: Submission[];
  classes: Class[];
  language: Language;
}

type Action =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_LANGUAGE'; payload: Language }
  | { type: 'START_ASSIGNMENT'; payload: { assignmentId: string; studentId: string } }
  | { type: 'SAVE_ANSWERS'; payload: { submissionId: string, answers: Answer[] } }
  | { type: 'SUBMIT_ASSIGNMENT'; payload: { submissionId: string; answers: Answer[] } }
  | { type: 'GRADE_SUBMISSION'; payload: { submissionId: string; scores: Score[] } }
  | { type: 'CREATE_ASSIGNMENT'; payload: Assignment }
  | { type: 'UPDATE_ASSIGNMENT'; payload: Assignment }
  | { type: 'REGISTER_USER'; payload: User }
  | { type: 'SET_STUDENT_PHOTO'; payload: { studentId: string; photo: string } }
  | { type: 'CREATE_CLASS'; payload: Class }
  | { type: 'PUBLISH_ASSIGNMENT'; payload: { assignmentId: string; classId: string } };

const initialAppState: AppState = {
  currentUser: null,
  users: [],
  assignments: [],
  submissions: [],
  classes: [],
  language: 'en',
};

const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, currentUser: action.payload };
    case 'LOGOUT':
      localStorage.removeItem('rememberedUser');
      return { ...state, currentUser: null };
    case 'SET_LANGUAGE':
      return { ...state, language: action.payload };
    case 'REGISTER_USER': {
        const userExists = state.users.some(u => u.username === action.payload.username);
        if (userExists) {
            return state;
        }
        return {
            ...state,
            users: [...state.users, action.payload],
            currentUser: action.payload,
        };
    }
    case 'START_ASSIGNMENT': {
        const { assignmentId, studentId } = action.payload;
        const assignment = state.assignments.find(a => a.id === assignmentId);
        if (!assignment) return state;

        const existingSubmission = state.submissions.find(s => s.assignmentId === assignmentId && s.studentId === studentId);
        if (existingSubmission) return state;

        const newSubmission: Submission = {
            id: `sub-${Date.now()}`,
            assignmentId,
            studentId,
            answers: assignment.questions.map(q => ({ questionId: q.id, value: undefined })),
            scores: assignment.questions.map(q => ({ questionId: q.id, score: null, feedback: '' })),
            status: 'pending'
        };
        return { ...state, submissions: [...state.submissions, newSubmission] };
    }
    case 'SAVE_ANSWERS': {
      const { submissionId, answers } = action.payload;
      return {
        ...state,
        submissions: state.submissions.map(sub => 
          sub.id === submissionId ? { ...sub, answers } : sub
        ),
      };
    }
    case 'SUBMIT_ASSIGNMENT': {
        const { submissionId, answers } = action.payload;
        return {
            ...state,
            submissions: state.submissions.map(sub =>
                sub.id === submissionId
                ? { ...sub, answers, status: 'submitted', submittedAt: new Date() }
                : sub
            ),
        };
    }
    case 'GRADE_SUBMISSION': {
      const { submissionId, scores } = action.payload;
      return {
        ...state,
        submissions: state.submissions.map(sub =>
          sub.id === submissionId ? { ...sub, scores, status: 'graded' } : sub
        ),
      };
    }
    case 'CREATE_ASSIGNMENT': {
        return {
            ...state,
            assignments: [...state.assignments, action.payload]
        }
    }
    case 'UPDATE_ASSIGNMENT': {
        return {
            ...state,
            assignments: state.assignments.map(a => a.id === action.payload.id ? action.payload : a)
        }
    }
    case 'SET_STUDENT_PHOTO': {
        const { studentId, photo } = action.payload;
        return {
            ...state,
            users: state.users.map(u => {
                if (u.id === studentId && u.role === 'student') {
                    return { ...u, photo };
                }
                return u;
            }),
            currentUser: state.currentUser?.id === studentId ? { ...state.currentUser, photo } as User : state.currentUser,
        };
    }
    case 'CREATE_CLASS': {
        return {
            ...state,
            classes: [...state.classes, action.payload],
        };
    }
    case 'PUBLISH_ASSIGNMENT': {
        const { assignmentId, classId } = action.payload;
        return {
            ...state,
            assignments: state.assignments.map(a => 
                a.id === assignmentId ? { ...a, publishedToClassId: classId } : a
            ),
        };
    }
    default:
      return state;
  }
};


export const AppContext = createContext<{ state: AppState; dispatch: Dispatch<Action> }>({
  state: initialAppState,
  dispatch: () => null,
});

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialAppState, (initial) => {
    try {
      const serializedState = localStorage.getItem('appState');
      if (serializedState === null) return initial;
      
      const parsedState: AppState = JSON.parse(serializedState);
      const rememberedUserCredsJSON = localStorage.getItem('rememberedUser');

      if (rememberedUserCredsJSON) {
        const { username, password } = JSON.parse(rememberedUserCredsJSON);
        const user = parsedState.users.find(u => u.username === username && u.password === password);
        parsedState.currentUser = user || null;
      } else {
        parsedState.currentUser = null;
      }
      return parsedState;
    } catch (e) {
      console.error("Failed to load state from localStorage:", e);
      return initial;
    }
  });

  useEffect(() => {
    try {
      // Persist all state except the current user session
      const { currentUser, ...stateToPersist } = state;
      localStorage.setItem('appState', JSON.stringify(stateToPersist));
    } catch (e) {
      console.error("Failed to save state to localStorage:", e);
    }
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};