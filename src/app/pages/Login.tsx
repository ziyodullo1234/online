import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { Mail, Lock, Eye, EyeOff, ArrowRight, LogIn, CheckCircle, Shield, Zap, Sparkles } from 'lucide-react';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error('Email va parolni kiriting!');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      if (login(email, password)) {
        toast.success('Muvaffaqiyatli kirdingiz!');
        navigate('/');
      } else {
        toast.error('Email yoki parol noto\'g\'ri!');
      }
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8edf5]" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMwMDAwMDAiIGZpbGwtb3BhY2l0eT0iMC4wMiI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
      
      {/* Decorative circles */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-[#0f172a]/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-[#0f172a]/5 rounded-full blur-3xl" />

      <Header />
      
      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16 flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="w-full max-w-[1000px] grid md:grid-cols-2 gap-10">

          {/* Left Side - Info */}
          <div className="hidden md:flex flex-col justify-center">
            <div className="max-w-md space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/80 backdrop-blur-sm border border-white/50 shadow-lg shadow-black/5 flex items-center justify-center">
                  <LogIn className="w-6 h-6 text-[#0f172a]" />
                </div>
                <span className="text-xs font-medium text-[#64748b] tracking-wider uppercase">Kirish</span>
              </div>
              
              <h1 className="text-4xl font-bold text-[#0f172a] tracking-tight leading-[1.1]">
                Xush kelibsiz <br />
                <span className="text-[#0f172a]/70">qaytib keldingiz</span>
              </h1>
              
              <p className="text-[#64748b] leading-relaxed text-sm">
                Akkountingizga kiring va o'qishni davom eting
              </p>
              
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 group">
                  <div className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm border border-white/50 flex items-center justify-center group-hover:bg-[#0f172a] transition-colors">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0f172a] group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-sm text-[#475569] group-hover:text-[#0f172a] transition-colors">50+ professional kurslar</span>
                </div>
                <div className="flex items-center gap-3 group">
                  <div className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm border border-white/50 flex items-center justify-center group-hover:bg-[#0f172a] transition-colors">
                    <Zap className="w-3.5 h-3.5 text-[#0f172a] group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-sm text-[#475569] group-hover:text-[#0f172a] transition-colors">Tez va samarali o'qish</span>
                </div>
                <div className="flex items-center gap-3 group">
                  <div className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm border border-white/50 flex items-center justify-center group-hover:bg-[#0f172a] transition-colors">
                    <Shield className="w-3.5 h-3.5 text-[#0f172a] group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-sm text-[#475569] group-hover:text-[#0f172a] transition-colors">Xavfsiz va ishonchli</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Form */}
          <Card className="border-0 bg-white/70 backdrop-blur-xl shadow-2xl shadow-black/5 rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent pointer-events-none" />
            
            <CardHeader className="relative space-y-1 pb-4 pt-7 px-7">
              <CardTitle className="text-2xl font-bold text-[#0f172a]">
                Kirish
              </CardTitle>
              <CardDescription className="text-[#64748b] text-sm">
                Akkountingizga kirish uchun ma'lumotlaringizni kiriting
              </CardDescription>
            </CardHeader>
            
            <CardContent className="relative px-7 pb-7">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email Field */}
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-medium text-[#334155]">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8] w-4 h-4" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="pl-10 h-11 bg-white/60 backdrop-blur-sm border-[#e2e8f0] focus:border-[#0f172a] focus:ring-[#0f172a]/10 rounded-xl transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-sm font-medium text-[#334155]">
                      Parol
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs text-[#64748b] hover:text-[#0f172a] transition-colors"
                    >
                      Parolni unutdingiz?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8] w-4 h-4" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 pr-10 h-11 bg-white/60 backdrop-blur-sm border-[#e2e8f0] focus:border-[#0f172a] focus:ring-[#0f172a]/10 rounded-xl transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8] hover:text-[#475569] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-[#cbd5e1] text-[#0f172a] focus:ring-[#0f172a]/20 transition-all" 
                    />
                    <span className="text-sm text-[#64748b] group-hover:text-[#0f172a] transition-colors">Eslab qolish</span>
                  </label>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full h-11 bg-[#0f172a] hover:bg-[#1e293b] text-white transition-all rounded-xl shadow-lg shadow-black/10"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Kirilmoqda...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <span>Kirish</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </Button>
              </form>

              {/* Register Link */}
              <div className="mt-5 text-center">
                <p className="text-sm text-[#64748b]">
                  Akkountingiz yo'qmi?{' '}
                  <Link to="/register" className="text-[#0f172a] font-medium hover:underline">
                    Ro'yxatdan o'ting
                  </Link>
                </p>
              </div>

              {/* Demo Credentials */}
              <div className="mt-5 p-4 bg-white/60 backdrop-blur-sm border border-[#e2e8f0] rounded-xl">
                <p className="text-[10px] text-[#64748b] text-center mb-2 tracking-wider uppercase font-medium">
                  Demo hisob ma'lumotlari
                </p>
                <div className="space-y-0.5 text-center">
                  <p className="text-xs text-[#64748b]">
                    <span className="font-medium text-[#0f172a]">Email:</span> demo@example.com
                  </p>
                  <p className="text-xs text-[#64748b]">
                    <span className="font-medium text-[#0f172a]">Parol:</span> demo123
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}