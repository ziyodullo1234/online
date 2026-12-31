import { createBrowserRouter } from "react-router";
import { MessagePage } from "./components/MessagePage";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Profile } from "./pages/Profile";
import { Courses } from "./pages/Courses";
import { CourseDetail } from "./pages/CourseDetail";
import { TestPage } from "./pages/TestPage";
import { Payment } from "./pages/Payment";
import { Certificate } from "./pages/Certificate";
import { Games } from "./pages/Games";
import { Privacy, Terms } from "./pages/Legal";

export const router = createBrowserRouter([
  { path: "/", Component: Home },
  { path: "/login", Component: Login },
  { path: "/register", Component: Register },
  { path: "/forgot-password", Component: ForgotPassword },
  { path: "/profile", Component: Profile },
  { path: "/courses", Component: Courses },
  { path: "/course/:courseId", Component: CourseDetail },
  { path: "/test/:courseId/:lessonId", Component: TestPage },
  { path: "/payment", Component: Payment },
  { path: "/payment/:courseId", Component: Payment },
  { path: "/certificate/:courseId", Component: Certificate },
  { path: "/games", Component: Games },
  { path: "/terms", Component: Terms },
  { path: "/privacy", Component: Privacy },
  {
    // Ro'yxatda yo'q har qanday manzil shu yerga tushadi. Doim oxirida tursin.
    path: "*",
    element: (
      <MessagePage
        title="Sahifa topilmadi"
        text="Bu manzilda sahifa yo'q yoki u hali tayyor emas."
        to="/"
        action="Bosh sahifaga qaytish"
      />
    ),
  },
]);
