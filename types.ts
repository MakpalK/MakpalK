

export type Language = 'en' | 'ru' | 'kk';

// --- User System ---
export interface Teacher {
  id: string;
  role: 'teacher';
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  subject: string;
}

export interface Student {
  id: string;
  role: 'student';
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  className: string;
  photo?: string; // base64 encoded image
}

export type User = Teacher | Student;

// --- Class System ---
export interface Class {
  id: string;
  name: string;
  teacherId: string;
}

// --- Assignment System ---
export type QuestionType = 'short-answer' | 'multiple-choice' | 'table' | 'matching' | 'fill-in-the-blanks' | 'image-question' | 'sequence' | 'math-equation' | 'chemistry-equation';

export interface BaseQuestion {
  id: string;
  type: QuestionType;
  text: string;
  maxScore: number;
}

export interface ShortAnswerQuestion extends BaseQuestion {
  type: 'short-answer';
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple-choice';
  options: string[];
  correctAnswer: string;
}

export interface TableQuestion extends BaseQuestion {
    type: 'table';
    rows: number;
    columns: number;
    initialContent?: string[][];
}

export interface MatchingPair {
  id: string;
  prompt: string;
  option: string;
}
export interface MatchingQuestion extends BaseQuestion {
    type: 'matching';
    pairs: MatchingPair[];
}

export interface FillInTheBlanksQuestion extends BaseQuestion {
    type: 'fill-in-the-blanks';
    textWithBlanks: string;
}

export interface ImageQuestion extends BaseQuestion {
  type: 'image-question';
  imageUrl: string;
}

export interface SequenceItem {
  id: string;
  text: string;
}
export interface SequenceQuestion extends BaseQuestion {
  type: 'sequence';
  items: SequenceItem[];
}

export interface MathEquationQuestion extends BaseQuestion {
  type: 'math-equation';
}

export interface ChemistryEquationQuestion extends BaseQuestion {
  type: 'chemistry-equation';
}


export type Question = ShortAnswerQuestion | MultipleChoiceQuestion | TableQuestion | MatchingQuestion | FillInTheBlanksQuestion | ImageQuestion | SequenceQuestion | MathEquationQuestion | ChemistryEquationQuestion;

export type Assignment = {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  objective: string;
  questions: Question[];
  timeLimit: number; // in minutes
  publishedToClassId: string | null;
};

// --- Submission System ---
export type Answer = {
  questionId: string;
  value: any;
};

export type Score = {
  questionId: string;
  score: number | null;
  feedback: string;
};

export type Submission = {
  id: string;
  assignmentId: string;
  studentId: string;
  answers: Answer[];
  scores: Score[];
  status: 'pending' | 'submitted' | 'graded';
  submittedAt?: Date;
};

// --- App State & Actions ---

export type Action =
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