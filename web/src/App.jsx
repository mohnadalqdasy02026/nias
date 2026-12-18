import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/auth.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import ProtectedRoute from './components/admin/ProtectedRoute.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import DeanPage from './pages/DeanPage.jsx';
import StaticPage from './pages/StaticPage.jsx';
import NotFound from './pages/NotFound.jsx';
import SearchResults from './pages/SearchResults.jsx';
import Programs from './pages/Programs.jsx';
import Training from './pages/Training.jsx';
import TrainingDetail from './pages/TrainingDetail.jsx';
import TrainingRegister from './pages/TrainingRegister.jsx';
import ProgramDetail from './pages/ProgramDetail.jsx';
import Apply from './pages/Apply.jsx';
import Contact from './pages/Contact.jsx';
import { NewsList, NewsDetail } from './pages/News.jsx';
import GalleryPage from './pages/GalleryPage.jsx';
import DownloadsPage from './pages/DownloadsPage.jsx';
import JournalPage from './pages/JournalPage.jsx';
import FacultyPage from './pages/FacultyPage.jsx';
import CollegeDetail from './pages/CollegeDetail.jsx';
import CollegesList from './pages/CollegesList.jsx';
import DepartmentDetail from './pages/DepartmentDetail.jsx';
import BranchesPage from './pages/BranchesPage.jsx';
import Login from './pages/Login.jsx';
// Admin screens are code-split so their code (and Leaflet) never ships in the
// public bundle. Named exports are wrapped into default exports for lazy().
const pick = (loader, name) => () => loader().then((m) => ({ default: m[name] }));
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/Settings.jsx'));
const AdminNews = lazy(() => import('./pages/admin/NewsAdmin.jsx'));
const NewsForm = lazy(pick(() => import('./pages/admin/NewsAdmin.jsx'), 'NewsForm'));
const AdminPages = lazy(() => import('./pages/admin/PagesAdmin.jsx'));
const PageForm = lazy(pick(() => import('./pages/admin/PagesAdmin.jsx'), 'PageForm'));
const AdminTrainingCourses = lazy(() => import('./pages/admin/TrainingCourses.jsx'));
const CourseForm = lazy(pick(() => import('./pages/admin/TrainingCourses.jsx'), 'CourseForm'));
const AdminTrainingEnrollments = lazy(() => import('./pages/admin/TrainingEnrollments.jsx'));
const ProgramsAdmin = lazy(() => import('./pages/admin/ProgramsAdmin.jsx'));
const ProgramForm = lazy(pick(() => import('./pages/admin/ProgramsAdmin.jsx'), 'ProgramForm'));
const UsersAdmin = lazy(() => import('./pages/admin/UsersAdmin.jsx'));
const UserForm = lazy(pick(() => import('./pages/admin/UsersAdmin.jsx'), 'UserForm'));
const RolesAdmin = lazy(() => import('./pages/admin/RolesAdmin.jsx'));
const RoleForm = lazy(pick(() => import('./pages/admin/RolesAdmin.jsx'), 'RoleForm'));
const ContactMessages = lazy(() => import('./pages/admin/ContactMessages.jsx'));
const BranchesAdmin = lazy(() => import('./pages/admin/BranchesAdmin.jsx'));
const BranchForm = lazy(pick(() => import('./pages/admin/BranchesAdmin.jsx'), 'BranchForm'));
const CollegesAdmin = lazy(() => import('./pages/admin/CollegesAdmin.jsx'));
const CollegeForm = lazy(pick(() => import('./pages/admin/CollegesAdmin.jsx'), 'CollegeForm'));
const GalleryAdmin = lazy(() => import('./pages/admin/GalleryAdmin.jsx'));
const AlbumForm = lazy(pick(() => import('./pages/admin/GalleryAdmin.jsx'), 'AlbumForm'));
const AlbumImages = lazy(pick(() => import('./pages/admin/GalleryAdmin.jsx'), 'AlbumImages'));
const DownloadsAdmin = lazy(() => import('./pages/admin/DownloadsAdmin.jsx'));
const DownloadForm = lazy(pick(() => import('./pages/admin/DownloadsAdmin.jsx'), 'DownloadForm'));
const JournalAdmin = lazy(() => import('./pages/admin/JournalAdmin.jsx'));
const JournalForm = lazy(pick(() => import('./pages/admin/JournalAdmin.jsx'), 'JournalForm'));
const DepartmentsAdmin = lazy(() => import('./pages/admin/DepartmentsAdmin.jsx'));
const DepartmentForm = lazy(pick(() => import('./pages/admin/DepartmentsAdmin.jsx'), 'DepartmentForm'));
const FacultyAdmin = lazy(() => import('./pages/admin/FacultyAdmin.jsx'));
const FacultyForm = lazy(pick(() => import('./pages/admin/FacultyAdmin.jsx'), 'FacultyForm'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <Suspense fallback={<div className="admin-loading">جارٍ التحميل…</div>}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<Home />} />
              <Route path="about" element={<About />} />
              <Route path="dean" element={<DeanPage />} />
              <Route
                path="structure"
                element={
                  <StaticPage
                    slug="structure"
                    fallbackTitle="الهيكل التنظيمي"
                    metaTitle="الهيكل التنظيمي"
                    metaDescription="الهيكل التنظيمي للمعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="trustees"
                element={
                  <StaticPage
                    slug="trustees"
                    fallbackTitle="مجلس أمناء المعهد"
                    metaTitle="مجلس أمناء المعهد"
                    metaDescription="أعضاء مجلس أمناء المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="conferences"
                element={
                  <StaticPage
                    slug="conferences"
                    fallbackTitle="المؤتمرات العلمية"
                    metaTitle="المؤتمرات العلمية"
                    metaDescription="المؤتمرات والندوات العلمية للمعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="terms"
                element={
                  <StaticPage
                    slug="terms"
                    fallbackTitle="الشروط والأحكام"
                    metaTitle="الشروط والأحكام"
                    metaDescription="شروط وأحكام استخدام موقع المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="privacy"
                element={
                  <StaticPage
                    slug="privacy"
                    fallbackTitle="سياسة الخصوصية"
                    metaTitle="سياسة الخصوصية"
                    metaDescription="سياسة الخصوصية وحماية البيانات في موقع المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="faq"
                element={
                  <StaticPage
                    slug="faq"
                    fallbackTitle="الأسئلة الشائعة"
                    metaTitle="الأسئلة الشائعة"
                    metaDescription="إجابات عن الأسئلة الشائعة حول المعهد الوطني للعلوم الإدارية وبرامجه الأكاديمية والتدريبية."
                  />
                }
              />
              <Route
                path="accessibility"
                element={
                  <StaticPage
                    slug="accessibility"
                    fallbackTitle="بيان إمكانية الوصول"
                    metaTitle="بيان إمكانية الوصول"
                    metaDescription="بيان إمكانية الوصول في موقع المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="sitemap"
                element={
                  <StaticPage
                    slug="sitemap"
                    fallbackTitle="خريطة الموقع"
                    metaTitle="خريطة الموقع"
                    metaDescription="خريطة موقع المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="academic-calendar"
                element={
                  <StaticPage
                    slug="academic-calendar"
                    fallbackTitle="التقويم الأكاديمي"
                    metaTitle="التقويم الأكاديمي"
                    metaDescription="التقويم الأكاديمي المعتمد في المعهد الوطني للعلوم الإدارية."
                  />
                }
              />
              <Route
                path="student-portal"
                element={
                  <StaticPage
                    slug="student-portal"
                    fallbackTitle="بوابة الطالب"
                    metaTitle="بوابة الطالب"
                    metaDescription="بوابة الطالب في المعهد الوطني للعلوم الإدارية — النتائج والتعليم الإلكتروني."
                  />
                }
              />
              <Route path="search" element={<SearchResults />} />
              <Route path="programs" element={<Programs />} />
            <Route path="programs/:id" element={<ProgramDetail />} />
            <Route path="apply" element={<Apply />} />
            <Route path="news" element={<NewsList />} />
            <Route path="news/:id" element={<NewsDetail />} />
            <Route path="training" element={<Training />} />
            <Route path="training/register" element={<TrainingRegister />} />
            <Route path="training/:id" element={<TrainingDetail />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="downloads" element={<DownloadsPage />} />
            <Route path="journal" element={<JournalPage />} />
            <Route path="faculty" element={<FacultyPage />} />
            <Route path="branches" element={<BranchesPage />} />
            <Route path="branches/:slug" element={<BranchesPage />} />
            <Route path="colleges" element={<CollegesList />} />
            <Route path="colleges/:id" element={<CollegeDetail />} />
            <Route path="departments/:id" element={<DepartmentDetail />} />
            <Route path="contact" element={<Contact />} />
            <Route path="login" element={<Login />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute permission="dashboard.access">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route
              path="content/news"
              element={
                <ProtectedRoute permission="news.read">
                  <AdminNews />
                </ProtectedRoute>
              }
            />
            <Route
              path="content/news/new"
              element={
                <ProtectedRoute permission="news.create">
                  <NewsForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="content/news/:id"
              element={
                <ProtectedRoute permission="news.update">
                  <NewsForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="content/pages"
              element={
                <ProtectedRoute permission="site_pages.read">
                  <AdminPages />
                </ProtectedRoute>
              }
            />
            <Route
              path="content/pages/new"
              element={
                <ProtectedRoute permission="site_pages.create">
                  <PageForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="content/pages/:id"
              element={
                <ProtectedRoute permission="site_pages.update">
                  <PageForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="training/courses"
              element={
                <ProtectedRoute permission="training_courses.read">
                  <AdminTrainingCourses />
                </ProtectedRoute>
              }
            />
            <Route
              path="training/courses/new"
              element={
                <ProtectedRoute permission="training_courses.create">
                  <CourseForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="training/courses/:id"
              element={
                <ProtectedRoute permission="training_courses.update">
                  <CourseForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="training/enrollments"
              element={
                <ProtectedRoute permission="training_enrollments.read">
                  <AdminTrainingEnrollments />
                </ProtectedRoute>
              }
            />
            <Route
              path="programs"
              element={
                <ProtectedRoute permission="academic_programs.read">
                  <ProgramsAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="programs/new"
              element={
                <ProtectedRoute permission="academic_programs.create">
                  <ProgramForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="programs/:id"
              element={
                <ProtectedRoute permission="academic_programs.update">
                  <ProgramForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="users"
              element={
                <ProtectedRoute permission="users.view">
                  <UsersAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="users/new"
              element={
                <ProtectedRoute permission="users.manage">
                  <UserForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="users/:id"
              element={
                <ProtectedRoute permission="users.manage">
                  <UserForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="roles"
              element={
                <ProtectedRoute permission="roles.manage">
                  <RolesAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="roles/new"
              element={
                <ProtectedRoute permission="roles.manage">
                  <RoleForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="roles/:id"
              element={
                <ProtectedRoute permission="roles.manage">
                  <RoleForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="branches"
              element={
                <ProtectedRoute permission="branches.read">
                  <BranchesAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="branches/:id"
              element={
                <ProtectedRoute permission="branches.manage">
                  <BranchForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="messages"
              element={
                <ProtectedRoute permission="contact_messages.read">
                  <ContactMessages />
                </ProtectedRoute>
              }
            />
            <Route
              path="colleges"
              element={
                <ProtectedRoute permission="colleges.read">
                  <CollegesAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="colleges/new"
              element={
                <ProtectedRoute permission="colleges.manage">
                  <CollegeForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="colleges/:id"
              element={
                <ProtectedRoute permission="colleges.manage">
                  <CollegeForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="departments"
              element={
                <ProtectedRoute permission="colleges.read">
                  <DepartmentsAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="departments/new"
              element={
                <ProtectedRoute permission="colleges.manage">
                  <DepartmentForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="departments/:id"
              element={
                <ProtectedRoute permission="colleges.manage">
                  <DepartmentForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="gallery"
              element={
                <ProtectedRoute permission="gallery.read">
                  <GalleryAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="gallery/new"
              element={
                <ProtectedRoute permission="gallery.manage">
                  <AlbumForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="gallery/:id/images"
              element={
                <ProtectedRoute permission="gallery.manage">
                  <AlbumImages />
                </ProtectedRoute>
              }
            />
            <Route
              path="gallery/:id"
              element={
                <ProtectedRoute permission="gallery.manage">
                  <AlbumForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="downloads"
              element={
                <ProtectedRoute permission="downloads.read">
                  <DownloadsAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="downloads/new"
              element={
                <ProtectedRoute permission="downloads.create">
                  <DownloadForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="downloads/:id"
              element={
                <ProtectedRoute permission="downloads.update">
                  <DownloadForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="journal"
              element={
                <ProtectedRoute permission="journal.read">
                  <JournalAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="journal/new"
              element={
                <ProtectedRoute permission="journal.create">
                  <JournalForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="journal/:id"
              element={
                <ProtectedRoute permission="journal.update">
                  <JournalForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty"
              element={
                <ProtectedRoute permission="faculty_members.read">
                  <FacultyAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty/new"
              element={
                <ProtectedRoute permission="faculty_members.create">
                  <FacultyForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="faculty/:id"
              element={
                <ProtectedRoute permission="faculty_members.update">
                  <FacultyForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings/site"
              element={
                <ProtectedRoute permission="site_settings.read">
                  <AdminSettings />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}