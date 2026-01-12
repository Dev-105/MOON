// src/components/auth/Login.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    userType: 'student' // student, supervisor, admin, company
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Check for saved credentials
  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedUserType = localStorage.getItem('rememberedUserType');
    if (savedEmail && savedUserType) {
      setFormData({
        ...formData,
        email: savedEmail,
        userType: savedUserType
      });
      setRememberMe(true);
    }
  }, []);

  // If the user is already logged in, redirect them away from the login page
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem('user'));
      const token = localStorage.getItem('token');
      if (storedUser && token) {
        // redirectUser is defined below and will navigate to the appropriate dashboard
        redirectUser(storedUser.role, storedUser);
      }
    } catch (err) {
      // If parsing fails, ignore and allow login
      console.error('Error checking stored user for login redirect:', err);
    }
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (error) setError('');
  };

  const validateForm = () => {
    if (!formData.email.trim()) {
      setError('Email is required');
      return false;
    }
    
    if (!formData.email.includes('@')) {
      setError('Please enter a valid email address');
      return false;
    }
    
    if (!formData.password) {
      setError('Password is required');
      return false;
    }
    
    return true;
  };

  const determineUserType = (email) => {
    // You can implement logic to determine user type from email
    // For now, we'll use the selected userType from form
    return formData.userType;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    setError('');

    // Save remember me preferences
    if (rememberMe) {
      localStorage.setItem('rememberedEmail', formData.email);
      localStorage.setItem('rememberedUserType', formData.userType);
    } else {
      localStorage.removeItem('rememberedEmail');
      localStorage.removeItem('rememberedUserType');
    }

    try {
      let endpoint = '';
      let requestData = {};
      
      // Determine which endpoint to use based on user type
      if (formData.userType === 'company') {
        endpoint = '?action=login'; // Company login uses same endpoint but different role
        requestData = {
          email: formData.email,
          password: formData.password,
          role: 'company'
        };
      } else {
        endpoint = '?action=login';
        requestData = {
          email: formData.email,
          password: formData.password
        };
      }

      const response = await fetch(`http://localhost/mastage/backend/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });

      const data = await response.json();

      if (data.status === 'success') {
        const userData = data.data;
        
        // Store user data
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('token', 'user-token-' + Date.now()); // Simulated token
        
        // Store login timestamp
        localStorage.setItem('lastLogin', new Date().toISOString());
        
        // Redirect based on role
        redirectUser(userData.role || formData.userType, userData);
        
      } else {
        setError(data.message || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const redirectUser = (role, userData) => {
    // Normalize backend role names to frontend role categories
    const normalizedRole = (role || '').toLowerCase();

    if (normalizedRole === 'admin') {
      navigate('/admin/dashboard');
      return;
    }

    if (normalizedRole === 'encadrant') {
      navigate('/supervisor/dashboard');
      return;
    }

    if (normalizedRole === 'etudiant' || normalizedRole === 'student') {
      navigate('/student/dashboard');
      return;
    }

    // Handle company backends which may use 'entreprise' as role
    if (normalizedRole === 'company' || normalizedRole === 'entreprise' || userData?.nom) {
      navigate('/company/dashboard');
      return;
    }

    // Fallback
    navigate('/login');
  };

  const handleForgotPassword = () => {
    alert('Password reset feature would be implemented here. Please contact administrator.');
  };

  const handleDemoLogin = (userType) => {
    const demoCredentials = {
      student: { email: 'student@example.com', password: 'password123' },
      supervisor: { email: 'encadrant@example.com', password: 'password123' },
      admin: { email: 'admin@example.com', password: 'password123' },
      company: { email: 'contact@techcorp.com', password: 'password123' }
    };
    
    setFormData({
      ...formData,
      email: demoCredentials[userType].email,
      password: demoCredentials[userType].password,
      userType: userType
    });
    
    // Auto login after setting credentials
    setTimeout(() => {
      document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 100);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-900 via-purple-900/20 to-gray-900 flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        {/* Logo/Header */}
        <div className="text-center mb-10">
          <div className="mx-auto h-20 w-20 bg-linear-to-r from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20 mb-6">
            <span className="text-white font-bold text-3xl">M</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-3 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
            Welcome Back
          </h1>
          <p className="text-gray-400">
            Sign in to your MAstage account
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-700/50 rounded-2xl shadow-2xl p-8">
          {/* User Type Selection */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              I am a...
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: 'student', label: 'Student', icon: '🎓' },
                { value: 'supervisor', label: 'Supervisor', icon: '👨‍🏫' },
                { value: 'admin', label: 'Admin', icon: '⚙️' },
                { value: 'company', label: 'Company', icon: '🏢' }
              ].map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setFormData({...formData, userType: type.value})}
                  className={`p-3 rounded-xl border-2 transition-all duration-200 ${formData.userType === type.value
                      ? 'border-purple-500 bg-purple-900/20 shadow-lg shadow-purple-500/10'
                      : 'border-gray-700 bg-gray-700/30 hover:border-gray-600 hover:bg-gray-700/50'
                    }`}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">{type.icon}</div>
                    <span className={`text-sm font-medium ${formData.userType === type.value ? 'text-white' : 'text-gray-400'}`}>
                      {type.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10 w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl shadow-sm placeholder-gray-500 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl shadow-sm placeholder-gray-500 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                  placeholder="••••••••"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm text-gray-400 hover:text-gray-300"
                  >
                    Forgot?
                  </button>
                </div>
              </div>
            </div>

            {/* Remember Me & Error */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 bg-gray-700 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-300">
                  Remember me
                </label>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl bg-red-900/20 border border-red-700/50 p-4 animate-pulse">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-300">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className={`w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-gray-900 transform hover:-translate-y-0.5 transition-all duration-200 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {loading ? (
                  <div className="flex items-center">
                    <LoadingSpinner size="small" color="white" />
                    <span className="ml-3">Signing in...</span>
                  </div>
                ) : 'Sign in'}
              </button>
            </div>
          </form>

          {/* Demo Credentials */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700/50"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-gray-800 text-gray-500">
                  Quick Login
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
              <button
                onClick={() => handleDemoLogin('student')}
                className="px-4 py-2 bg-gray-700/50 text-gray-300 rounded-lg hover:bg-gray-700 text-sm transition-colors"
              >
                Student Demo
              </button>
              <button
                onClick={() => handleDemoLogin('supervisor')}
                className="px-4 py-2 bg-gray-700/50 text-gray-300 rounded-lg hover:bg-gray-700 text-sm transition-colors"
              >
                Supervisor Demo
              </button>
              <button
                onClick={() => handleDemoLogin('admin')}
                className="px-4 py-2 bg-gray-700/50 text-gray-300 rounded-lg hover:bg-gray-700 text-sm transition-colors"
              >
                Admin Demo
              </button>
              <button
                onClick={() => handleDemoLogin('company')}
                className="px-4 py-2 bg-gray-700/50 text-gray-300 rounded-lg hover:bg-gray-700 text-sm transition-colors"
              >
                Company Demo
              </button>
            </div>
          </div>

          {/* Register Link */}
          <div className="mt-8 text-center">
            <p className="text-gray-400">
              Don't have an account?{' '}
              <Link 
                to="/register" 
                className="font-medium text-purple-400 hover:text-purple-300 transition-colors"
              >
                Create one now
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-gray-500 text-sm">
            © 2024 MAstage Internship Platform. All rights reserved.
          </p>
          <div className="mt-2">
            <button className="text-gray-500 hover:text-gray-400 text-sm mx-2">
              Privacy Policy
            </button>
            <span className="text-gray-600">•</span>
            <button className="text-gray-500 hover:text-gray-400 text-sm mx-2">
              Terms of Service
            </button>
            <span className="text-gray-600">•</span>
            <button className="text-gray-500 hover:text-gray-400 text-sm mx-2">
              Contact Support
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;