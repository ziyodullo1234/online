import { createBrowserRouter } from "react-router";
import { NotFound } from "./components/MessagePage";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Profile } from "./pages/Profile";
import { Courses } from "./pages/Courses";
import { CoursePage } from "./pages/CoursePage";
import { Payment } from "./pages/Payment";
import { AdminGate } from "./pages/AdminGate";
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
  { path: "/course/:courseId", Component: CoursePage },
  { path: "/admin", Component: AdminGate },
  { path: "/payment", Component: Payment },
  { path: "/payment/:courseId", Component: Payment },
  { path: "/certificate/:courseId", Component: Certificate },
  { path: "/games", Component: Games },
  { path: "/terms", Component: Terms },
  { path: "/privacy", Component: Privacy },
  // Ro'yxatda yo'q har qanday manzil shu yerga tushadi. Doim oxirida tursin.
  { path: "*", Component: NotFound },
]);
