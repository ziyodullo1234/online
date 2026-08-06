import { useNavigate, Link } from 'react-router';
import { useState, useRef, useEffect } from 'react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { mockCourses } from '../data/mockData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Button } from '../components/ui/button';
import { 
  User, Mail, Phone, BookOpen, Award, Camera, Calendar, 
  LogOut, ChevronRight, UploadCloud, Clock, X, 
  GraduationCap, CircleCheck, TrendingUp, Sparkles
} from 'lucide-react';
import { Badge } from '../components/ui/badge';

const AVATAR_OPTIONS = [
  'https://ui-avatars.com/api/?background=1e293b&color=fff&bold=true&size=128&name=User',
  'https://ui-avatars.com/api/?background=334155&color=fff&bold=true&size=128&name=Student',
  'https://ui-avatars.com/api/?background=475569&color=fff&bold=true&size=128&name=Learner',
  'https://ui-avatars.com/api/?background=64748b&color=fff&bold=true&size=128&name=Member',
];

export function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);
  const [avatar, setAvatar] = useState<string>(() => {
    const savedAvatar = localStorage.getItem('userAvatar');
    return savedAvatar || AVATAR_OPTIONS[0];
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (avatar) {
      localStorage.setItem('userAvatar', avatar);
    }
  }, [avatar]);

  if (!user) {
    navigate('/login');
    return null;
  }

  const enrolledCourses = mockCourses.filter(c =>
    user.enrolledCourses.includes(c.id) && c.lessons && c.lessons.length > 0
  );

  const comingSoonCourses = mockCourses.filter(c =>
    user.enrolledCourses.includes(c.id) && (!c.lessons || c.lessons.length === 0)
  );

  const getProgressPercentage = (courseId: string) => {
    const progress = user.progress[courseId];
    if (!progress) return 0;
    const course = mockCourses.find(c => c.id === courseId);
    if (!course || !course.lessons) return 0;
    return Math.round((progress.completedLessons.length / course.lessons.length) * 100);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
        setShowAvatarOptions(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const totalCourses = enrolledCourses.length + comingSoonCourses.length;
  const completedCourses = enrolledCourses.filter(c => getProgressPercentage(c.id) === 100).length;
  const totalLessons = enrolledCourses.reduce((acc, c) => acc + (c.lessons?.length || 0), 0);
  const completedLessons = Object.values(user.progress || {}).reduce((acc, p) => acc + (p.completedLessons?.length || 0), 0);
  const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
        {/* Page Header */}
        <div className="mb-10 lg:mb-12">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight">
              Profil
            </h1>
            <span className="text-xs font-medium text-[#64748b] bg-white px-3 py-1 rounded-full border border-[#e2e8f0]">
              {user.name}
            </span>
          </div>
          <p className="text-[#64748b] text-sm">
            O'quv jarayoningiz va shaxsiy ma'lumotlaringiz
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Profile Card - Left */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-[#e8ecf1] overflow-hidden transition-all duration-300 hover:border-[#d0d5dd]">
              {/* Cover */}
              <div className="h-28 bg-gradient-to-r from-[#0f172a] to-[#1e293b] relative">
                <div className="absolute inset-0 opacity-5" style={{
                  backgroundImage: `radial-gradient(circle at 20% 30%, #ffffff 0%, transparent 40%), 
                                   radial-gradient(circle at 80% 70%, #ffffff 0%, transparent 35%)`
                }} />
              </div>

              <div className="px-5 pb-6">
                {/* Avatar */}
                <div className="relative -mt-14 mb-4">
                  <div className="relative group inline-block">
                    <img
                      src={avatar}
                      alt={user.name}
                      className="w-20 h-20 rounded-full border-4 border-white shadow-sm object-cover cursor-pointer transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-md"
                      onClick={() => setShowAvatarOptions(!showAvatarOptions)}
                    />
                    <button
                      onClick={() => setShowAvatarOptions(!showAvatarOptions)}
                      className="absolute bottom-0 right-0 bg-[#0f172a] hover:bg-[#1e293b] rounded-full p-1.5 border-2 border-white transition-all duration-200 hover:scale-105"
                    >
                      <Camera className="w-3 h-3 text-white" />
                    </button>
                  </div>

                  {/* Avatar Options */}
                  {showAvatarOptions && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 bg-white rounded-xl shadow-xl border border-[#e2e8f0] p-4 z-20 w-64 sm:w-72 animate-in fade-in zoom-in duration-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-[#0f172a]">Rasmni o'zgartirish</span>
                        <button 
                          onClick={() => setShowAvatarOptions(false)}
                          className="text-[#94a3b8] hover:text-[#0f172a] transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2 mb-3">
                        {AVATAR_OPTIONS.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => { setAvatar(opt); setShowAvatarOptions(false); }}
                            className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${
                              avatar === opt ? 'border-[#0f172a] shadow-sm' : 'border-transparent hover:border-[#cbd5e1]'
                            }`}
                          >
                            <img src={opt} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full text-sm text-[#64748b] hover:text-[#0f172a] border border-dashed border-[#cbd5e1] rounded-lg py-2 transition-all hover:border-[#0f172a] hover:bg-[#f8fafc]"
                      >
                        <UploadCloud className="w-4 h-4 inline mr-1.5" />
                        Yuklash
                      </button>
                    </div>
                  )}
                </div>

                {/* User Info */}
                <h2 className="text-lg font-bold text-[#0f172a]">
                  {user.name}
                </h2>
                <p className="text-sm text-[#64748b] mb-4">
                  {user.email}
                </p>

                <div className="space-y-2 border-t border-[#f1f5f9] pt-4">
                  <div className="flex items-center gap-3 text-[#475569] px-2 py-1.5 rounded-lg hover:bg-[#f8fafc] transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-[#f1f5f9] flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4 text-[#475569]" />
                    </div>
                    <span className="text-sm">{user.phone || '+998 90 123 45 67'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[#475569] px-2 py-1.5 rounded-lg hover:bg-[#f8fafc] transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-[#f1f5f9] flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-4 h-4 text-[#475569]" />
                    </div>
                    <span className="text-sm">2024 yildan beri</span>
                  </div>
                  <div className="flex items-center gap-3 text-[#475569] px-2 py-1.5 rounded-lg hover:bg-[#f8fafc] transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-[#f1f5f9] flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4 text-[#475569]" />
                    </div>
                    <span className="text-sm">{totalCourses} ta kurs</span>
                  </div>
                </div>

                <button
                  onClick={() => logout()}
                  className="w-full mt-6 text-sm text-[#ef4444] hover:text-[#dc2626] hover:bg-[#fef2f2] rounded-lg py-2.5 transition-all font-medium"
                >
                  <LogOut className="w-4 h-4 inline mr-2" />
                  Chiqish
                </button>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 mt-6">
              {[
                { label: 'Kurslar', value: totalCourses, icon: BookOpen },
                { label: 'Tugallangan', value: completedCourses, icon: Award },
                { label: 'Darslar', value: completedLessons, icon: GraduationCap },
                { label: 'Progress', value: `${overallProgress}%`, icon: TrendingUp },
              ].map((stat, idx) => (
                <div 
                  key={idx}
                  className="bg-white rounded-xl border border-[#e8ecf1] p-4 text-center transition-all duration-300 hover:border-[#d0d5dd] hover:shadow-sm"
                >
                  <div className="text-xl font-bold text-[#0f172a]">{stat.value}</div>
                  <div className="text-[10px] text-[#64748b] mt-0.5 tracking-wide">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Courses - Right */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-[#e8ecf1] overflow-hidden transition-all duration-300 hover:border-[#d0d5dd]">
              <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-[#f1f5f9]">
                <h3 className="text-base font-semibold text-[#0f172a] flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#f1f5f9] flex items-center justify-center">
                    <GraduationCap className="w-4 h-4 text-[#0f172a]" />
                  </span>
                  Kurslarim
                  <span className="text-xs font-normal text-[#64748b] ml-1">
                    ({totalCourses})
                  </span>
                </h3>
              </div>

              <div className="p-5 sm:p-7">
                {enrolledCourses.length === 0 && comingSoonCourses.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 rounded-full bg-[#f1f5f9] flex items-center justify-center mx-auto mb-4">
                      <BookOpen className="w-8 h-8 text-[#94a3b8]" />
                    </div>
                    <h4 className="text-base font-medium text-[#0f172a] mb-1">Kurslar topilmadi</h4>
                    <p className="text-sm text-[#64748b] mb-5">Hali birorta kursga yozilmagansiz</p>
                    <Link to="/courses">
                      <button className="text-sm bg-[#0f172a] text-white px-6 py-2 rounded-lg hover:bg-[#1e293b] transition-all hover:shadow-sm">
                        Kurslarni ko'rish
                      </button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-7">
                    {/* Active Courses */}
                    {enrolledCourses.length > 0 && (
                      <div>
                        <h4 className="text-xs font-medium text-[#64748b] uppercase tracking-wider mb-3.5 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Faol kurslar ({enrolledCourses.length})
                        </h4>
                        <div className="space-y-3.5">
                          {enrolledCourses.map((course) => {
                            const progress = getProgressPercentage(course.id);
                            const completedCount = user.progress[course.id]?.completedLessons.length || 0;
                            const hasCertificate = user.progress[course.id]?.certificateIssued;

                            return (
                              <div 
                                key={course.id}
                                className="border border-[#e8ecf1] rounded-xl p-4 transition-all duration-300 hover:border-[#cbd5e1] hover:shadow-sm"
                              >
                                <div className="flex flex-col sm:flex-row gap-4">
                                  <div className="relative w-full sm:w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-[#f1f5f9]">
                                    <img
                                      src={course.image}
                                      alt={course.titleUz}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?background=0f172a&color=fff&size=96&name=${course.titleUz.charAt(0)}`;
                                      }}
                                    />
                                    {progress === 100 && (
                                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px]">
                                        <CircleCheck className="w-8 h-8 text-white" />
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
                                      <div>
                                        <h5 className="font-semibold text-[#0f172a] truncate text-sm">
                                          {course.titleUz}
                                        </h5>
                                        <p className="text-xs text-[#64748b]">{course.instructor}</p>
                                      </div>
                                      {hasCertificate && (
                                        <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full flex items-center gap-1 flex-shrink-0 border border-emerald-100">
                                          <Award className="w-3 h-3" />
                                          Sertifikat
                                        </span>
                                      )}
                                    </div>

                                    <div className="mt-3">
                                      <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="text-[#64748b]">Progress</span>
                                        <span className="font-medium text-[#0f172a]">{progress}%</span>
                                      </div>
                                      <div className="w-full h-1.5 bg-[#f1f5f9] rounded-full overflow-hidden">
                                        <div 
                                          className="h-full bg-[#0f172a] rounded-full transition-all duration-500"
                                          style={{ width: `${progress}%` }}
                                        />
                                      </div>
                                      <div className="text-[10px] text-[#94a3b8] mt-1.5">
                                        {completedCount} / {course.lessons?.length || 0} dars
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mt-3">
                                      <button
                                        disabled
                                        className={`text-xs px-4 py-1.5 rounded-lg transition-all ${
                                          progress === 100
                                            ? 'bg-[#f1f5f9] text-[#94a3b8] cursor-not-allowed'
                                            : 'bg-[#0f172a] text-white hover:bg-[#1e293b]'
                                        }`}
                                      >
                                        {progress === 100 ? 'Takrorlash' : 'Davom etish'}
                                      </button>
                                      {hasCertificate && (
                                        <button
                                          disabled
                                          className="text-xs border border-[#e2e8f0] px-4 py-1.5 rounded-lg text-[#64748b] cursor-not-allowed hover:border-[#cbd5e1] transition-all"
                                        >
                                          Sertifikat
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Coming Soon */}
                    {comingSoonCourses.length > 0 && (
                      <div>
                        <h4 className="text-xs font-medium text-[#64748b] uppercase tracking-wider mb-3.5 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          Tez orada ({comingSoonCourses.length})
                        </h4>
                        <div className="space-y-3.5">
                          {comingSoonCourses.map((course) => (
                            <div 
                              key={course.id}
                              className="border border-[#e8ecf1] rounded-xl p-4 opacity-75 transition-all duration-300 hover:opacity-100 hover:border-[#cbd5e1]"
                            >
                              <div className="flex flex-col sm:flex-row gap-4">
                                <div className="relative w-full sm:w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-[#f1f5f9]">
                                  <img
                                    src={course.image}
                                    alt={course.titleUz}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?background=475569&color=fff&size=96&name=${course.titleUz.charAt(0)}`;
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-[1px]">
                                    <span className="text-[10px] font-medium text-white bg-black/60 px-2.5 py-1 rounded-full">
                                      <Clock className="w-3 h-3 inline mr-1" />
                                      Tez orada
                                    </span>
                                  </div>
                                </div>

                                <div className="flex-1 min-w-0">
                                  <h5 className="font-semibold text-[#0f172a] truncate text-sm">
                                    {course.titleUz}
                                  </h5>
                                  <p className="text-xs text-[#64748b]">{course.instructor}</p>
                                  <p className="text-xs text-[#94a3b8] mt-2">
                                    Darslar tayyorlanmoqda
                                  </p>
                                  <button
                                    disabled
                                    className="mt-3 text-xs bg-[#f1f5f9] text-[#94a3b8] px-4 py-1.5 rounded-lg cursor-not-allowed transition-all"
                                  >
                                    <Clock className="w-3.5 h-3.5 inline mr-1.5" />
                                    Kuting
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}