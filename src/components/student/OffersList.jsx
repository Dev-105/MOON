// src/components/student/OffersList.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

const OffersList = () => {
  const [offers, setOffers] = useState([]);
  const [filteredOffers, setFilteredOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [durationMin, setDurationMin] = useState('');
  const [durationMax, setDurationMax] = useState('');
  const [statusFilter, setStatusFilter] = useState('ouverte');
  const [appliedOfferIds, setAppliedOfferIds] = useState([]);
  
  // Get current user (stable state, avoid reparsing on every render)
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch (e) {
      return null;
    }
  });

  // Fetch offers on component mount
  useEffect(() => {
    fetchOffers();
  }, []);

  // Listen for localStorage changes (useful if user logs in/out in another tab)
  useEffect(() => {
    const onStorage = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('user')) || null);
      } catch (e) {
        setUser(null);
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Load student's existing applications to mark applied offers
  useEffect(() => {
    if (user && user.id) {
      (async () => {
        try {
          const resp = await fetch(`http://localhost/mastage/backend/?action=index-candidature&etudiant_id=${user.id}`);
          const d = await resp.json();
          if (d.status === 'success' && d.data) {
            setAppliedOfferIds(d.data.map(c => c.offre_id));
          }
        } catch (err) {
          console.error('Error loading user applications:', err);
        }
      })();
    }
  }, [user?.id]);

  // Filter offers when filters change
  useEffect(() => {
    filterOffers();
  }, [searchTerm, cityFilter, durationMin, durationMax, statusFilter, offers]);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch(
        'http://localhost/mastage/backend/?action=index-offer'
      );
      
      const data = await response.json();
      
      if (data.status === 'success') {
        setOffers(data.data || []);
        setFilteredOffers(data.data || []);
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

  const filterOffers = () => {
    let result = [...offers];
    
    // Filter by status (only open offers by default)
    if (statusFilter) {
      result = result.filter(offer => offer.statut === statusFilter);
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(offer => 
        offer.titre?.toLowerCase().includes(term) ||
        offer.description?.toLowerCase().includes(term) ||
        offer.competences?.toLowerCase().includes(term)
      );
    }
    
    // Filter by city
    if (cityFilter) {
      result = result.filter(offer => 
        offer.ville?.toLowerCase().includes(cityFilter.toLowerCase())
      );
    }
    
    // Filter by duration
    if (durationMin) {
      result = result.filter(offer => 
        offer.duree >= parseInt(durationMin)
      );
    }
    
    if (durationMax) {
      result = result.filter(offer => 
        offer.duree <= parseInt(durationMax)
      );
    }
    
    setFilteredOffers(result);
  };

  const searchOffers = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=search-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          search: searchTerm || null,
          ville: cityFilter || null,
          duree_min: durationMin || null,
          duree_max: durationMax || null,
          statut: statusFilter || null
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        setOffers(data.data || []);
        setFilteredOffers(data.data || []);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const applyToOffer = async (offerId) => {
    if (!user || !user.id) {
      alert('Please login first');
      return;
    }

    // Check if already applied
    try {
      const checkResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-candidature&etudiant_id=${user.id}&offre_id=${offerId}`,
        { method: 'GET', mode: 'cors' }
      );
      const checkData = await checkResponse.json();

      if (checkData.status === 'success' && checkData.data && checkData.data.length > 0) {
        alert('You have already applied to this offer!');
        return;
      }
    } catch (err) {
      console.error('Error checking application:', err);
    }

    // Apply to offer
    if (!window.confirm('Are you sure you want to apply to this internship?')) {
      return;
    }

    try {
      const response = await fetch('http://localhost/mastage/backend/?action=store-candidature', {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          etudiant_id: user.id,
          offre_id: offerId,
          statut: 'en_attente'
        })
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        console.error('Server returned error:', response.status, text);
        alert('Application failed: ' + (text || response.statusText || response.status));
        return;
      }

      const data = await response.json();

      if (data.status === 'success') {
        alert('Application submitted successfully!');
        setAppliedOfferIds(prev => [...prev, offerId]);
        // Refresh offers to update available places
        fetchOffers();
      } else {
        alert('Application failed: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Application network/CORS error:', err);
      alert('Network or CORS error. See console for details.');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setCityFilter('');
    setDurationMin('');
    setDurationMax('');
    setStatusFilter('ouverte');
  };

  const getAvailablePlaces = async (offerId) => {
    try {
      const response = await fetch(
        `http://localhost/mastage/backend/?action=places-offer&offre_id=${offerId}`
      );
      const data = await response.json();
      return data.status === 'success' ? data.data : null;
    } catch (err) {
      return null;
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Internship Offers</h1>
        <p className="text-gray-400">Find and apply to internship opportunities</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-gray-800 rounded-lg p-6 mb-8">
        <form onSubmit={searchOffers} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Search Offers
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Job title, skills..."
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* City Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                City
              </label>
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="Enter city..."
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Duration Filters */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Duration (days)
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  placeholder="Min"
                  className="w-1/2 px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <input
                  type="number"
                  value={durationMax}
                  onChange={(e) => setDurationMax(e.target.value)}
                  placeholder="Max"
                  className="w-1/2 px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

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
                <option value="ouverte">Open</option>
                <option value="fermee">Closed</option>
                <option value="">All</option>
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Reset Filters
            </button>
          </div>
        </form>
      </div>

      {/* Results Count */}
      <div className="flex justify-between items-center mb-4">
        <p className="text-gray-400">
          Showing {filteredOffers.length} of {offers.length} offers
        </p>
        {loading && <LoadingSpinner size="small" />}
      </div>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-gray-400 text-5xl mb-4">📭</div>
          <h3 className="text-xl font-semibold text-white mb-2">No offers found</h3>
          <p className="text-gray-400">Try adjusting your search filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => (
            <div key={offer.id} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700 hover:border-purple-500 transition-colors">
              {/* Offer Header */}
              <div className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-bold text-white">{offer.titre}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    offer.statut === 'ouverte' 
                      ? 'bg-green-900/30 text-green-400 border border-green-700' 
                      : 'bg-red-900/30 text-red-400 border border-red-700'
                  }`}>
                    {offer.statut === 'ouverte' ? 'Open' : 'Closed'}
                  </span>
                </div>
                
                {/* Company Info */}
                {offer.entreprise_nom && (
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-linear-to-r from-purple-600 to-indigo-600 rounded-md flex items-center justify-center mr-3">
                      <span className="text-white font-bold text-sm">
                        {offer.entreprise_nom.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{offer.entreprise_nom}</p>
                      <p className="text-gray-400 text-sm">{offer.ville || 'N/A'}</p>
                    </div>
                  </div>
                )}
                
                {/* Description */}
                <p className="text-gray-300 mb-4 line-clamp-3">
                  {offer.description || 'No description available'}
                </p>
                
                {/* Details */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div>
                    <p className="text-gray-400 text-sm">Duration</p>
                    <p className="text-white font-medium">{offer.duree} days</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Places</p>
                    <p className="text-white font-medium">{offer.nb_places || 1} available</p>
                  </div>
                </div>
                
                {/* Skills */}
                {offer.competences && (
                  <div className="mb-6">
                    <p className="text-gray-400 text-sm mb-2">Required Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {offer.competences.split(',').map((skill, index) => (
                        <span 
                          key={index} 
                          className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Action Button */}
                <button
                  onClick={() => applyToOffer(offer.id)}
                  disabled={offer.statut !== 'ouverte' || appliedOfferIds.includes(offer.id)}
                  className={`w-full py-3 rounded-md font-medium ${
                    offer.statut === 'ouverte'
                      ? 'bg-linear-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white'
                      : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {appliedOfferIds.includes(offer.id) ? 'Already Applied' : (offer.statut === 'ouverte' ? 'Apply Now' : 'Offer Closed')}
                </button>
              </div>
              
              {/* Footer */}
              <div className="bg-gray-900 px-6 py-3 border-t border-gray-700">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">ID: #{offer.id}</span>
                  <span className="text-purple-400">
                    Posted {offer.created_at ? new Date(offer.created_at).toLocaleDateString() : 'Recently'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OffersList;