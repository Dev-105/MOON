// src/components/student/Profile.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [internships, setInternships] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      
      // Get user from localStorage
      const storedUser = JSON.parse(localStorage.getItem('user'));
      if (!storedUser || !storedUser.id) {
        setError('User not found. Please login again.');
        return;
      }
      
      setUser(storedUser);
      setFormData({
        first_name: storedUser.first_name,
        last_name: storedUser.last_name,
        email: storedUser.email,
        phone: storedUser.phone || '',
        ville: storedUser.ville || ''
      });

      // Fetch applications
      const appsResponse = await fetch(
        `http://localhost/mastage/backend/?action=student-candidatures&etudiant_id=${storedUser.id}`
      );
      const appsData = await appsResponse.json();
      if (appsData.status === 'success') {
        setApplications(appsData.data || []);
      }

      // Fetch internships
      const internshipsResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-stage&etudiant_id=${storedUser.id}`
      );
      const internshipsData = await internshipsResponse.json();
      if (internshipsData.status === 'success') {
        setInternships(internshipsData.data || []);
        
        // Fetch evaluations for each internship
        if (internshipsData.data && internshipsData.data.length > 0) {
          const allEvaluations = [];
          for (const internship of internshipsData.data) {
            const evalResponse = await fetch(
              `http://localhost/mastage/backend/?action=stage-evaluations&stage_id=${internship.id}`
            );
            const evalData = await evalResponse.json();
            if (evalData.status === 'success' && evalData.data) {
              allEvaluations.push(...evalData.data);
            }
          }
          setEvaluations(allEvaluations);
        }
      }

    } catch (err) {
      setError('Failed to load profile data');
      console.error('Profile load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };

  const handleSaveProfile = async () => {
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          ...formData
        })
      });

      const data = await response.json();
      
      if (data.status === 'success') {
        // Update localStorage
        const updatedUser = { ...user, ...formData };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        setEditing(false);
        alert('Profile updated successfully!');
      } else {
        alert('Update failed: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          password: passwordData.newPassword
        })
      });

      const data = await response.json();
      
      if (data.status === 'success') {
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        alert('Password changed successfully!');
      } else {
        alert('Password change failed: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  };

  const calculateStats = () => {
    const totalApplications = applications.length;
    const acceptedApplications = applications.filter(app => app.statut === 'acceptee').length;
    const pendingApplications = applications.filter(app => app.statut === 'en_attente').length;
    const activeInternship = internships.find(intern => intern.etat === 'en_cours');
    const averageGrade = evaluations.length > 0 
      ? (evaluations.reduce((sum, e) => sum + parseFloat(e.note), 0) / evaluations.length).toFixed(1)
      : 'N/A';

    return {
      totalApplications,
      acceptedApplications,
      pendingApplications,
      hasActiveInternship: !!activeInternship,
      averageGrade
    };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 text-lg">Please login to view your profile</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">My Profile</h1>
        <p className="text-gray-400">Manage your account and track your progress</p>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-700 mb-8">
        <nav className="-mb-px flex space-x-8">
          {['overview', 'applications', 'internships', 'settings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`
                py-3 px-1 border-b-2 font-medium text-sm
                ${activeTab === tab
                  ? 'border-purple-500 text-purple-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-600'
                }
              `}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-linear-to-br from-purple-900/30 to-gray-800 border border-purple-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.totalApplications}</div>
              <div className="text-gray-300">Total Applications</div>
            </div>
            
            <div className="bg-linear-to-br from-green-900/30 to-gray-800 border border-green-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.acceptedApplications}</div>
              <div className="text-gray-300">Accepted</div>
            </div>
            
            <div className="bg-linear-to-br from-yellow-900/30 to-gray-800 border border-yellow-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.pendingApplications}</div>
              <div className="text-gray-300">Pending</div>
            </div>
            
            <div className="bg-linear-to-br from-blue-900/30 to-gray-800 border border-blue-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.averageGrade}</div>
              <div className="text-gray-300">Average Grade</div>
            </div>
          </div>

          {/* Profile Card */}
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-2">Personal Information</h2>
                <p className="text-gray-400">Your account details</p>
              </div>
              <button
                onClick={() => setEditing(!editing)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-md"
              >
                {editing ? 'Cancel Edit' : 'Edit Profile'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Avatar and Basic Info */}
              <div className="flex items-start space-x-4 md:col-span-2">
                <div className="w-20 h-20 bg-linear-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{user.first_name} {user.last_name}</h3>
                  <p className="text-gray-400">{user.email}</p>
                  <p className="text-gray-400">Student Account</p>
                </div>
              </div>

              {/* Editable Fields */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">First Name</label>
                {editing ? (
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  />
                ) : (
                  <div className="text-white">{user.first_name}</div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Last Name</label>
                {editing ? (
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  />
                ) : (
                  <div className="text-white">{user.last_name}</div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                {editing ? (
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  />
                ) : (
                  <div className="text-white">{user.email}</div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Phone</label>
                {editing ? (
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  />
                ) : (
                  <div className="text-white">{user.phone || 'Not provided'}</div>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-1">City</label>
                {editing ? (
                  <input
                    type="text"
                    name="ville"
                    value={formData.ville}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  />
                ) : (
                  <div className="text-white">{user.ville || 'Not provided'}</div>
                )}
              </div>
            </div>

            {editing && (
              <div className="mt-6">
                <button
                  onClick={handleSaveProfile}
                  className="px-6 py-2 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Applications Tab */}
      {activeTab === 'applications' && (
        <div className="bg-gray-800 rounded-lg overflow-hidden">
          <div className="p-6">
            <h2 className="text-xl font-bold text-white mb-4">My Applications</h2>
            
            {applications.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-5xl mb-4">📄</div>
                <h3 className="text-lg font-semibold text-white mb-2">No applications yet</h3>
                <p className="text-gray-400">Apply to internship offers to see them here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Offer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-white">{app.offre_titre || 'Offer #' + app.offre_id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-gray-300">{app.entreprise_nom || 'Company'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            app.statut === 'acceptee' ? 'bg-green-900/30 text-green-400' :
                            app.statut === 'refusee' ? 'bg-red-900/30 text-red-400' :
                            'bg-yellow-900/30 text-yellow-400'
                          }`}>
                            {app.statut === 'acceptee' ? 'Accepted' :
                             app.statut === 'refusee' ? 'Rejected' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                          {app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Internships Tab */}
      {activeTab === 'internships' && (
        <div className="space-y-6">
          {internships.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-8 text-center">
              <div className="text-gray-400 text-5xl mb-4">🎓</div>
              <h3 className="text-xl font-semibold text-white mb-2">No internships yet</h3>
              <p className="text-gray-400">Once your application is accepted, your internship will appear here</p>
            </div>
          ) : (
            internships.map((internship) => (
              <div key={internship.id} className="bg-gray-800 rounded-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{internship.offre_titre || 'Internship'}</h3>
                    <p className="text-gray-400">{internship.entreprise_nom}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    internship.etat === 'en_cours' ? 'bg-blue-900/30 text-blue-400' :
                    internship.etat === 'termine' ? 'bg-green-900/30 text-green-400' :
                    'bg-gray-700 text-gray-400'
                  }`}>
                    {internship.etat === 'en_cours' ? 'In Progress' :
                     internship.etat === 'termine' ? 'Completed' : 'Closed'}
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-gray-400 text-sm">Start Date</p>
                    <p className="text-white">{internship.date_debut || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">End Date</p>
                    <p className="text-white">{internship.date_fin || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Final Grade</p>
                    <p className="text-white text-xl font-bold">
                      {internship.note_finale || 'Not graded'}
                    </p>
                  </div>
                </div>
                
                {/* Supervisor Info */}
                {internship.encadrant_name && (
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <p className="text-gray-400 text-sm mb-2">Supervisor</p>
                    <p className="text-white">{internship.encadrant_name}</p>
                  </div>
                )}
              </div>
            ))
          )}
          
          {/* Evaluations Section */}
          {evaluations.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-bold text-white mb-4">My Evaluations</h3>
              <div className="space-y-4">
                {evaluations.map((evalItem) => (
                  <div key={evalItem.id} className="bg-gray-700/50 rounded p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-white font-medium">
                          {evalItem.type === 'entreprise' ? 'Company Evaluation' : 'Academic Evaluation'}
                        </p>
                        <p className="text-gray-300 text-sm">{evalItem.commentaire}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-white">{evalItem.note}/20</p>
                        <p className="text-gray-400 text-sm">
                          {evalItem.created_at ? new Date(evalItem.created_at).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Change Password */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">Change Password</h2>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Current Password</label>
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">New Password</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                />
              </div>
              <button
                onClick={handleChangePassword}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
              >
                Change Password
              </button>
            </div>
          </div>

          {/* Account Actions */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">Account Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
                    // Add delete account functionality here
                    alert('Account deletion feature would be implemented here');
                  }
                }}
                className="px-6 py-2 bg-red-900/30 border border-red-700 text-red-400 rounded-md hover:bg-red-800/30"
              >
                Delete Account
              </button>
              
              <button
                onClick={() => {
                  localStorage.clear();
                  window.location.href = '/login';
                }}
                className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;