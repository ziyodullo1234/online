
  # Online Learning Platform

  This is a code bundle for Online Learning Platform. The original project is available at https://www.figma.com/design/0YLuSNtH9dlsCQN11qLryh/Online-Learning-Platform.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.
  "# online"

  ## Backend (Supabase)

  1. Supabase'da yangi loyiha oching.
  2. SQL Editor'da `supabase/migrations` papkasidagi fayllarni nomi tartibida, birma-bir ishga tushiring.
  3. Project URL va publishable kalitni `src/app/lib/supabase.ts` ga yozing. Secret kalitni hech qayerga yozmang.
  4. Authentication > URL Configuration: Site URL ga sayt manzilini, Redirect URLs ga `<sayt manzili>/forgot-password` ni yozing.
  5. Saytda ro'yxatdan o'ting, keyin SQL Editor'da o'zingizni admin qiling:
     `insert into public.admins select id from auth.users where email = 'SIZNING_EMAIL';`
  6. Saytga qayta kiring: menyuda "Admin" bo'limi chiqadi.
