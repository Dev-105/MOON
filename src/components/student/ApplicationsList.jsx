// src/components/student/ApplicationsList.jsx
import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const ApplicationsList = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0
  });

  // Get current user (stable reference from state to avoid re-running effects on every render)
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  // Update user if localStorage changes (e.g., login/logout in another tab)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'user') {
        try {
          setUser(JSON.parse(e.newValue));
        } catch {
          setUser(null);
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (user && user.id) {
      fetchApplications();
    } else {
      setError('Please login to view applications');
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    filterAndSortApplications();
  }, [applications, statusFilter, sortBy, searchTerm]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch(
        `http://localhost/mastage/backend/?action=student-candidatures&etudiant_id=${user.id}`
      );
      
      const data = await response.json();
      
      if (data.status === 'success') {
        const apps = data.data || [];
        setApplications(apps);
        calculateStats(apps);
      } else {
        setError('Failed to load applications');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error fetching applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (apps) => {
    const stats = {
      total: apps.length,
      pending: apps.filter(app => app.statut === 'en_attente').length,
      accepted: apps.filter(app => app.statut === 'acceptee').length,
      rejected: apps.filter(app => app.statut === 'refusee').length
    };
    setStats(stats);
  };

  const filterAndSortApplications = () => {
    let result = [...applications];
    
    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter(app => app.statut === statusFilter);
    }
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(app => 
        app.offre_titre?.toLowerCase().includes(term) ||
        app.entreprise_nom?.toLowerCase().includes(term) ||
        app.entreprise_ville?.toLowerCase().includes(term)
      );
    }
    
    // Apply sorting
    result.sort((a, b) => {
      switch(sortBy) {
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'oldest':
          return new Date(a.created_at) - new Date(b.created_at);
        case 'company':
          return (a.entreprise_nom || '').localeCompare(b.entreprise_nom || '');
        case 'offer':
          return (a.offre_titre || '').localeCompare(b.offre_titre || '');
        default:
          return 0;
      }
    });
    
    setFilteredApplications(result);
  };

  const handleViewDetails = async (application) => {
    setSelectedApplication(application);
    
    // If offer details not available, fetch them
    if (!application.offre_details) {
      try {
        const response = await fetch(
          `http://localhost/mastage/backend/?action=show-offer&id=${application.offre_id}`
        );
        const data = await response.json();
        if (data.status === 'success') {
          const updatedApp = {
            ...application,
            offre_details: data.data
          };

          // Update selected application and also persist details in the applications list
          setSelectedApplication(updatedApp);
          setApplications(prev => prev.map(app => app.id === updatedApp.id ? updatedApp : app));
          return;
        }
      } catch (err) {
        console.error('Error fetching offer details:', err);
      }
    }
    // If we already have details, just set selected application
    setSelectedApplication(application);
    
    setShowDetailsModal(true);
  };

  const handleWithdrawApplication = async (applicationId) => {
    if (!window.confirm('Are you sure you want to withdraw this application? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('http://localhost/mastage/backend/?action=delete-candidature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: applicationId })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        // Remove from local state
        setApplications(applications.filter(app => app.id !== applicationId));
        alert('Application withdrawn successfully!');
      } else {
        alert('Failed to withdraw application: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Withdrawal error:', err);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'en_attente': { color: 'yellow', text: 'Pending', icon: '⏳' },
      'acceptee': { color: 'green', text: 'Accepted', icon: '✅' },
      'refusee': { color: 'red', text: 'Rejected', icon: '❌' }
    };
    
    const config = statusConfig[status] || { color: 'gray', text: 'Unknown', icon: '❓' };
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-${config.color}-900/30 text-${config.color}-400 border border-${config.color}-700`}>
        <span className="mr-2">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const getDaysAgo = (dateString) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSortBy('newest');
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">My Applications</h1>
        <p className="text-gray-400">Track and manage your internship applications</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-purple-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">📄</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-yellow-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">⏳</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Pending</p>
              <p className="text-2xl font-bold text-white">{stats.pending}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-green-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">✅</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Accepted</p>
              <p className="text-2xl font-bold text-white">{stats.accepted}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-red-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">❌</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Rejected</p>
              <p className="text-2xl font-bold text-white">{stats.rejected}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-gray-800 rounded-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Status</option>
              <option value="en_attente">Pending</option>
              <option value="acceptee">Accepted</option>
              <option value="refusee">Rejected</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="company">Company Name</option>
              <option value="offer">Offer Title</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Search
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Company, offer title, city..."
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <p className="text-gray-400">
            Showing {filteredApplications.length} of {applications.length} applications
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Applications List */}
      {filteredApplications.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-6xl mb-6">📭</div>
          <h3 className="text-2xl font-semibold text-white mb-3">
            {applications.length === 0 ? 'No applications yet' : 'No applications match your filters'}
          </h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {applications.length === 0 
              ? "You haven't applied to any internship offers yet. Browse available offers and apply!"
              : 'Try adjusting your search filters to see more applications.'
            }
          </p>
          {applications.length === 0 && (
            <NavLink
              to="/student/offers"
              className="inline-flex items-center px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              Browse Internship Offers
              <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </NavLink>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((application) => (
            <div 
              key={application.id} 
              className="bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
            >
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                  <div className="mb-4 md:mb-0">
                    <h3 className="text-xl font-bold text-white mb-2">
                      {application.offre_titre || `Application #${application.id}`}
                    </h3>
                    <div className="flex items-center text-gray-400">
                      <div className="w-6 h-6 bg-gray-700 rounded-full flex items-center justify-center mr-2">
                        <span className="text-xs">🏢</span>
                      </div>
                      <span>{application.entreprise_nom || 'Company'}</span>
                      {application.entreprise_ville && (
                        <>
                          <span className="mx-2">•</span>
                          <span>{application.entreprise_ville}</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {getStatusBadge(application.statut)}
                    <span className="text-gray-400 text-sm">
                      {getDaysAgo(application.created_at)}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div>
                    <p className="text-gray-400 text-sm">Application ID</p>
                    <p className="text-white font-mono">#{application.id}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Applied Date</p>
                    <p className="text-white">
                      {application.created_at ? new Date(application.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Last Updated</p>
                    <p className="text-white">
                      {application.updated_at ? new Date(application.updated_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
                
                <div className="flex space-x-4">
                  <button
                    onClick={() => handleViewDetails(application)}
                    className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    View Details
                  </button>
                  
                  {application.statut === 'en_attente' && (
                    <button
                      onClick={() => handleWithdrawApplication(application.id)}
                      className="px-4 py-2 bg-red-900/30 text-red-400 rounded-md hover:bg-red-800/30 focus:outline-none focus:ring-2 focus:ring-red-500 border border-red-700"
                    >
                      Withdraw
                    </button>
                  )}
                  
                  {application.statut === 'acceptee' && (
                    <span className="inline-flex items-center px-4 py-2 bg-green-900/30 text-green-400 rounded-md border border-green-700">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Internship Available
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Application Details Modal */}
      {showDetailsModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">
                    {selectedApplication.offre_titre || 'Application Details'}
                  </h2>
                  <div className="flex items-center text-gray-400">
                    <div className="w-8 h-8 bg-linear-to-r from-purple-600 to-indigo-600 rounded-md flex items-center justify-center mr-3">
                      <span className="text-white font-bold">
                        {selectedApplication.entreprise_nom?.charAt(0) || 'C'}
                      </span>
                    </div>
                    <div>
                      <p className="text-white">{selectedApplication.entreprise_nom || 'Company'}</p>
                      <p className="text-sm">{selectedApplication.entreprise_ville || ''}</p>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Status Badge */}
              <div className="mb-6">
                {getStatusBadge(selectedApplication.statut)}
              </div>

              {/* Application Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Application Information</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-gray-400 text-sm">Application ID</p>
                      <p className="text-white">#{selectedApplication.id}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Applied On</p>
                      <p className="text-white">
                        {selectedApplication.created_at ? new Date(selectedApplication.created_at).toLocaleString() : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Last Updated</p>
                      <p className="text-white">
                        {selectedApplication.updated_at ? new Date(selectedApplication.updated_at).toLocaleString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Company Info */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Company Information</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-gray-400 text-sm">Company Name</p>
                      <p className="text-white">{selectedApplication.entreprise_nom || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Location</p>
                      <p className="text-white">{selectedApplication.entreprise_ville || 'N/A'}</p>
                    </div>
                    {selectedApplication.entreprise_email && (
                      <div>
                        <p className="text-gray-400 text-sm">Contact Email</p>
                        <p className="text-white">{selectedApplication.entreprise_email}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Offer Details */}
              {selectedApplication.offre_details && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-white mb-4">Offer Details</h3>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-white mb-3">{selectedApplication.offre_details.description}</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-gray-400 text-sm">Duration</p>
                        <p className="text-white">{selectedApplication.offre_details.duree} days</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Available Places</p>
                        <p className="text-white">{selectedApplication.offre_details.nb_places}</p>
                      </div>
                      {selectedApplication.offre_details.competences && (
                        <div className="col-span-2">
                          <p className="text-gray-400 text-sm mb-2">Required Skills</p>
                          <div className="flex flex-wrap gap-2">
                            {selectedApplication.offre_details.competences.split(',').map((skill, index) => (
                              <span key={index} className="px-3 py-1 bg-gray-600 text-gray-300 rounded-full text-sm">
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                >
                  Close
                </button>
                
                {selectedApplication.statut === 'en_attente' && (
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure you want to withdraw this application?')) {
                        handleWithdrawApplication(selectedApplication.id);
                        setShowDetailsModal(false);
                      }
                    }}
                    className="px-6 py-2 bg-red-900/30 text-red-400 rounded-md hover:bg-red-800/30 border border-red-700"
                  >
                    Withdraw Application
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationsList;