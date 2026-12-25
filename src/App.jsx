import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SidebarProvider } from "./contexts/SidebarContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import Layout from "./components/Layout";
import TeacherLayout from "./components/TeacherLayout";
import StudentLayout from "./components/StudentLayout";
import ProtectedRoute from "./components/ProtectedRoute";

// Sahifalar
import Login from "./pages/Login";

const Branches = lazy(() => import("./pages/Branches/Branches"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Teachers = lazy(() => import("./pages/Teacher/Teachers"));
const Groups = lazy(() => import("./pages/Groups/index.jsx"));
const GroupInner = lazy(() => import("./pages/Groups/GroupInner"));
const GroupAddHomework = lazy(() => import("./pages/Groups/groupAddHomework"));
const HomeworkChecking = lazy(() => import("./pages/Groups/homeworkChecking"));
const HomeworkPending = lazy(() => import("./pages/Groups/HomeworkPending"));
const AcceptedHomework = lazy(() => import("./pages/Groups/acceptedHomework"));
const RejectedHomework = lazy(() => import("./pages/Groups/rejectedHomework"));
const Students = lazy(() => import("./pages/Student/Students"));
const Payments = lazy(() => import("./pages/Payments/Payments"));
const Payroll = lazy(() => import("./pages/Payroll/Payroll"));
const Reports = lazy(() => import("./pages/Reports/Reports"));
const Courses = lazy(() => import("./pages/Settings/Courses"));
const Rooms = lazy(() => import("./pages/Settings/Rooms"));
const Staff = lazy(() => import("./pages/Settings/Staff"));
const Messages = lazy(() => import("./pages/Settings/Messages"));
const SettingsIndex = lazy(() => import("./pages/Settings/Index"));
const AdminShop = lazy(() => import("./pages/Shop/AdminShop"));
const RatingPage = lazy(() => import("./pages/Rating/RatingPage"));
const TeamPage = lazy(() => import("./pages/Team/TeamPage"));
const SchedulePage = lazy(() => import("./pages/Schedule/SchedulePage"));
const LeadsPage = lazy(() => import("./pages/Leads/LeadsPage"));
const TeacherShop = lazy(() => import("./pages/Teacher/TeacherShop"));

// Teacher sahifalari
const TeacherGroups = lazy(() => import("./pages/Teacher/TeacherGroups"));
const TeacherGatheringGroups = lazy(() => import("./pages/Teacher/TeacherGatheringGroups"));
const TeacherProfile = lazy(() => import("./pages/Teacher/TeacherProfile"));
const TeacherSalary = lazy(() => import("./pages/Teacher/TeacherSalary"));

// Student sahifalari
const StudentDashboard = lazy(() => import("./pages/Student/StudentDashboard"));
const StudentSchedule = lazy(() => import("./pages/Student/StudentSchedule"));
const StudentGroups = lazy(() => import("./pages/Student/StudentGroups"));
const StudentMyGroup = lazy(() => import("./pages/Student/my-group"));
const StudentMyGroupLessonHomework = lazy(() => import("./pages/Student/my-groupLessonHomework"));
const StudentPayments = lazy(() => import("./pages/Student/StudentPayments"));
const StudentIndicators = lazy(() => import("./pages/Student/StudentIndicators"));
const StudentRating = lazy(() => import("./pages/Student/StudentRating"));
const StudentShop = lazy(() => import("./pages/Student/StudentShop"));
const StudentExtraLessons = lazy(() => import("./pages/Student/StudentExtraLessons"));
const StudentSettings = lazy(() => import("./pages/Student/StudentSettings"));

// Loading komponenti
function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full w-full py-20">
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

// Role Guard — faqat ruxsat berilgan rollar uchun
function RoleGuard({ allowedRoles, children }) {
  const { role } = useAuth();
  const userRole = role || localStorage.getItem("role") || "";

  if (!allowedRoles.includes(userRole)) {
    if (userRole === "TEACHER") {
      return <Navigate to="/teacher/groups" replace />;
    }
    if (userRole === "STUDENT") {
      return <Navigate to="/student/groups" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function RootRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (isAuthenticated === null) return null;

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const userRole = role || localStorage.getItem("role") || "";
  if (userRole === "TEACHER") {
    return <Navigate to="/teacher/groups" replace />;
  }
  if (userRole === "STUDENT") {
    return <Navigate to="/student/groups" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <BrowserRouter>
            <Routes>
              {/* 1. Login har doim eng tepada */}
              <Route path="/login" element={<Login />} />

              {/* 2. Teacher paneli yo'llari */}
              <Route
                path="/teacher/*"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={["TEACHER"]}>
                      <SidebarProvider>
                        <TeacherLayout>
                          <Suspense fallback={<PageLoader />}>
                            <Routes>
                              <Route path="groups" element={<TeacherGroups />} />
                              <Route
                                path="groups/:id/homework/create"
                                element={<GroupAddHomework />}
                              />
                              <Route
                                path="groups/:id/homework/new"
                                element={<GroupAddHomework />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/checking"
                                element={<HomeworkChecking />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/pending/:studentId"
                                element={<HomeworkPending />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/accepted/:studentId"
                                element={<AcceptedHomework />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/rejected/:studentId"
                                element={<RejectedHomework />}
                              />
                              <Route path="groups/:id" element={<GroupInner />} />
                              <Route path="gathering-groups" element={<TeacherGatheringGroups />} />
                              <Route path="profile" element={<TeacherProfile />} />
                              <Route path="salary" element={<TeacherSalary />} />
                              <Route path="rating" element={<RatingPage />} />
                              <Route path="team" element={<TeamPage />} />
                              <Route path="schedule" element={<SchedulePage />} />
                              <Route path="shop" element={<TeacherShop />} />
                              <Route path="*" element={<Navigate to="/teacher/groups" replace />} />
                            </Routes>
                          </Suspense>
                        </TeacherLayout>
                      </SidebarProvider>
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              {/* 3. Student paneli yo'llari */}
              <Route
                path="/student/*"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={["STUDENT"]}>
                      <SidebarProvider>
                        <StudentLayout>
                          <Suspense fallback={<PageLoader />}>
                            <Routes>
                              <Route path="dashboard" element={<StudentDashboard />} />
                              <Route path="schedule" element={<StudentSchedule />} />
                              <Route path="groups" element={<StudentGroups />} />
                              <Route path="groups/:id" element={<StudentMyGroup />} />
                              <Route path="groups/:groupId/lesson/:lessonId" element={<StudentMyGroupLessonHomework />} />
                              <Route path="payments" element={<StudentPayments />} />
                              <Route path="indicators" element={<StudentIndicators />} />
                              <Route path="rating" element={<StudentRating />} />
                              <Route path="shop" element={<StudentShop />} />
                              <Route path="extra-lessons" element={<StudentExtraLessons />} />
                              <Route path="settings" element={<StudentSettings />} />
                              <Route path="*" element={<Navigate to="/student/groups" replace />} />
                            </Routes>
                          </Suspense>
                        </StudentLayout>
                      </SidebarProvider>
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              {/* 4. Admin/Superadmin paneli yo'llari */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={["ADMIN", "SUPERADMIN", ""]}>
                      <SidebarProvider>
                        <Layout>
                          <Suspense fallback={<PageLoader />}>
                            <Routes>
                              {/* Bosh sahifaga kirganda auth holatiga ko'ra yo'naltirish */}
                              <Route path="/" element={<RootRedirect />} />

                              <Route path="dashboard" element={<Dashboard />} />
                              <Route path="teachers" element={<Teachers />} />

                              {/* Filiallar — faqat SUPERADMIN */}
                              <Route
                                path="branches"
                                element={
                                  <RoleGuard allowedRoles={["SUPERADMIN"]}>
                                    <Branches />
                                  </RoleGuard>
                                }
                              />

                              <Route path="groups" element={<Groups />} />
                              <Route
                                path="groups/:id/homework/create"
                                element={<GroupAddHomework />}
                              />
                              <Route
                                path="groups/:id/homework/new"
                                element={<GroupAddHomework />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/checking"
                                element={<HomeworkChecking />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/pending/:studentId"
                                element={<HomeworkPending />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/accepted/:studentId"
                                element={<AcceptedHomework />}
                              />
                              <Route
                                path="groups/:id/homework/:homeworkId/rejected/:studentId"
                                element={<RejectedHomework />}
                              />
                              <Route path="groups/:id" element={<GroupInner />} />
                              <Route path="students" element={<Students />} />
                              <Route path="payments" element={<Payments />} />
                              <Route path="payroll" element={<Payroll />} />
                              <Route path="reports" element={<Reports />} />
                              <Route path="shop" element={<AdminShop />} />
                              <Route path="rating" element={<RatingPage />} />
                              <Route path="team" element={<TeamPage />} />
                              <Route path="schedule" element={<SchedulePage />} />
                              <Route path="leads" element={<LeadsPage />} />

                              {/* Settings (Boshqarish) nested yo'llari */}
                              <Route path="settings" element={<SettingsIndex />}>
                                <Route
                                  index
                                  element={<Navigate to="courses" replace />}
                                />
                                <Route path="courses" element={<Courses />} />
                                <Route path="rooms" element={<Rooms />} />
                                <Route path="staff" element={<Staff />} />
                                <Route path="messages" element={<Messages />} />
                              </Route>

                              {/* Noma'lum yo'llarni dashboardga qaytarish */}
                              <Route
                                path="*"
                                element={<Navigate to="/dashboard" replace />}
                              />
                            </Routes>
                          </Suspense>
                        </Layout>
                      </SidebarProvider>
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;