import { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { mockCourses } from '../data/mockData';
import { Card, CardContent } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { Button } from '../components/ui/button';
import {
  Search, Filter, X, BookOpen, Code, FileSpreadsheet,
  Languages, Grid, List, Clock, Star, Users, Youtube,
  ChevronDown, SlidersHorizontal, AlertCircle, PlayCircle,
  GraduationCap, Target, CheckCircle2, ArrowRight, ExternalLink
} from 'lucide-react';

export function Courses() {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(300000);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [mounted, setMounted] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleImageError = (courseId: string) => {
    setImageErrors(prev => ({ ...prev, [courseId]: true }));
  };

  const getCategoryIcon = (category: string) => {
    switch(category) {
      case 'IT': return <Code className="w-4 h-4" />;
      case 'Excel': return <FileSpreadsheet className="w-4 h-4" />;
      case 'English': return <Languages className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch(category) {
      case 'IT': return 'bg-blue-100 text-blue-700';
      case 'Excel': return 'bg-green-100 text-green-700';
      case 'English': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const filteredCourses = mockCourses.filter(course => {
    if (categoryFilter !== 'all' && course.category !== categoryFilter) return false;
    if (levelFilter !== 'all' && course.level !== levelFilter) return false;
    if (course.price > maxPrice) return false;
    if (searchQuery && !course.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !course.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const clearFilters = () => {
    setCategoryFilter('all');
    setLevelFilter('all');
    setMaxPrice(300000);
    setSearchQuery('');
    setMobileFiltersOpen(false);
  };

  const hasActiveFilters = categoryFilter !== 'all' || levelFilter !== 'all' || maxPrice !== 300000 || searchQuery !== '';

  const categories = [
    { id: 'all', name: 'Barchasi', icon: BookOpen, count: mockCourses.length },
    { id: 'IT', name: 'IT Kurslar', icon: Code, count: mockCourses.filter(c => c.category === 'IT').length },
    { id: 'English', name: 'Ingliz tili', icon: Languages, count: mockCourses.filter(c => c.category === 'English').length },
  ];

  const levels = [
    { id: 'all', name: 'Barcha darajalar' },
    { id: 'beginner', name: 'Boshlang\'ich' },
    { id: 'intermediate', name: 'O\'rta' },
    { id: 'pro', name: 'Professional' },
  ];

  const getLevelBadge = (level: string) => {
    switch(level) {
      case 'beginner': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-blue-100 text-blue-700';
      case 'pro': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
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

  const getFallbackColor = (id: string) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-green-500 to-green-600',
      'from-purple-500 to-purple-600',
      'from-red-500 to-red-600',
      'from-yellow-500 to-yellow-600',
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600',
      'from-teal-500 to-teal-600',
    ];
    const index = parseInt(id) % colors.length;
    return colors[index];
  };

  const openYouTubePlaylist = (course: any) => {
    if (course.playlistUrl) {
      window.open(course.playlistUrl, '_blank');
    }
  };

  const openCourseDetails = (course: any) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeCourseDetails = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
    document.body.style.overflow = 'auto';
  };

  // Course Detail Modal
  const CourseDetailModal = () => {
    if (!selectedCourse) return null;

    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={closeCourseDetails}
      >
        <div 
          className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scale-up shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header with Image */}
          <div className="relative h-56 md:h-72">
            {!imageErrors[selectedCourse.id] ? (
              <img
                src={selectedCourse.image}
                alt={selectedCourse.titleUz}
                className="w-full h-full object-cover rounded-t-2xl"
                onError={() => handleImageError(selectedCourse.id)}
              />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${getFallbackColor(selectedCourse.id)} flex items-center justify-center rounded-t-2xl`}>
                <BookOpen className="w-16 h-16 text-white/50" />
              </div>
            )}
            <button
              onClick={closeCourseDetails}
              className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <h2 className="text-2xl md:text-3xl font-bold text-white">{selectedCourse.titleUz}</h2>
              <div className="flex items-center gap-3 mt-2">
                <span className={`text-xs font-medium px-3 py-1 rounded-full ${getCategoryColor(selectedCourse.category)}`}>
                  {selectedCourse.category}
                </span>
                <span className={`text-xs font-medium px-3 py-1 rounded-full ${getLevelBadge(selectedCourse.level)}`}>
                  {getLevelName(selectedCourse.level)}
                </span>
              </div>
            </div>
          </div>

          {/* Modal Content */}
          <div className="p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="md:col-span-2 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Kurs haqida</h3>
                  <p className="text-gray-600 leading-relaxed">{selectedCourse.descriptionUz}</p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Nimani o'rganasiz?</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedCourse.whatWillLearn?.map((item: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-600">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Natija</h3>
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-100">
                    <div className="flex items-start gap-3">
                      <Target className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
                      <p className="text-gray-700 text-sm leading-relaxed">{selectedCourse.outcome}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-500">Narxi</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {selectedCourse.price.toLocaleString()} so'm
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">Davomiyligi</span>
                      <span className="font-medium text-gray-900">{selectedCourse.duration}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">O'quvchilar</span>
                      <span className="font-medium text-gray-900">{selectedCourse.students.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">Reyting</span>
                      <span className="font-medium text-gray-900 flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        {selectedCourse.rating}
                      </span>
                    </div>
                  </div>

                  <Button
                    onClick={() => openYouTubePlaylist(selectedCourse)}
                    className="w-full mt-4 bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Youtube className="w-4 h-4 mr-2" />
                    YouTube da ko'rish
                  </Button>

                  {selectedCourse.playlistUrl && (
                    <a
                      href={selectedCourse.playlistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600 mt-2 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Pleylistga o'tish
                    </a>
                  )}
                </div>

                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <h4 className="font-semibold text-gray-900 text-sm mb-2">Talablar</h4>
                  <ul className="space-y-1.5">
                    {selectedCourse.requirements?.map((req: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                        <ArrowRight className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const FilterSidebar = () => (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Qidirish..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-sm transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div>
        <Label className="text-sm font-medium text-gray-700 mb-3 block">Kategoriyalar</Label>
        <div className="grid grid-cols-2 gap-2 lg:block lg:space-y-1.5">
          {categories.map((category) => {
            const Icon = category.icon;
            const isActive = categoryFilter === category.id;
            return (
              <button
                key={category.id}
                onClick={() => setCategoryFilter(category.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gray-900 text-white shadow-md shadow-gray-900/10'
                    : 'text-gray-600 hover:bg-gray-50 border border-transparent hover:border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                  <span className="text-sm font-medium">{category.name}</span>
                </div>
                <span className={`text-xs rounded-full px-1.5 py-0.5 ${isActive ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {category.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium text-gray-700 mb-3 block">Daraja</Label>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-1.5">
          {levels.map((level) => (
            <button
              key={level.id}
              onClick={() => setLevelFilter(level.id)}
              className={`px-4 py-2 rounded-xl transition-all text-sm font-medium lg:w-full lg:text-left ${
                levelFilter === level.id
                  ? 'bg-gray-900 text-white shadow-md shadow-gray-900/10'
                  : 'text-gray-600 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              {level.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between mb-3">
          <Label className="text-sm font-medium text-gray-700">Narx</Label>
          <span className="text-sm font-bold text-gray-900">
            {new Intl.NumberFormat('uz-UZ').format(maxPrice)} so'm
          </span>
        </div>
        <Slider
          value={[maxPrice]}
          onValueChange={(value) => setMaxPrice(value[0])}
          max={300000}
          min={0}
          step={25000}
          className="mb-3"
        />
        <div className="flex justify-between text-xs text-gray-400">
          <span>0 so'm</span>
          <span>150,000 so'm</span>
          <span>300,000 so'm</span>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="w-full py-3 text-sm font-medium text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all"
        >
          Barcha filterlarni tozalash
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-indigo-50/30">
      <Header />

      <section className="relative bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-20" />
        <div className="container mx-auto px-4 py-12 md:py-16 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <GraduationCap className="w-8 h-8 text-white/80" />
                <span className="text-white/80 text-sm font-medium bg-white/20 px-3 py-1 rounded-full">
                  {filteredCourses.length} ta kurs
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold mb-2 tracking-tight">
                Kurslar katalogi
              </h1>
              <p className="text-white/80 text-base md:text-lg max-w-2xl">
                O'zingizga mos kursni tanlang va yangi bilimlarni o'zlashtiring
              </p>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                <span className="font-semibold">4.9</span>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-white/70" />
                <span>27K+</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-6 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 md:gap-8">
          <div className="hidden lg:block lg:col-span-1">
            <div className="sticky top-24">
              <Card className="border-0 shadow-xl shadow-gray-200/50 rounded-2xl overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-gray-400" />
                      <h3 className="font-semibold text-gray-900">Filterlar</h3>
                    </div>
                    {hasActiveFilters && (
                      <button
                        onClick={clearFilters}
                        className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        Tozalash
                      </button>
                    )}
                  </div>
                  <FilterSidebar />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="lg:hidden mb-4">
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white border border-gray-200 rounded-xl shadow-sm active:scale-[0.99] transition-transform"
            >
              <SlidersHorizontal className="w-4 h-4 text-gray-600" />
              <span className="font-medium text-gray-700">Filterlar</span>
              {hasActiveFilters && (
                <span className="ml-auto bg-gray-900 text-white text-xs px-2 py-0.5 rounded-full">
                  Faol
                </span>
              )}
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
          </div>

          {mobileFiltersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
              <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto animate-slide-up">
                <div className="sticky top-0 bg-white border-b border-gray-100 px-4 py-4 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Filterlar</h3>
                  <button
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
                <div className="p-5">
                  <FilterSidebar />
                </div>
                <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4">
                  <button
                    onClick={() => setMobileFiltersOpen(false)}
                    className="w-full py-3 bg-gray-900 text-white font-medium rounded-xl active:scale-[0.99] transition-transform"
                  >
                    Qo'llash ({filteredCourses.length} ta kurs)
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="lg:col-span-3">
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-2 mb-4 md:mb-6">
                {categoryFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs md:text-sm">
                    {getCategoryIcon(categoryFilter)}
                    {categories.find(c => c.id === categoryFilter)?.name}
                    <button onClick={() => setCategoryFilter('all')} className="ml-1 hover:text-gray-900">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {levelFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs md:text-sm">
                    {levels.find(l => l.id === levelFilter)?.name}
                    <button onClick={() => setLevelFilter('all')} className="ml-1 hover:text-gray-900">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {maxPrice !== 300000 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs md:text-sm">
                    {new Intl.NumberFormat('uz-UZ').format(maxPrice)} so'm gacha
                    <button onClick={() => setMaxPrice(300000)} className="ml-1 hover:text-gray-900">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs md:text-sm text-gray-500 hover:text-gray-700"
                >
                  Hammasini tozalash
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 md:mb-6">
              <div>
                <h2 className="text-lg md:text-xl font-semibold text-gray-900">
                  Barcha kurslar
                </h2>
                <p className="text-xs md:text-sm text-gray-500">
                  {filteredCourses.length} ta kurs
                </p>
              </div>

              <div className="flex items-center gap-1 border border-gray-200 rounded-xl p-1 self-start bg-white">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === 'grid' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'
                  }`}
                  aria-label="Katakcha ko'rinishi"
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === 'list' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'
                  }`}
                  aria-label="Ro'yxat ko'rinishi"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>

            {filteredCourses.length > 0 ? (
              <div
                className={
                  viewMode === 'grid'
                    ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-4 md:gap-6"
                    : "space-y-4"
                }
              >
                {filteredCourses.map((course, idx) => (
                  <div
                    key={course.id}
                    style={{
                      animation: mounted ? `fadeInUp 0.4s ease-out ${idx * 0.05}s forwards` : 'none',
                      opacity: 0,
                    }}
                  >
                    <Card className={`group overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border border-gray-100 rounded-xl md:rounded-2xl ${viewMode === 'list' ? 'flex flex-row' : 'h-full'}`}>
                      <div className={`relative overflow-hidden ${viewMode === 'list' ? 'w-24 sm:w-48 flex-shrink-0' : 'h-44 sm:h-48 md:h-52'}`}>
                        {!imageErrors[course.id] ? (
                          <img
                            src={course.image}
                            alt={course.titleUz}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            onError={() => handleImageError(course.id)}
                            loading="lazy"
                          />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${getFallbackColor(course.id)} flex items-center justify-center`}>
                            <div className="text-center text-white p-4">
                              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                              <span className="text-xs font-medium opacity-75 block">{course.category}</span>
                            </div>
                          </div>
                        )}

                        <div className="absolute top-2 left-2 sm:top-3 sm:left-3">
                          <span className={`text-[10px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full ${getCategoryColor(course.category)}`}>
                            {course.category}
                          </span>
                        </div>

                        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
                          <span className={`text-[10px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full ${getLevelBadge(course.level)}`}>
                            {getLevelName(course.level)}
                          </span>
                        </div>

                        {course.playlistUrl && (
                          <div 
                            className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
                            onClick={() => openYouTubePlaylist(course)}
                          >
                            <div className="bg-red-600/90 rounded-full p-3 sm:p-4 transform scale-90 group-hover:scale-100 transition-transform duration-300 shadow-lg shadow-red-600/30">
                              <PlayCircle className="w-8 h-8 sm:w-12 sm:h-12 text-white" />
                            </div>
                          </div>
                        )}
                      </div>

                      <CardContent className="p-3 sm:p-4 md:p-5 flex-1 flex flex-col min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm sm:text-base md:text-lg text-gray-900 line-clamp-1 flex-1">
                            {course.titleUz}
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 mb-2 sm:mb-3">
                          {course.descriptionUz}
                        </p>

                        <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-gray-500 mb-2 sm:mb-3">
                          <div className="flex items-center gap-0.5 sm:gap-1">
                            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-yellow-400 text-yellow-400" />
                            <span>{course.rating}</span>
                          </div>
                          <div className="flex items-center gap-0.5 sm:gap-1">
                            <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            <span>{course.students.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-0.5 sm:gap-1">
                            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            <span>{course.duration}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 sm:pt-3 border-t border-gray-100 mt-auto">
                          <span className="font-bold text-sm sm:text-base md:text-lg text-gray-900">
                            {course.price.toLocaleString()} so'm
                          </span>
                          
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => openCourseDetails(course)}
                              variant="outline"
                              className="text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-1.5 border-gray-200 hover:border-gray-300"
                            >
                              Batafsil
                            </Button>
                            {course.playlistUrl ? (
                              <Button
                                size="sm"
                                onClick={() => openYouTubePlaylist(course)}
                                className="bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm px-3 py-1.5 sm:px-4 sm:py-2 shadow-sm shadow-red-600/20"
                              >
                                <Youtube className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" />
                                Ko'rish
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                disabled
                                className="bg-gray-200 text-gray-500 cursor-not-allowed text-xs sm:text-sm px-3 py-1.5 sm:px-4 sm:py-2"
                              >
                                Tez orada
                              </Button>
                            )}
                          </div>
                        </div>

                        {course.playlistUrl && (
                          <div className="mt-2 pt-1">
                            <a
                              href={course.playlistUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-red-500 hover:text-red-600 transition-colors"
                            >
                              <Youtube className="w-3 h-3" />
                              <span>YouTube pleylist</span>
                            </a>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 md:py-16 bg-white rounded-xl border border-gray-100">
                <div className="w-14 h-14 md:w-16 md:h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-base md:text-lg font-medium text-gray-900 mb-1">Kurs topilmadi</h3>
                <p className="text-sm text-gray-500 mb-4">Filterlarni o'zgartirib ko'ring</p>
                <button
                  onClick={clearFilters}
                  className="text-sm text-gray-600 hover:text-gray-900 underline"
                >
                  Barcha filterlarni tozalash
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && <CourseDetailModal />}

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }

        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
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

        .animate-slide-up {
          animation: slideUp 0.3s ease-out;
        }

        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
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
      `}</style>
    </div>
  );
}