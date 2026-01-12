// src/components/auth/AuthGuard.jsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthGuard = ({ children, requiredRole }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = () => {
      const user = JSON.parse(localStorage.getItem('user'));
      const token = localStorage.getItem('token');

      if (!user || !token) {
        navigate('/login');
        return;
      }

      // Normalize role values (backend may use 'entreprise' for company)
      let actualRole = (user.role || '').toLowerCase();
      if (!actualRole && user.nom) actualRole = 'entreprise';
      if (actualRole === 'entreprise') actualRole = 'company';

      // Check role if required
      if (requiredRole && actualRole !== requiredRole) {
        // Redirect based on actual role
        switch(actualRole) {
          case 'admin':
            navigate('/admin/dashboard');
            break;
          case 'encadrant':
            navigate('/supervisor/dashboard');
            break;
          case 'etudiant':
          case 'student':
            navigate('/student/dashboard');
            break;
          case 'company':
            navigate('/company/dashboard');
            break;
          default:
            navigate('/login');
        }
      }
    };

    checkAuth();
    
    // Check auth every minute
    const interval = setInterval(checkAuth, 60000);
    
    return () => clearInterval(interval);
  }, [navigate, requiredRole]);

  return <>{children}</>;
};

export default AuthGuard;