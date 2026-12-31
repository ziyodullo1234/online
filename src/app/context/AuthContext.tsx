import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

interface UserProgress {
  courseId: string;
  completedLessons: string[];
  testScores: { [lessonId: string]: number };
  certificateIssued: boolean;
}

interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  enrolledCourses: string[];
  progress: { [courseId: string]: UserProgress };
}

/** Ro'yxatdagi yozuv: foydalanuvchi va uning paroli */
type StoredUser = User & { password: string };

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => boolean;
  register: (name: string, email: string, phone: string, password: string) => boolean;
  logout: () => void;
  enrollCourse: (courseId: string) => void;
  updateProgress: (courseId: string, lessonId: string, testScore?: number) => void;
  issueCertificate: (courseId: string) => void;
  checkEmailExists: (email: string) => boolean;
  resetPassword: (email: string, newPassword: string) => boolean;
}

const SESSION_KEY = 'lms_user';
const USERS_KEY = 'lms_users';

const read = <T,>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback; // yozuv buzilgan bo'lsa ham sayt ochiladi
  }
};
const readUsers = () => read<StoredUser[]>(USERS_KEY, []);
const writeUsers = (users: StoredUser[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

const emptyProgress = (courseId: string): UserProgress => ({
  courseId,
  completedLessons: [],
  testScores: {},
  certificateIssued: false,
});

/** Sessiyani ham, ro'yxatdagi yozuvni ham birga yangilaydi. Parol o'zgarmaydi. */
const persist = (user: User) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  writeUsers(readUsers().map((u) => (u.id === user.id ? { ...u, ...user } : u)));
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Darhol o'qiladi: sahifa yangilanganda foydalanuvchi login sahifasiga otilib ketmaydi
  const [user, setUser] = useState<User | null>(() => read<User | null>(SESSION_KEY, null));
  // Ketma-ket chaqirilgan o'zgarishlar bir-birini o'chirib yubormasligi uchun eng so'nggi holat
  const current = useRef(user);

  const save = (next: User) => {
    current.current = next;
    setUser(next);
    persist(next);
  };

  // Oldin faqat sessiyada qolib ketgan natijalarni ro'yxatga ham ko'chiradi
  useEffect(() => {
    if (current.current) persist(current.current);
  }, []);

  const startSession = ({ password: _, ...account }: StoredUser) => save(account);

  const login = (email: string, password: string): boolean => {
    const found = readUsers().find((u) => u.email === email && u.password === password);
    if (!found) return false;
    startSession(found);
    return true;
  };

  const register = (name: string, email: string, phone: string, password: string): boolean => {
    const users = readUsers();
    if (users.some((u) => u.email === email)) return false;

    const account: StoredUser = { id: Date.now().toString(), name, email, phone, password, enrolledCourses: [], progress: {} };
    writeUsers([...users, account]);
    startSession(account);
    return true;
  };

  const logout = () => {
    current.current = null;
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  };

  const enrollCourse = (courseId: string) => {
    const now = current.current;
    if (!now) return;
    save({
      ...now,
      enrolledCourses: now.enrolledCourses.includes(courseId) ? now.enrolledCourses : [...now.enrolledCourses, courseId],
      // Kursga qayta yozilsa, oldingi natijalar saqlanib qoladi
      progress: { ...now.progress, [courseId]: now.progress[courseId] ?? emptyProgress(courseId) },
    });
  };

  const updateProgress = (courseId: string, lessonId: string, testScore?: number) => {
    const now = current.current;
    if (!now) return;
    const old = now.progress[courseId] ?? emptyProgress(courseId);
    save({
      ...now,
      progress: {
        ...now.progress,
        [courseId]: {
          ...old,
          completedLessons: old.completedLessons.includes(lessonId) ? old.completedLessons : [...old.completedLessons, lessonId],
          testScores: testScore !== undefined ? { ...old.testScores, [lessonId]: testScore } : old.testScores,
        },
      },
    });
  };

  const issueCertificate = (courseId: string) => {
    const now = current.current;
    if (!now) return;
    save({
      ...now,
      progress: { ...now.progress, [courseId]: { ...(now.progress[courseId] ?? emptyProgress(courseId)), certificateIssued: true } },
    });
  };

  // Parolni tiklash uchun: email ro'yxatda bor-yo'qligini tekshiradi
  const checkEmailExists = (email: string): boolean => readUsers().some((u) => u.email === email);

  // Email topilsa, o'sha foydalanuvchining parolini yangilaydi
  const resetPassword = (email: string, newPassword: string): boolean => {
    if (!checkEmailExists(email)) return false;
    writeUsers(readUsers().map((u) => (u.email === email ? { ...u, password: newPassword } : u)));
    return true;
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, enrollCourse, updateProgress, issueCertificate, checkEmailExists, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
