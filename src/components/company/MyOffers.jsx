// src/components/company/MyOffers.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const MyOffers = () => {
  const [offers, setOffers] = useState([]);
  const [filteredOffers, setFilteredOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [applications, setApplications] = useState({});
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    closed: 0,
    totalApplications: 0
  });

  // Form state for create/edit
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    duree: 60,
    competences: '',
    nb_places: 1,
    statut: 'ouverte'
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Get current company
  const company = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (company && company.id) {
      fetchOffers();
    } else {
      setError('Please login as a company');
      setLoading(false);
    }
  }, [company]);

  useEffect(() => {
    filterOffers();
  }, [offers, statusFilter, searchTerm]);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch(
        `http://localhost/mastage/backend/?action=index-offer&entreprise_id=${company.id}`
      );
      
      const data = await response.json();
      
      if (data.status === 'success') {
        const companyOffers = data.data || [];
        setOffers(companyOffers);
        calculateStats(companyOffers);
        
        // Fetch applications for each offer
        fetchApplicationsForOffers(companyOffers);
      } else {
        setError('Failed to load offers');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error fetching offers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchApplicationsForOffers = async (offersList) => {
    const appsMap = {};
    
    for (const offer of offersList) {
      try {
        const response = await fetch(
          `http://localhost/mastage/backend/?action=offer-candidatures&offre_id=${offer.id}`
        );
        const data = await response.json();
        if (data.status === 'success') {
          appsMap[offer.id] = data.data || [];
        }
      } catch (err) {
        console.error(`Error fetching applications for offer ${offer.id}:`, err);
      }
    }
    
    setApplications(appsMap);
  };

  const calculateStats = (offersList) => {
    const total = offersList.length;
    const open = offersList.filter(offer => offer.statut === 'ouverte').length;
    const closed = offersList.filter(offer => offer.statut === 'fermee').length;
    
    // Calculate total applications
    let totalApplications = 0;
    Object.values(applications).forEach(appList => {
      totalApplications += appList.length;
    });
    
    setStats({ total, open, closed, totalApplications });
  };

  const filterOffers = () => {
    let result = [...offers];
    
    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter(offer => offer.statut === statusFilter);
    }
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(offer => 
        offer.titre?.toLowerCase().includes(term) ||
        offer.description?.toLowerCase().includes(term) ||
        offer.competences?.toLowerCase().includes(term)
      );
    }
    
    setFilteredOffers(result);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=store-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entreprise_id: company.id,
          ...formData
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Offer created successfully!');
        setShowCreateModal(false);
        resetForm();
        fetchOffers(); // Refresh offers list
      } else {
        alert('Failed to create offer: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Create offer error:', err);
    }
  };

  const handleEditOffer = (offer) => {
    setSelectedOffer(offer);
    setFormData({
      titre: offer.titre,
      description: offer.description,
      duree: offer.duree,
      competences: offer.competences,
      nb_places: offer.nb_places,
      statut: offer.statut
    });
    setShowEditModal(true);
  };

  const handleUpdateOffer = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedOffer.id,
          ...formData
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Offer updated successfully!');
        setShowEditModal(false);
        resetForm();
        fetchOffers(); // Refresh offers list
      } else {
        alert('Failed to update offer: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Update offer error:', err);
    }
  };

  const handleDeleteOffer = async (offerId) => {
    if (!window.confirm('Are you sure you want to delete this offer? This will also delete all associated applications.')) {
      return;
    }

    try {
      const response = await fetch('http://localhost/mastage/backend/?action=delete-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: offerId })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Offer deleted successfully!');
        fetchOffers(); // Refresh offers list
      } else {
        alert('Failed to delete offer: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Delete offer error:', err);
    }
  };

  const handleToggleStatus = async (offer) => {
    const newStatus = offer.statut === 'ouverte' ? 'fermee' : 'ouverte';
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: offer.id,
          statut: newStatus
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert(`Offer ${newStatus === 'ouverte' ? 'reopened' : 'closed'} successfully!`);
        fetchOffers(); // Refresh offers list
      } else {
        alert('Failed to update offer status');
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Toggle status error:', err);
    }
  };

  const getAvailablePlaces = async (offerId) => {
    try {
      const response = await fetch(
        `http://localhost/mastage/backend/?action=places-offer&offre_id=${offerId}`
      );
      const data = await response.json();
      return data.status === 'success' ? data.data : 0;
    } catch (err) {
      return 0;
    }
  };

  const resetForm = () => {
    setFormData({
      titre: '',
      description: '',
      duree: 60,
      competences: '',
      nb_places: 1,
      statut: 'ouverte'
    });
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSearchTerm('');
  };

  if (loading && offers.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">My Internship Offers</h1>
          <p className="text-gray-400">Create and manage internship offers for students</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="mt-4 md:mt-0 px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700 flex items-center"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create New Offer
        </button>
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
              <span className="text-2xl">📋</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Offers</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-green-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">🔓</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Open Offers</p>
              <p className="text-2xl font-bold text-white">{stats.open}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-red-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">🔒</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Closed Offers</p>
              <p className="text-2xl font-bold text-white">{stats.closed}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-linear-to-br from-blue-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">📨</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Applications</p>
              <p className="text-2xl font-bold text-white">{stats.totalApplications}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-800 rounded-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <option value="ouverte">Open</option>
              <option value="fermee">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Search Offers
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, description, skills..."
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Offers List */}
      {filteredOffers.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-6xl mb-6">📭</div>
          <h3 className="text-2xl font-semibold text-white mb-3">
            {offers.length === 0 ? 'No offers yet' : 'No offers match your filters'}
          </h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {offers.length === 0 
              ? "You haven't created any internship offers yet. Create your first offer to attract talented students!"
              : 'Try adjusting your search filters to see more offers.'
            }
          </p>
          {offers.length === 0 && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              Create Your First Offer
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => {
            const offerApplications = applications[offer.id] || [];
            const pendingApplications = offerApplications.filter(app => app.statut === 'en_attente').length;
            
            return (
              <div key={offer.id} className="bg-gray-800 rounded-lg border border-gray-700 hover:border-purple-500/50 transition-colors">
                {/* Offer Header */}
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-white">{offer.titre}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      offer.statut === 'ouverte' 
                        ? 'bg-green-900/30 text-green-400 border border-green-700' 
                        : 'bg-red-900/30 text-red-400 border border-red-700'
                    }`}>
                      {offer.statut === 'ouverte' ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  
                  {/* Description Preview */}
                  <p className="text-gray-300 text-sm mb-6 line-clamp-3">
                    {offer.description || 'No description provided'}
                  </p>
                  
                  {/* Offer Details */}
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Duration:</span>
                      <span className="text-white">{offer.duree} days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Available Places:</span>
                      <span className="text-white">{offer.nb_places}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Applications:</span>
                      <span className="text-white">
                        {offerApplications.length} total • {pendingApplications} pending
                      </span>
                    </div>
                    {offer.competences && (
                      <div>
                        <span className="text-gray-400 block mb-2">Skills:</span>
                        <div className="flex flex-wrap gap-2">
                          {offer.competences.split(',').slice(0, 3).map((skill, index) => (
                            <span key={index} className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs">
                              {skill.trim()}
                            </span>
                          ))}
                          {offer.competences.split(',').length > 3 && (
                            <span className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs">
                              +{offer.competences.split(',').length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleToggleStatus(offer)}
                      className={`px-4 py-2 rounded-md text-sm font-medium ${
                        offer.statut === 'ouverte'
                          ? 'bg-red-900/30 text-red-400 hover:bg-red-800/30 border border-red-700'
                          : 'bg-green-900/30 text-green-400 hover:bg-green-800/30 border border-green-700'
                      }`}
                    >
                      {offer.statut === 'ouverte' ? 'Close Offer' : 'Reopen Offer'}
                    </button>
                    
                    <button
                      onClick={() => handleEditOffer(offer)}
                      className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 text-sm font-medium"
                    >
                      Edit
                    </button>
                    
                    <button
                      onClick={() => handleDeleteOffer(offer.id)}
                      className="px-4 py-2 bg-red-900/30 text-red-400 rounded-md hover:bg-red-800/30 border border-red-700 text-sm font-medium"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                {/* Footer */}
                <div className="bg-gray-900 px-6 py-4 border-t border-gray-700">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400 text-sm">
                      Created: {offer.created_at ? new Date(offer.created_at).toLocaleDateString() : 'N/A'}
                    </span>
                    <Link
                      to={`/company/applications?offer=${offer.id}`}
                      className="text-purple-400 hover:text-purple-300 text-sm font-medium flex items-center"
                    >
                      View Applications
                      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Offer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Create New Internship Offer</h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleCreateOffer}>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Offer Title *
                    </label>
                    <input
                      type="text"
                      name="titre"
                      value={formData.titre}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="e.g., Web Developer Internship"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Describe the internship position, responsibilities, and what students will learn..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Duration (days) *
                      </label>
                      <input
                        type="number"
                        name="duree"
                        value={formData.duree}
                        onChange={handleInputChange}
                        min="1"
                        max="365"
                        required
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Number of Places *
                      </label>
                      <input
                        type="number"
                        name="nb_places"
                        value={formData.nb_places}
                        onChange={handleInputChange}
                        min="1"
                        max="20"
                        required
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Required Skills
                    </label>
                    <input
                      type="text"
                      name="competences"
                      value={formData.competences}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="e.g., HTML, CSS, JavaScript, React (comma-separated)"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Status
                    </label>
                    <select
                      name="statut"
                      value={formData.statut}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="ouverte">Open (Accepting Applications)</option>
                      <option value="fermee">Closed (No New Applications)</option>
                    </select>
                  </div>

                  <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                      className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                    >
                      Create Offer
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Offer Modal */}
      {showEditModal && selectedOffer && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Edit Internship Offer</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleUpdateOffer}>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Offer Title *
                    </label>
                    <input
                      type="text"
                      name="titre"
                      value={formData.titre}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Duration (days) *
                      </label>
                      <input
                        type="number"
                        name="duree"
                        value={formData.duree}
                        onChange={handleInputChange}
                        min="1"
                        max="365"
                        required
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Number of Places *
                      </label>
                      <input
                        type="number"
                        name="nb_places"
                        value={formData.nb_places}
                        onChange={handleInputChange}
                        min="1"
                        max="20"
                        required
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Required Skills
                    </label>
                    <input
                      type="text"
                      name="competences"
                      value={formData.competences}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="e.g., HTML, CSS, JavaScript, React (comma-separated)"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Status
                    </label>
                    <select
                      name="statut"
                      value={formData.statut}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="ouverte">Open (Accepting Applications)</option>
                      <option value="fermee">Closed (No New Applications)</option>
                    </select>
                  </div>

                  <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        resetForm();
                      }}
                      className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                    >
                      Update Offer
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyOffers;