import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "sonner";
import "@/App.css";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SiteSchema from "@/components/seo/SiteSchema";
import TrackingScripts from "@/components/seo/TrackingScripts";

import Home from "@/pages/Home";
import Research from "@/pages/Research";
import ReportDetail from "@/pages/ReportDetail";
import Insights from "@/pages/Insights";
import InsightDetail from "@/pages/InsightDetail";
import ResearchAreas from "@/pages/ResearchAreas";
import ResearchAreaDetail from "@/pages/ResearchAreaDetail";
import DataIndices from "@/pages/DataIndices";
import Team from "@/pages/Team";
import AuthorDetail from "@/pages/AuthorDetail";
import Enterprise from "@/pages/Enterprise";
import NewsletterPage from "@/pages/NewsletterPage";
import Contact from "@/pages/Contact";
import SearchResults from "@/pages/SearchResults";
import Pricing from "@/pages/Pricing";
import LegalPage from "@/pages/LegalPage";
import NotFound from "@/pages/NotFound";

import Login from "@/pages/Login";
import Register from "@/pages/Register";
import VerifyEmail from "@/pages/VerifyEmail";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Account from "@/pages/Account";
import Checkout from "@/pages/Checkout";
import PaymentResult from "@/pages/PaymentResult";
import Cart from "@/pages/Cart";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminReports from "@/pages/admin/AdminReports";
import AdminReportEditor from "@/pages/admin/AdminReportEditor";
import AdminArticles from "@/pages/admin/AdminArticles";
import AdminArticleEditor from "@/pages/admin/AdminArticleEditor";
import AdminTaxonomy from "@/pages/admin/AdminTaxonomy";
import AdminMedia from "@/pages/admin/AdminMedia";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminSettings from "@/pages/admin/AdminSettings";
import AdminPages from "@/pages/admin/AdminPages";
import AdminSecurity from "@/pages/admin/AdminSecurity";
import AdminForms from "@/pages/admin/AdminForms";
import AdminRoute from "@/components/admin/AdminRoute";
import ProtectedRoute from "@/components/site/ProtectedRoute";

function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-fm-bg">
      <SiteSchema />
      <Header />
      <main id="main-content" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
      <Route path="/research" element={<PublicLayout><Research /></PublicLayout>} />
      <Route path="/research/:slug" element={<PublicLayout><ReportDetail /></PublicLayout>} />
      <Route path="/insights" element={<PublicLayout><Insights /></PublicLayout>} />
      <Route path="/insights/:slug" element={<PublicLayout><InsightDetail /></PublicLayout>} />
      <Route path="/research-areas" element={<PublicLayout><ResearchAreas /></PublicLayout>} />
      <Route path="/research-area/:slug" element={<PublicLayout><ResearchAreaDetail /></PublicLayout>} />
      <Route path="/data-indices" element={<PublicLayout><DataIndices /></PublicLayout>} />
      <Route path="/methodology" element={<PublicLayout><LegalPage slugOverride="methodology" /></PublicLayout>} />
      <Route path="/about" element={<PublicLayout><LegalPage slugOverride="about" /></PublicLayout>} />
      <Route path="/team" element={<PublicLayout><Team /></PublicLayout>} />
      <Route path="/author/:slug" element={<PublicLayout><AuthorDetail /></PublicLayout>} />
      <Route path="/enterprise" element={<PublicLayout><Enterprise /></PublicLayout>} />
      <Route path="/newsletter" element={<PublicLayout><NewsletterPage /></PublicLayout>} />
      <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
      <Route path="/search" element={<PublicLayout><SearchResults /></PublicLayout>} />
      <Route path="/pricing" element={<PublicLayout><Pricing /></PublicLayout>} />
      <Route path="/legal/:slug" element={<PublicLayout><LegalPage /></PublicLayout>} />

      <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
      <Route path="/register" element={<PublicLayout><Register /></PublicLayout>} />
      <Route path="/verify-email" element={<PublicLayout><VerifyEmail /></PublicLayout>} />
      <Route path="/forgot-password" element={<PublicLayout><ForgotPassword /></PublicLayout>} />
      <Route path="/reset-password" element={<PublicLayout><ResetPassword /></PublicLayout>} />
      <Route path="/cart" element={<PublicLayout><Cart /></PublicLayout>} />

      <Route path="/account/*" element={<PublicLayout><ProtectedRoute><Account /></ProtectedRoute></PublicLayout>} />
      <Route path="/checkout/:slug" element={<PublicLayout><ProtectedRoute><Checkout /></ProtectedRoute></PublicLayout>} />
      <Route path="/payment-success" element={<PublicLayout><PaymentResult status="success" /></PublicLayout>} />
      <Route path="/payment-pending" element={<PublicLayout><PaymentResult status="pending" /></PublicLayout>} />
      <Route path="/payment-failure" element={<PublicLayout><PaymentResult status="failure" /></PublicLayout>} />

      <Route path="/admin/login" element={<Navigate to="/login?redirect=/admin" replace />} />
      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
      <Route path="/admin/reports/new" element={<AdminRoute><AdminReportEditor /></AdminRoute>} />
      <Route path="/admin/reports/:id" element={<AdminRoute><AdminReportEditor /></AdminRoute>} />
      <Route path="/admin/articles" element={<AdminRoute><AdminArticles /></AdminRoute>} />
      <Route path="/admin/articles/new" element={<AdminRoute><AdminArticleEditor /></AdminRoute>} />
      <Route path="/admin/articles/:id" element={<AdminRoute><AdminArticleEditor /></AdminRoute>} />
      <Route path="/admin/taxonomy" element={<AdminRoute><AdminTaxonomy /></AdminRoute>} />
      <Route path="/admin/media" element={<AdminRoute><AdminMedia /></AdminRoute>} />
      <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
      <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
      <Route path="/admin/pages" element={<AdminRoute><AdminPages /></AdminRoute>} />
      <Route path="/admin/security" element={<AdminRoute><AdminSecurity /></AdminRoute>} />
      <Route path="/admin/forms" element={<AdminRoute><AdminForms /></AdminRoute>} />

      <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
    </Routes>
  );
}

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <AuthProvider>
          <TrackingScripts />
          <AppRoutes />
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
}

export default App;
