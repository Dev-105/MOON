// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import LogoutButton from './components/auth/LogoutButton';
import { NavLink } from 'react-router-dom';
import AuthGuard from './components/auth/AuthGuard';
import StudentDashboard from './components/student/Dashboard';
import StudentOffersList from './components/student/OffersList';
import StudentApplicationsList from './components/student/ApplicationsList';
import StudentProfile from './components/student/Profile';
import SupervisorDashboard from './components/supervisor/Dashboard';
import SupervisorInternshipsList from './components/supervisor/InternshipsList';
import CompanyDashboard from './components/company/Dashboard';
import CompanyMyOffers from './components/company/MyOffers';
import CompanyApplicationsList from './components/company/ApplicationsList';
import CreateOffer from './components/company/CreateOffer';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-900">
        <AppHeader />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Student Routes */}
          <Route 
            path="/student/dashboard" 
            element={
              <AuthGuard requiredRole="etudiant">
                <StudentDashboard />
              </AuthGuard>
            } 
          />
          <Route 
            path="/student/offers" 
            element={
              <AuthGuard requiredRole="etudiant">
                <StudentOffersList />
              </AuthGuard>
            } 
          />
          <Route 
            path="/student/applications" 
            element={
              <AuthGuard requiredRole="etudiant">
                <StudentApplicationsList />
              </AuthGuard>
            } 
          />
          <Route 
            path="/student/profile" 
            element={
              <AuthGuard requiredRole="etudiant">
                <StudentProfile />
              </AuthGuard>
            } 
          />
          
          {/* Supervisor Routes */}
          <Route 
            path="/supervisor/dashboard" 
            element={
              <AuthGuard requiredRole="encadrant">
                <SupervisorDashboard />
              </AuthGuard>
            } 
          />
          <Route 
            path="/supervisor/internships" 
            element={
              <AuthGuard requiredRole="encadrant">
                <SupervisorInternshipsList />
              </AuthGuard>
            } 
          />
          
          {/* Company Routes */}
          <Route 
            path="/company/dashboard" 
            element={
              <AuthGuard requiredRole="company">
                <CompanyDashboard />
              </AuthGuard>
            } 
          />
          <Route 
            path="/company/offers" 
            element={
              <AuthGuard requiredRole="company">
                <CompanyMyOffers />
              </AuthGuard>
            } 
          />
          <Route 
            path="/company/create-offer" 
            element={
              <AuthGuard requiredRole="company">
                <CreateOffer />
              </AuthGuard>
            } 
          />
          <Route 
            path="/company/applications" 
            element={
              <AuthGuard requiredRole="company">
                <CompanyApplicationsList />
              </AuthGuard>
            } 
          />
          
          {/* Admin Routes (add when ready) */}
          {/* <Route path="/admin/*" element={<AuthGuard requiredRole="admin"><AdminLayout /></AuthGuard>} /> */}
          
          {/* Default Route */}
          <Route path="/" element={<HomeRedirect />} />

          {/* 404 Route */}
          <Route path="*" element={
            <div className="flex items-center justify-center h-screen">
              <div className="text-center">
                <h1 className="text-4xl font-bold text-white mb-4">404 - Page Not Found</h1>
                <p className="text-gray-400 mb-8">The page you're looking for doesn't exist.</p>
                <a href="/" className="text-purple-400 hover:text-purple-300">
                  Go back to home
                </a>
              </div>
            </div>
          } />

        </Routes>
      </div>
    </Router>
  );
}

const HomeRedirect = () => {
  const user = JSON.parse(localStorage.getItem('user'));

  if (!user) return <Navigate to="/login" />;

  const role = (user.role || '').toLowerCase();

  if (role === 'admin') return <Navigate to="/admin/dashboard" />;
  if (role === 'encadrant') return <Navigate to="/supervisor/dashboard" />;
  if (role === 'etudiant' || role === 'student') return <Navigate to="/student/dashboard" />;
  if (role === 'company' || role === 'entreprise' || user.nom) return <Navigate to="/company/dashboard" />;

  return <Navigate to="/login" />;
};

const AppHeader = () => {
  const user = JSON.parse(localStorage.getItem('user'));

  return (
    <header className="bg-gray-800 border-b border-gray-700 p-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <NavLink to="/" className="text-white font-bold text-lg">MAstage</NavLink>

          {user && user.role === 'etudiant' && (
            <>
              <NavLink to="/student/offers" className="text-gray-300 hover:text-white">Offers</NavLink>
              <NavLink to="/student/applications" className="text-gray-300 hover:text-white">Applications</NavLink>
              <NavLink to="/student/profile" className="text-gray-300 hover:text-white">Profile</NavLink>
            </>
          )}

          {user && user.role === 'encadrant' && (
            <>
              <NavLink to="/supervisor/dashboard" className="text-gray-300 hover:text-white">Dashboard</NavLink>
              <NavLink to="/supervisor/internships" className="text-gray-300 hover:text-white">Internships</NavLink>
            </>
          )}

          {user && (user.role === 'company' || user.role === 'entreprise') && (
            <>
              <NavLink to="/company/offers" className="text-gray-300 hover:text-white">My Offers</NavLink>
              <NavLink to="/company/applications" className="text-gray-300 hover:text-white">Applications</NavLink>
            </>
          )}
        </div>

        <div className="flex items-center space-x-3">
          {user ? (
            <>
              <span className="text-gray-300">{user.email || user.nom || user.first_name}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <NavLink to="/login" className="text-gray-300 hover:text-white">Login</NavLink>
              <NavLink to="/register" className="text-gray-300 hover:text-white">Register</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
};


export default App;