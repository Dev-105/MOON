// src/components/company/ApplicationsList.jsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const CompanyApplicationsList = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [offerFilter, setOfferFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Selected application for details
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  
  // Get current company (stable reference via state; fallback to localStorage.user)
  const [company, setCompany] = useState(() => {
    const storedCompany = JSON.parse(localStorage.getItem('company') || 'null');
    if (storedCompany && storedCompany.id) return storedCompany;
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    // some company accounts are stored as 'user' (when created via the same model)
    if (user && user.id && user.nom) return user;
    return null;
  });

  useEffect(() => {
    if (company && company.id) {
      fetchData();
    } else {
      setError('Please login to view applications');
      setLoading(false);
    }
  }, [company?.id]);

  // Keep company state in sync if localStorage changes (another tab or after login)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'company' || e.key === 'user') {
        const storedCompany = JSON.parse(localStorage.getItem('company') || 'null');
        if (storedCompany && storedCompany.id) {
          setCompany(storedCompany);
          return;
        }
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        if (user && user.id && user.nom) setCompany(user);
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    filterAndSortApplications();
  }, [applications, statusFilter, offerFilter, sortBy, searchTerm]);

  // Read URL query param ?offer or ?offre and apply it as the offerFilter
  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const offerParam = params.get('offer') ?? params.get('offre');
    if (offerParam) setOfferFilter(offerParam);
  }, [location.search]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch company offers
      const offersResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-offer&entreprise_id=${company.id}`
      );
      const offersData = await offersResponse.json();
      
      let allApplications = [];
      
      if (offersData.status === 'success' && offersData.data) {
        setOffers(offersData.data);
        
        // Fetch applications for each offer
        for (const offer of offersData.data) {
          const appsResponse = await fetch(
            `http://localhost/mastage/backend/?action=offer-candidatures&offre_id=${offer.id}`
          );
          const appsData = await appsResponse.json();
          if (appsData.status === 'success' && appsData.data) {
            allApplications = [...allApplications, ...appsData.data.map(app => ({
              ...app,
              offer_title: offer.titre,
              offer_details: offer
            }))];
          }
        }
      }
      
      setApplications(allApplications);
      
    } catch (err) {
      setError('Failed to load applications data');
      console.error('Applications load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortApplications = () => {
    let result = [...applications];
    
    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter(app => app.statut === statusFilter);
    }
    
    // Apply offer filter
    if (offerFilter !== 'all') {
      result = result.filter(app => app.offre_id === parseInt(offerFilter));
    }
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(app => 
        app.offer_title?.toLowerCase().includes(term) ||
        app.etudiant_nom?.toLowerCase().includes(term) ||
        app.etudiant_email?.toLowerCase().includes(term)
      );
    }
    
    // Apply sorting
    result.sort((a, b) => {
      switch(sortBy) {
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'oldest':
          return new Date(a.created_at) - new Date(b.created_at);
        case 'name':
          return (a.etudiant_nom || '').localeCompare(b.etudiant_nom || '');
        case 'offer':
          return (a.offer_title || '').localeCompare(b.offer_title || '');
        default:
          return 0;
      }
    });
    
    setFilteredApplications(result);
  };

  const handleApplicationAction = async (applicationId, action) => {
    setActionLoading(true);
    
    try {
      const newStatus = action === 'accept' ? 'acceptee' : 'refusee';
      
      const response = await fetch('http://localhost/mastage/backend/?action=update-candidature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: applicationId,
          statut: newStatus
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        // Update local state
        setApplications(applications.map(app => 
          app.id === applicationId ? { ...app, statut: newStatus } : app
        ));
        
        // If accepted, create internship
        if (action === 'accept') {
          const app = applications.find(a => a.id === applicationId);
          if (app) {
            await createInternship(app);
          }
        }
        
        alert(`Application ${action === 'accept' ? 'accepted' : 'rejected'} successfully!`);
        setShowActionModal(false);
      } else {
        alert(`Failed to ${action} application: ${data.message || 'Unknown error'}`);
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Application action error:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const createInternship = async (application) => {
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=store-stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          etudiant_id: application.etudiant_id,
          entreprise_id: company.id,
          offre_id: application.offre_id,
          etat: 'en_cours',
          date_debut: new Date().toISOString().split('T')[0]
        })
      });
      
      const data = await response.json();
      if (data.status === 'success') {
        console.log('Internship created successfully');
      }
    } catch (err) {
      console.error('Error creating internship:', err);
    }
  };

  const getStudentInfo = async (studentId) => {
    try {
      const response = await fetch(
        `http://localhost/mastage/backend/?action=show-user&id=${studentId}`
      );
      const data = await response.json();
      return data.status === 'success' ? data.data : null;
    } catch (err) {
      return null;
    }
  };

  const handleViewDetails = async (application) => {
    setSelectedApplication(application);
    
    // Fetch student details if not already available
    if (!application.student_details) {
      const studentInfo = await getStudentInfo(application.etudiant_id);
      setSelectedApplication({
        ...application,
        student_details: studentInfo
      });
    }
    
    setShowDetailsModal(true);
  };

  const handleViewDetailsAndPrepare = async (application, action) => {
    // Ensure details are loaded, set pending action, and show details modal
    setSelectedApplication(application);
    if (!application.student_details) {
      const studentInfo = await getStudentInfo(application.etudiant_id);
      const updatedApp = { ...application, student_details: studentInfo };
      setSelectedApplication(updatedApp);
      setApplications(prev => prev.map(a => a.id === updatedApp.id ? updatedApp : a));
    }
    setPendingAction(action);
    setShowDetailsModal(true);
  };

  const handlePrepareAction = (application, action) => {
    setSelectedApplication(application);
    setShowActionModal(true);
  }; 

  const getStatusBadge = (status) => {
    const statusConfig = {
      'en_attente': { 
        color: 'yellow', 
        text: 'Pending', 
        icon: '⏳',
        bgColor: 'bg-yellow-900/30',
        borderColor: 'border-yellow-700',
        textColor: 'text-yellow-400'
      },
      'acceptee': { 
        color: 'green', 
        text: 'Accepted', 
        icon: '✅',
        bgColor: 'bg-green-900/30',
        borderColor: 'border-green-700',
        textColor: 'text-green-400'
      },
      'refusee': { 
        color: 'red', 
        text: 'Rejected', 
        icon: '❌',
        bgColor: 'bg-red-900/30',
        borderColor: 'border-red-700',
        textColor: 'text-red-400'
      }
    };
    
    const config = statusConfig[status] || { 
      color: 'gray', 
      text: 'Unknown', 
      icon: '❓',
      bgColor: 'bg-gray-700',
      borderColor: 'border-gray-600',
      textColor: 'text-gray-400'
    };
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.bgColor} ${config.textColor} border ${config.borderColor}`}>
        <span className="mr-2">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const getStats = () => {
    const total = applications.length;
    const pending = applications.filter(app => app.statut === 'en_attente').length;
    const accepted = applications.filter(app => app.statut === 'acceptee').length;
    const rejected = applications.filter(app => app.statut === 'refusee').length;
    
    return { total, pending, accepted, rejected };
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setOfferFilter('all');
    setSortBy('newest');
    setSearchTerm('');
  };

  const stats = getStats();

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
        <h1 className="text-3xl font-bold text-white mb-2">Applications Management</h1>
        <p className="text-gray-400">Review and manage internship applications</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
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

          {/* Offer Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Internship Offer
            </label>
            <select
              value={offerFilter}
              onChange={(e) => setOfferFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Offers</option>
              {offers.map(offer => (
                <option key={offer.id} value={offer.id}>
                  {offer.titre}
                </option>
              ))}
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
              <option value="name">Student Name</option>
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
              placeholder="Student name, email, offer..."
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

      {/* Applications Table */}
      {filteredApplications.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-6xl mb-6">
            {applications.length === 0 ? '📭' : '🔍'}
          </div>
          <h3 className="text-2xl font-semibold text-white mb-3">
            {applications.length === 0 ? 'No applications yet' : 'No applications match your filters'}
          </h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {applications.length === 0 
              ? "Students haven't applied to your offers yet. Promote your offers to receive applications."
              : 'Try adjusting your search filters to see more applications.'
            }
          </p>
          {applications.length === 0 && (
            <Link
              to="/company/offers"
              className="inline-flex items-center px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              View Your Offers
              <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-gray-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-700">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Internship Offer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Applied Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {filteredApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-linear-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold mr-3">
                          {application.etudiant_nom?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <div className="text-white font-medium">
                            {application.etudiant_nom || `Student #${application.etudiant_id}`}
                          </div>
                          <div className="text-gray-400 text-sm">
                            {application.etudiant_email || 'No email provided'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-white">{application.offer_title}</div>
                      <div className="text-gray-400 text-sm">
                        ID: #{application.offre_id}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-gray-300">
                        {application.created_at ? new Date(application.created_at).toLocaleDateString() : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(application.statut)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleViewDetails(application)}
                          className="px-3 py-1 bg-gray-700 text-white rounded text-sm hover:bg-gray-600"
                        >
                          Details
                        </button>
                        
                        {application.statut === 'en_attente' && (
                          <>
                            <button
                              onClick={() => handleViewDetailsAndPrepare(application, 'accept')}
                              className="px-3 py-1 bg-green-900/30 text-green-400 rounded text-sm hover:bg-green-800/30"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleViewDetailsAndPrepare(application, 'reject')}
                              className="px-3 py-1 bg-red-900/30 text-red-400 rounded text-sm hover:bg-red-800/30"
                            >
                              Reject
                            </button>
                          </>
                        )} 
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Details Modal */}
      {showDetailsModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Application Details</h2>
                  <div className="flex items-center">
                    {getStatusBadge(selectedApplication.statut)}
                    <span className="ml-4 text-gray-400">
                      ID: #{selectedApplication.id}
                    </span>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Student Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Student Information</h3>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    {selectedApplication.student_details ? (
                      <div className="space-y-4">
                        <div className="flex items-center">
                          <div className="w-16 h-16 bg-linear-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mr-4">
                            {selectedApplication.student_details.first_name?.charAt(0)}
                            {selectedApplication.student_details.last_name?.charAt(0)}
                          </div>
                          <div>
                            <h4 className="text-xl font-bold text-white">
                              {selectedApplication.student_details.first_name} {selectedApplication.student_details.last_name}
                            </h4>
                            <p className="text-gray-300">{selectedApplication.student_details.email}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-gray-400 text-sm">Phone</p>
                            <p className="text-white">
                              {selectedApplication.student_details.phone || 'Not provided'}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-sm">City</p>
                            <p className="text-white">
                              {selectedApplication.student_details.ville || 'Not provided'}
                            </p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-gray-400 text-sm">Role</p>
                            <p className="text-white">
                              {selectedApplication.student_details.role === 'etudiant' ? 'Student' : 'Other'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="text-gray-400 text-4xl mb-4">👤</div>
                        <p className="text-gray-400">Student details not available</p>
                        <p className="text-gray-400 text-sm mt-2">Student ID: {selectedApplication.etudiant_id}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Offer Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Internship Offer</h3>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <h4 className="text-xl font-bold text-white mb-3">
                      {selectedApplication.offer_title || 'Internship Offer'}
                    </h4>
                    
                    {selectedApplication.offer_details ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-gray-400 text-sm">Duration</p>
                            <p className="text-white">{selectedApplication.offer_details.duree} days</p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-sm">Available Places</p>
                            <p className="text-white">{selectedApplication.offer_details.nb_places}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 text-sm">Status</p>
                            <span className={`px-2 py-1 rounded text-xs ${
                              selectedApplication.offer_details.statut === 'ouverte'
                                ? 'bg-green-900/30 text-green-400'
                                : 'bg-gray-700 text-gray-400'
                            }`}>
                              {selectedApplication.offer_details.statut === 'ouverte' ? 'Open' : 'Closed'}
                            </span>
                          </div>
                          <div>
                            <p className="text-gray-400 text-sm">Created</p>
                            <p className="text-white text-sm">
                              {selectedApplication.offer_details.created_at 
                                ? new Date(selectedApplication.offer_details.created_at).toLocaleDateString()
                                : 'N/A'
                              }
                            </p>
                          </div>
                        </div>
                        
                        {selectedApplication.offer_details.description && (
                          <div>
                            <p className="text-gray-400 text-sm mb-2">Description</p>
                            <p className="text-white text-sm">
                              {selectedApplication.offer_details.description}
                            </p>
                          </div>
                        )}
                        
                        {selectedApplication.offer_details.competences && (
                          <div>
                            <p className="text-gray-400 text-sm mb-2">Required Skills</p>
                            <div className="flex flex-wrap gap-2">
                              {selectedApplication.offer_details.competences.split(',').map((skill, index) => (
                                <span key={index} className="px-2 py-1 bg-gray-600 text-gray-300 rounded text-xs">
                                  {skill.trim()}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-400">Offer details not available</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Application Timeline */}
              <div className="mt-8">
                <h3 className="text-lg font-semibold text-white mb-4">Application Timeline</h3>
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <div className="ml-4">
                      <p className="text-white">Application Submitted</p>
                      <p className="text-gray-400 text-sm">
                        {selectedApplication.created_at 
                          ? new Date(selectedApplication.created_at).toLocaleString()
                          : 'Date not available'
                        }
                      </p>
                    </div>
                  </div>
                  
                  {selectedApplication.statut !== 'en_attente' && (
                    <div className="flex items-center mt-4">
                      <div className={`w-3 h-3 rounded-full ${
                        selectedApplication.statut === 'acceptee' ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <div className="ml-4">
                        <p className="text-white">
                          Application {selectedApplication.statut === 'acceptee' ? 'Accepted' : 'Rejected'}
                        </p>
                        <p className="text-gray-400 text-sm">
                          {selectedApplication.updated_at 
                            ? new Date(selectedApplication.updated_at).toLocaleString()
                            : 'Date not available'
                          }
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700 mt-8">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                >
                  Close
                </button>
                
                {selectedApplication.statut === 'en_attente' && (
                  <>
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handlePrepareAction(selectedApplication, pendingAction || 'accept');
                        setPendingAction(null);
                      }}
                      className="px-6 py-2 bg-green-900/30 text-green-400 rounded-md hover:bg-green-800/30 border border-green-700"
                    >
                      Accept Application
                    </button>
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handlePrepareAction(selectedApplication, pendingAction || 'reject');
                        setPendingAction(null);
                      }}
                      className="px-6 py-2 bg-red-900/30 text-red-400 rounded-md hover:bg-red-800/30 border border-red-700"
                    >
                      Reject Application
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Confirmation Modal */}
      {showActionModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <h3 className="text-xl font-bold text-white mb-4">Confirm Action</h3>
              
              <div className="bg-gray-700/50 rounded-lg p-4 mb-6">
                <p className="text-white mb-2">
                  You are about to <span className="font-semibold">
                    {selectedApplication.statut === 'en_attente' ? 'accept' : 'reject'}
                  </span> this application:
                </p>
                <p className="text-gray-300">
                  Student: {selectedApplication.etudiant_nom || `#${selectedApplication.etudiant_id}`}
                </p>
                <p className="text-gray-300">
                  Offer: {selectedApplication.offer_title}
                </p>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => setShowActionModal(false)}
                  disabled={actionLoading}
                  className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:opacity-50"
                >
                  Cancel
                </button>
                
                <button
                  onClick={() => handleApplicationAction(
                    selectedApplication.id, 
                    selectedApplication.statut === 'en_attente' ? 'accept' : 'reject'
                  )}
                  disabled={actionLoading}
                  className={`px-6 py-2 rounded-md flex items-center ${
                    selectedApplication.statut === 'en_attente'
                      ? 'bg-green-900/30 text-green-400 hover:bg-green-800/30 border border-green-700'
                      : 'bg-red-900/30 text-red-400 hover:bg-red-800/30 border border-red-700'
                  } disabled:opacity-50`}
                >
                  {actionLoading && (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  Confirm {selectedApplication.statut === 'en_attente' ? 'Accept' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyApplicationsList;