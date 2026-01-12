// src/components/auth/Register.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';
import StudentRegister from './StudentRegister';
import SupervisorRegister from './SupervisorRegister';
import CompanyRegister from './CompanyRegister';

const Register = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState('student'); // student, supervisor, company
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Redirect logged-in users away from the registration pages
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem('user'));
      const token = localStorage.getItem('token');
      if (storedUser && token) {
        const role = (storedUser.role || '').toLowerCase();
        if (role === 'admin') { navigate('/admin/dashboard'); return; }
        if (role === 'encadrant') { navigate('/supervisor/dashboard'); return; }
        if (role === 'etudiant' || role === 'student') { navigate('/student/dashboard'); return; }
        if (role === 'company' || role === 'entreprise' || storedUser.nom) { navigate('/company/dashboard'); return; }
        navigate('/');
      }
    } catch (err) {
      console.error('Error checking stored user for register redirect:', err);
    }
  }, [navigate]);

  // Common registration function
  const handleRegister = async (formData, endpoint) => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`http://localhost/mastage/backend/?action=${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.status === 'success') {
        alert('Registration successful! Please login.');
        navigate('/login');
      } else {
        setError(data.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderRegistrationForm = () => {
    switch (userType) {
      case 'student':
        return <StudentRegister onRegister={handleRegister} loading={loading} />;
      case 'supervisor':
        return <SupervisorRegister onRegister={handleRegister} loading={loading} />;
      case 'company':
        return <CompanyRegister onRegister={handleRegister} loading={loading} />;
      default:
        return <StudentRegister onRegister={handleRegister} loading={loading} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 py-12">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="mx-auto h-16 w-16 bg-linear-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center mb-4">
            <span className="text-white font-bold text-2xl">M</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-2">
            Create Your Account
          </h1>
          <p className="text-gray-400 max-w-md mx-auto">
            Join MAstage platform and start your internship journey
          </p>
        </div>

        {/* User Type Selection */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">I am a...</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setUserType('student')}
              className={`p-6 rounded-lg border-2 transition-all duration-200 ${userType === 'student'
                  ? 'border-purple-500 bg-purple-900/20'
                  : 'border-gray-700 bg-gray-700/50 hover:border-gray-600'
                }`}
            >
              <div className="text-center">
                <div className="text-3xl mb-3">🎓</div>
                <h3 className="text-lg font-semibold text-white mb-2">Student</h3>
                <p className="text-gray-400 text-sm">
                  Looking for internship opportunities
                </p>
              </div>
            </button>

            <button
              onClick={() => setUserType('supervisor')}
              className={`p-6 rounded-lg border-2 transition-all duration-200 ${userType === 'supervisor'
                  ? 'border-purple-500 bg-purple-900/20'
                  : 'border-gray-700 bg-gray-700/50 hover:border-gray-600'
                }`}
            >
              <div className="text-center">
                <div className="text-3xl mb-3">👨‍🏫</div>
                <h3 className="text-lg font-semibold text-white mb-2">Supervisor</h3>
                <p className="text-gray-400 text-sm">
                  Academic supervisor for internships
                </p>
              </div>
            </button>

            <button
              onClick={() => setUserType('company')}
              className={`p-6 rounded-lg border-2 transition-all duration-200 ${userType === 'company'
                  ? 'border-purple-500 bg-purple-900/20'
                  : 'border-gray-700 bg-gray-700/50 hover:border-gray-600'
                }`}
            >
              <div className="text-center">
                <div className="text-3xl mb-3">🏢</div>
                <h3 className="text-lg font-semibold text-white mb-2">Company</h3>
                <p className="text-gray-400 text-sm">
                  Offering internship positions
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded-lg mb-6">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          </div>
        )}

        {/* Registration Form */}
        <div className="bg-gray-800 rounded-xl p-8 shadow-xl">
          {loading && (
            <div className="flex justify-center mb-6">
              <LoadingSpinner size="large" />
            </div>
          )}

          {!loading && renderRegistrationForm()}
        </div>

        {/* Login Link */}
        <div className="text-center mt-8">
          <p className="text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-purple-400 hover:text-purple-300 font-medium">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;