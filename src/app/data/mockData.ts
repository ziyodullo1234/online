// data/mockData.ts

export interface Course {
  id: string;
  title: string;
  titleUz: string;
  description: string;
  descriptionUz: string;
  category: 'IT' | 'Excel' | 'English';
  level: 'beginner' | 'intermediate' | 'pro';
  price: number;
  rating: number;
  students: number;
  duration: string;
  image: string;
  playlistUrl?: string;
  telegramUrl?: string;
  isFeatured?: boolean;
  whatWillLearn?: string[];
  outcome?: string;
}

export const mockCourses: Course[] = [
  {
    id: '1',
    title: 'English Language Course',
    titleUz: 'Ingliz tili kursi',
    description: 'Complete English language course from beginner to advanced level',
    descriptionUz: 'Boshlang\'ichdan yuqori darajagacha bo\'lgan to\'liq ingliz tili kursi',
    category: 'English',
    level: 'beginner',
    price: 120000,
    rating: 4.8,
    students: 12500,
    duration: '60 soat',
    image: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=600&h=400&fit=crop',
    playlistUrl: 'https://www.youtube.com/watch?v=unEiNX9u1Go&t=73s',
    isFeatured: true,
    whatWillLearn: [
      'Kundalik muloqot uchun zarur so\'zlar va iboralar',
      'Ingliz tilining asosiy grammatik qoidalari',
      'To\'g\'ri talaffuz va intonatsiya',
      'Ish va biznes ingliz tili',
      'Xat va email yozish qoidalari',
      'Telefon orqali muloqot qilish',
      'Sayohat va mehmonxona ingliz tili',
      'IELTS va TOEFLga tayyorgarlik'
    ],
    outcome: 'Ingliz tilida erkin muloqot qila olasiz, ish suhbatlarida qatnasha olasiz, xalqaro sertifikatlarga tayyor bo\'lasiz va dunyo bo\'ylab sayohat qilishda hech qanday to\'siqsiz muloqot qila olasiz'
  },
  {
    id: '2',
    title: 'React Frontend Course',
    titleUz: 'React Frontend kursi',
    description: 'Modern React.js development from zero to hero',
    descriptionUz: 'Noldan boshlab React.js da zamonaviy veb-ilovalar yaratish',
    category: 'IT',
    level: 'intermediate',
    price: 250000,
    rating: 4.9,
    students: 8500,
    duration: '80 soat',
    image: 'https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=600&h=400&fit=crop',
    playlistUrl: 'https://www.youtube.com/watch?v=TtPXvEcE11E&t=80s',
    isFeatured: true,
    whatWillLearn: [
      'React.js asoslari va hooklar (useState, useEffect)',
      'Komponentlar arxitekturasi (Props, Children)',
      'State boshqaruvi (Redux, Context API)',
      'React Router bilan navigatsiya',
      'API bilan ishlash (Axios, Fetch)',
      'Tailwind CSS bilan zamonaviy dizayn',
      'TypeScript bilan React',
      'Formalar va validatsiya (React Hook Form)',
      'Authentication va Authorization',
      'Real loyihalar (E-commerce, Dashboard)'
    ],
    outcome: 'React.js yordamida to\'liq funksional veb-ilovalar yarata olasiz, SPA (Single Page Application) va PWA loyihalarini ishlab chiqa olasiz, IT kompaniyalarida Frontend dasturchi bo\'lib ishlashingiz mumkin. Tashqi ko\'rinishi (UI/UX) jihatdan professional va zamonaviy saytlar yarata olasiz'
  },
  {
    id: '3',
    title: 'Backend Development Course',
    titleUz: 'Backend dasturlash kursi',
    description: 'Complete backend development with Node.js, Express and MongoDB',
    descriptionUz: 'Node.js, Express va MongoDB yordamida to\'liq backend dasturlash',
    category: 'IT',
    level: 'intermediate',
    price: 280000,
    rating: 4.8,
    students: 6200,
    duration: '100 soat',
    image: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=600&h=400&fit=crop',
    playlistUrl: 'https://www.youtube.com/watch?v=jBzwzrDvZ18',
    isFeatured: true,
    whatWillLearn: [
      'Node.js va npm asoslari',
      'Express.js framework',
      'REST API yaratish (CRUD)',
      'MongoDB va Mongoose ODM',
      'Authentication va Authorization (JWT)',
      'Password hashing (bcrypt)',
      'Database modeling va relations',
      'File upload (Multer)',
      'Email sending (Nodemailer)',
      'Deployment va hosting (Heroku, Vercel)',
      'Full-stack loyihalar'
    ],
    outcome: 'Backend dasturchi sifatida ishlay olasiz, API loyihalarini yarata olasiz, ma\'lumotlar bazalari bilan ishlay olasiz, Full-Stack dasturchi bo\'lish yo\'lida muhim qadam qo\'yasiz. O\'z loyihalaringizni hostingga joylashtira olasiz'
  },
  {
    id: '4',
    title: 'Excel Course',
    titleUz: 'Excel kursi',
    description: 'Complete Excel from beginner to advanced level',
    descriptionUz: 'Boshlang\'ichdan yuqori darajagacha Excel dasturini o\'rganing',
    category: 'Excel',
    level: 'beginner',
    price: 0,
    rating: 4.7,
    students: 3200,
    duration: '40 soat',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop',
    telegramUrl: 'https://t.me/+tUldh0rGeyI3ZTY6',
    isFeatured: true,
    whatWillLearn: [
      'Excel interfeysi va asosiy funksiyalar',
      'Ma\'lumotlarni kiritish va formatlash',
      'Formulalar va funksiyalar (SUM, AVERAGE, IF)',
      'Ma\'lumotlarni tartiblash va filtrlash',
      'Diagrammalar va grafiklar yaratish',
      'PivotTable ( pivot jadvallar)',
      'Ma\'lumotlar tahlili (Data Analysis)',
      'VLOOKUP, HLOOKUP va XLOOKUP',
      'Makroslar va VBA asoslari',
      'Dashboard yaratish'
    ],
    outcome: 'Excel dasturida professional darajada ishlay olasiz, ma\'lumotlarni tahlil qila olasiz, hisobotlar va dashboardlar yarata olasiz, ish joyingizda Excel bo\'yicha mutaxassis bo\'lib qolasiz'
  }
];