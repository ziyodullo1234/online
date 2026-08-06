import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { mockCourses } from '../data/mockData';
import {
  Code,
  FileSpreadsheet,
  Languages,
  ArrowRight,
  TrendingUp,
  Users,
  Award,
  Star,
  PlayCircle,
  ChevronRight,
  BookOpen,
  Zap,
  Globe,
  CheckCircle,
  Clock,
  Sparkles,
  Rocket,
  Target,
  Send,
  Youtube,
  X,
  GraduationCap,
  Briefcase,
  Building2,
  ChevronDown
} from 'lucide-react';

export function Home() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [mounted, setMounted] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const categories = [
    { id: 'all', name: 'Barchasi', icon: BookOpen, accent: '#6366F1', desc: 'Barcha kurslar', gradient: 'from-indigo-500 to-purple-500' },
    { id: 'IT', name: 'IT & Kod', icon: Code, accent: '#0EA5E9', desc: 'Dasturlash va texnologiya', gradient: 'from-blue-500 to-cyan-400' },
    { id: 'Excel', name: 'Excel', icon: FileSpreadsheet, accent: '#10B981', desc: "Ma'lumotlar tahlili", gradient: 'from-emerald-500 to-teal-400' },
    { id: 'English', name: 'Ingliz tili', icon: Languages, accent: '#F59E0B', desc: 'Xalqaro muloqot tili', gradient: 'from-amber-500 to-orange-400' },
  ];

  const filteredCourses = selectedCategory === 'all'
    ? mockCourses
    : mockCourses.filter(c => c.category === selectedCategory);

  const featuredCourses = mockCourses.filter(c => c.isFeatured);

  const stats = [
    { value: 5000, suffix: '+', label: "O'quvchilar", icon: Users, color: '#6366F1' },
    { value: 50, suffix: '+', label: 'Kurslar', icon: Award, color: '#0EA5E9' },
    { value: 95, suffix: '%', label: 'Qoniqish darajasi', icon: TrendingUp, color: '#10B981' },
  ];

  const benefits = [
    { icon: Clock, text: 'Istalgan vaqt, istalgan joydan' },
    { icon: Award, text: 'Sertifikat va diplom' },
    { icon: Users, text: 'Jonli mentor yordami' },
    { icon: Rocket, text: "Amaliy loyihalar bilan o'rganish" },
  ];

  const getCategoryColor = (category: string) => {
    switch(category) {
      case 'IT': return 'bg-blue-500/10 text-blue-600';
      case 'Excel': return 'bg-emerald-500/10 text-emerald-600';
      case 'English': return 'bg-amber-500/10 text-amber-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const getLevelName = (level: string) => {
    switch(level) {
      case 'beginner': return 'Boshlang\'ich';
      case 'intermediate': return 'O\'rta';
      case 'pro': return 'Professional';
      default: return level;
    }
  };

  const getLevelBadge = (level: string) => {
    switch(level) {
      case 'beginner': return 'bg-emerald-500/10 text-emerald-600';
      case 'intermediate': return 'bg-blue-500/10 text-blue-600';
      case 'pro': return 'bg-purple-500/10 text-purple-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const handleTelegramClick = (url: string) => {
    window.open(url, '_blank');
  };

  const openModal = (course: any) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
    document.body.style.overflow = 'auto';
  };

  // Modal Component
  const CourseModal = () => {
    if (!selectedCourse) return null;

    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        onClick={closeModal}
      >
        <div 
          className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="relative h-48 md:h-64 overflow-hidden rounded-t-3xl">
            <img
              src={selectedCourse.image}
              alt={selectedCourse.titleUz}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-full text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <div className="flex flex-wrap gap-2 mb-2">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getCategoryColor(selectedCourse.category)}`}>
                  {selectedCourse.category}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getLevelBadge(selectedCourse.level)}`}>
                  {getLevelName(selectedCourse.level)}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">
                {selectedCourse.titleUz}
              </h2>
            </div>
          </div>

          {/* Modal Content */}
          <div className="p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Target className="w-5 h-5 text-indigo-600" />
                    Nimani o'rganasiz?
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedCourse.whatWillLearn?.map((item: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-600">
                        <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl p-5 border border-indigo-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <Rocket className="w-5 h-5 text-indigo-600" />
                    Kursni tugatgandan so'ng
                  </h3>
                  <p className="text-gray-700 text-sm leading-relaxed">{selectedCourse.outcome}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 text-sm">Narxi</span>
                      {selectedCourse.price === 0 ? (
                        <span className="text-2xl font-bold text-emerald-600">Bepul</span>
                      ) : (
                        <span className="text-2xl font-bold text-gray-900">
                          {selectedCourse.price.toLocaleString()} so'm
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Davomiyligi</span>
                      <span className="font-medium text-gray-900">{selectedCourse.duration}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">O'quvchilar</span>
                      <span className="font-medium text-gray-900">{selectedCourse.students.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Reyting</span>
                      <span className="font-medium text-gray-900 flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        {selectedCourse.rating}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    {selectedCourse.telegramUrl ? (
                      <button
                        onClick={() => handleTelegramClick(selectedCourse.telegramUrl)}
                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        Telegram kanalga o'tish
                      </button>
                    ) : selectedCourse.playlistUrl ? (
                      <button
                        onClick={() => window.open(selectedCourse.playlistUrl, '_blank')}
                        className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                      >
                        <Youtube className="w-4 h-4" />
                        YouTube da ko'rish
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header />

      {/* Hero Section - Glassmorphism Style */}
      <section className="relative overflow-hidden min-h-[90vh] flex items-center" ref={heroRef}>
        {/* Animated Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#5B21B6]">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-20" />
          
          {/* Floating Orbs */}
          <div className="absolute top-20 right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-float-delayed" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            {/* Left Content */}
            <div className="flex-1 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2 mb-6 animate-fade-in-up">
                <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
                <span className="text-white/90 text-sm font-medium">O'zbekistoning №1 online ta'lim platformasi</span>
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6 animate-fade-in-up animation-delay-200">
                Kelajagingizni
                <span className="block bg-gradient-to-r from-yellow-300 via-orange-300 to-pink-300 text-transparent bg-clip-text">
                  biz bilan quring
                </span>
              </h1>

              <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto lg:mx-0 mb-8 animate-fade-in-up animation-delay-400">
                Professional IT, Excel va ingliz tili kurslarimiz bilan yangi ko'nikmalar o'rganing.
                5,000+ o'quvchi allaqachon boshlagan — siz ham qo'shiling.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-in-up animation-delay-600">
                <Link to="/courses">
                  <button className="group w-full sm:w-auto px-8 py-4 bg-white text-indigo-600 rounded-2xl font-bold text-lg shadow-2xl shadow-indigo-500/30 hover:shadow-2xl hover:shadow-indigo-500/50 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2">
                    Kurslarni ko'rish
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </Link>
                <Link to="/register">
                  <button className="w-full sm:w-auto px-8 py-4 bg-white/10 backdrop-blur-xl border border-white/20 text-white rounded-2xl font-bold text-lg hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2">
                    <PlayCircle className="w-5 h-5" />
                    Bepul boshlash
                  </button>
                </Link>
              </div>

              {/* Benefits */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10 animate-fade-in-up animation-delay-800">
                {benefits.map((benefit, idx) => {
                  const Icon = benefit.icon;
                  return (
                    <div key={idx} className="flex items-center gap-2 text-white/80 text-sm">
                      <div className="p-2 bg-white/10 backdrop-blur-sm rounded-xl">
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <span className="leading-tight">{benefit.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Visual - Glass Card */}
            <div className="flex-1 w-full max-w-md lg:max-w-lg mx-auto lg:mx-0 animate-fade-in-up animation-delay-400">
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-3xl blur-xl opacity-30 animate-pulse" />
                <div className="relative bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-6 shadow-2xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
                      <Code className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-xl">React.js Kursi</h3>
                      <p className="text-white/60 text-sm">12 ta dars • 4 soat</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-white/70 mb-1.5">
                      <span>Jarayon</span>
                      <span className="font-semibold text-white">72%</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full w-[72%] bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full animate-pulse" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {['useState', 'useEffect', 'Props', 'API'].map(tag => (
                      <span key={tag} className="px-3 py-1.5 bg-white/10 backdrop-blur-sm text-white/80 text-xs rounded-xl font-medium border border-white/5">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-4 mt-6 pt-4 border-t border-white/10">
                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5">
                      <Users className="w-4 h-4 text-white/60" />
                      <span className="text-white font-semibold text-sm">+24</span>
                      <span className="text-white/60 text-xs">bugun</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-white font-semibold text-sm">4.9</span>
                      <span className="text-white/60 text-xs">/ 5.0</span>
                    </div>
                  </div>

                  {/* Scroll indicator */}
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
                    <ChevronDown className="w-6 h-6 text-white/30 animate-bounce" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wave bottom */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" preserveAspectRatio="none" style={{ width: '100%', height: 50 }}>
            <path d="M0 60V30C180 0 360 0 540 20C720 40 900 60 1080 50C1260 40 1380 20 1440 10V60H0Z" fill="#F8FAFC" />
          </svg>
        </div>
      </section>

      {/* Categories Section - Modern Glass Style */}
      <section className="py-16 md:py-20 bg-[#F8FAFC]">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-flex items-center gap-2 bg-indigo-500/10 text-indigo-600 px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <Target className="w-4 h-4" />
              Yo'nalishlar
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4">
              O'zingizga mos <span className="text-indigo-600">yo'nalishni</span> tanlang
            </h2>
            <p className="text-gray-500 text-lg">
              Qiziqishingizga mos kurslarni toping va yangi bilimlarni o'zlashtiring
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {categories.map(cat => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`group relative p-6 rounded-2xl transition-all duration-300 ${
                    isActive
                      ? `bg-gradient-to-br ${cat.gradient} text-white shadow-2xl shadow-indigo-500/20 scale-105`
                      : 'bg-white hover:shadow-xl hover:shadow-indigo-100/50 hover:-translate-y-1 border border-gray-200'
                  }`}
                >
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                    isActive ? 'bg-white/20' : 'bg-gray-50 group-hover:bg-indigo-50'
                  }`}>
                    <Icon className={`w-7 h-7 ${isActive ? 'text-white' : 'text-gray-600 group-hover:text-indigo-600'}`} />
                  </div>
                  <h3 className={`font-bold text-lg ${isActive ? 'text-white' : 'text-gray-900'}`}>
                    {cat.name}
                  </h3>
                  <p className={`text-sm mt-1 ${isActive ? 'text-white/80' : 'text-gray-500'}`}>
                    {cat.desc}
                  </p>
                  {isActive && (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle className="w-4 h-4 text-indigo-600" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Courses Section - Premium Cards */}
      <section className="py-16 md:py-20 bg-gradient-to-b from-[#F8FAFC] to-white">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-2 bg-blue-500/10 text-blue-600 px-4 py-2 rounded-full text-sm font-semibold mb-3">
                <BookOpen className="w-4 h-4" />
                Kurslar
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900">
                {selectedCategory === 'all' ? 'Mashhur kurslar' : `${categories.find(c => c.id === selectedCategory)?.name} kurslari`}
              </h2>
            </div>
            <Link to="/courses" className="hidden md:flex items-center gap-2 text-indigo-600 font-semibold hover:gap-3 transition-all group">
              Barchasini ko'rish
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {(selectedCategory === 'all' ? featuredCourses : filteredCourses).map((course, idx) => (
              <div
                key={course.id}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-2xl hover:shadow-gray-200/50 hover:-translate-y-2 transition-all duration-500"
                style={{
                  animation: mounted ? `fadeInUp 0.6s ease forwards ${idx * 0.08}s` : 'none',
                  opacity: 0,
                }}
              >
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={course.image}
                    alt={course.titleUz}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-sm ${getCategoryColor(course.category)} bg-white/90`}>
                      {course.category}
                    </span>
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-sm ${getLevelBadge(course.level)} bg-white/90`}>
                      {getLevelName(course.level)}
                    </span>
                  </div>
                  
                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500">
                    <div className="text-center px-6 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                      {course.telegramUrl ? (
                        <>
                          <div className="bg-emerald-500 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 mx-auto mb-3 shadow-lg shadow-emerald-500/30">
                            <Send className="w-4 h-4" />
                            Telegram kanal
                          </div>
                          <p className="text-white/80 text-sm">Kursga obuna bo'ling</p>
                        </>
                      ) : course.playlistUrl ? (
                        <>
                          <div className="bg-red-600 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 mx-auto mb-3 shadow-lg shadow-red-500/30">
                            <Youtube className="w-4 h-4" />
                            YouTube pleylist
                          </div>
                          <p className="text-white/80 text-sm">Darslarni tomosha qiling</p>
                        </>
                      ) : (
                        <>
                          <div className="bg-amber-500 text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 mx-auto mb-3 shadow-lg shadow-amber-500/30">
                            <Clock className="w-4 h-4" />
                            Tez orada
                          </div>
                          <p className="text-white/80 text-sm">Darslar tayyorlanmoqda</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="font-bold text-lg md:text-xl text-gray-900 mb-2 line-clamp-1">
                    {course.titleUz}
                  </h3>
                  <p className="text-gray-500 text-sm line-clamp-2 mb-3">
                    {course.descriptionUz}
                  </p>

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      {course.rating}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {course.students.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {course.duration}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                    <div>
                      {course.price === 0 ? (
                        <span className="font-bold text-xl text-emerald-600">Bepul</span>
                      ) : (
                        <span className="font-bold text-xl text-gray-900">
                          {course.price.toLocaleString()} so'm
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => openModal(course)}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-all"
                      >
                        Batafsil
                      </button>
                      
                      {course.telegramUrl ? (
                        <button
                          onClick={() => handleTelegramClick(course.telegramUrl!)}
                          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                        >
                          <Send className="w-4 h-4" />
                          <span className="hidden xs:inline">Qo'shilish</span>
                        </button>
                      ) : course.playlistUrl ? (
                        <button
                          onClick={() => window.open(course.playlistUrl, '_blank')}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shadow-lg shadow-red-500/20"
                        >
                          <Youtube className="w-4 h-4" />
                          <span className="hidden xs:inline">Ko'rish</span>
                        </button>
                      ) : (
                        <button
                          disabled
                          className="px-4 py-2 bg-gray-100 text-gray-400 rounded-xl text-sm font-semibold cursor-not-allowed"
                        >
                          Tez orada
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-8 md:hidden">
            <Link to="/courses" className="inline-flex items-center gap-2 text-indigo-600 font-semibold hover:gap-3 transition-all group">
              Barchasini ko'rish
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section - Premium */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#5B21B6] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-400 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold mb-4">
              <TrendingUp className="w-4 h-4" />
              Statistikalar
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold mb-4">
              Raqamlar bizni tasdiqlaydi
            </h2>
            <p className="text-white/80 text-lg">
              Minglab o'quvchilar va o'qituvchilarning ishonchi
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 text-center hover:bg-white/20 transition-all duration-500 group"
                  style={{
                    animation: mounted ? `fadeInUp 0.6s ease forwards ${idx * 0.1}s` : 'none',
                    opacity: 0,
                  }}
                >
                  <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-4xl md:text-5xl font-extrabold mb-2 bg-gradient-to-r from-white to-white/80 text-transparent bg-clip-text">
                    {stat.value.toLocaleString()}{stat.suffix}
                  </div>
                  <div className="text-white/80 text-lg">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section - Premium */}
      <section className="py-16 md:py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-3xl p-8 md:p-12 lg:p-16 text-center border border-indigo-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-200/20 rounded-full blur-3xl" />
            
            <div className="relative">
              <div className="inline-flex items-center gap-2 bg-indigo-600/10 text-indigo-700 px-4 py-2 rounded-full text-sm font-semibold mb-4">
                <Zap className="w-4 h-4" />
                Bugun boshlang
              </div>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4">
                Karyerangizni <span className="text-indigo-600">keyingi bosqichga</span> olib chiqing
              </h2>
              <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
                Birinchi darsni bepul ko'ring. Ro'yxatdan o'tish 30 soniya oladi.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register">
                  <button className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-bold text-lg shadow-2xl shadow-indigo-500/30 hover:shadow-2xl hover:shadow-indigo-500/50 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2">
                    Bepul boshlash
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </Link>
                <Link to="/courses">
                  <button className="w-full sm:w-auto px-8 py-4 bg-white text-gray-700 rounded-2xl font-bold text-lg border-2 border-gray-200 hover:border-indigo-300 hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2">
                    <Globe className="w-5 h-5 text-indigo-600" />
                    Kurslarni ko'rish
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Course Modal */}
      {isModalOpen && <CourseModal />}

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }

        @keyframes scale-up {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        .animate-fade-in-up {
          opacity: 0;
          animation: fadeInUp 0.8s ease forwards;
        }

        .animation-delay-200 { animation-delay: 0.2s; }
        .animation-delay-400 { animation-delay: 0.4s; }
        .animation-delay-600 { animation-delay: 0.6s; }
        .animation-delay-800 { animation-delay: 0.8s; }

        .animate-float {
          animation: float 6s ease-in-out infinite;
        }

        .animate-float-delayed {
          animation: float 6s ease-in-out infinite 3s;
        }

        .animate-scale-up {
          animation: scale-up 0.3s ease-out;
        }

        .line-clamp-1 {
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        @media (min-width: 480px) {
          .xs\\:inline {
            display: inline;
          }
        }
      `}</style>
    </div>
  );
}