// src/components/student/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

const StudentDashboard = () => {
  const [user, setUser] = useState(null);
  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Get user from localStorage
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
    
    // Fetch offers and applications
    fetchData(userData.id);
  }, []);

  const fetchData = async (studentId) => {
    try {
      setLoading(true);
      
      // Fetch offers
      const offersResponse = await fetch(
        'http://localhost/mastage/backend/?action=index-offer&statut=ouverte'
      );
      const offersData = await offersResponse.json();
      if (offersData.status === 'success') {
        setOffers(offersData.data || []);
      }
      
      // Fetch student applications
      const appsResponse = await fetch(
        `http://localhost/mastage/backend/?action=student-candidatures&etudiant_id=${studentId}`
      );
      const appsData = await appsResponse.json();
      if (appsData.status === 'success') {
        setApplications(appsData.data || []);
      }
      
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applyToOffer = async (offerId) => {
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
        console.error('Server error applying to offer:', response.status, text);
        alert('Application failed: ' + (text || response.statusText || response.status));
        return;
      }

      const data = await response.json();
      if (data.status === 'success') {
        alert('Application submitted!');
        fetchData(user.id); // Refresh data
      } else {
        alert('Application failed: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Application network/CORS error:', err);
      alert('Network or CORS error. See console for details.');
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <LoadingSpinner size="large" />
    </div>
  );

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-white mb-6">
        Welcome, {user?.first_name}!
      </h1>
      
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-4">
          {error}
        </div>
      )}
      
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-800 p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-purple-400">Available Offers</h3>
          <p className="text-3xl font-bold text-white mt-2">{offers.length}</p>
        </div>
        
        <div className="bg-gray-800 p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-purple-400">My Applications</h3>
          <p className="text-3xl font-bold text-white mt-2">{applications.length}</p>
        </div>
        
        <div className="bg-gray-800 p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-purple-400">Active Internship</h3>
          <p className="text-3xl font-bold text-white mt-2">0</p>
        </div>
      </div>
      
      {/* Recent Offers */}
      <div className="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-white mb-4">Recent Internship Offers</h2>
        <div className="space-y-4">
          {offers.slice(0, 3).map(offer => (
            <div key={offer.id} className="bg-gray-700 p-4 rounded">
              <h3 className="text-lg font-semibold text-white">{offer.titre}</h3>
              <p className="text-gray-300 text-sm">{offer.description?.substring(0, 100)}...</p>
              <button
                onClick={() => applyToOffer(offer.id)}
                className="mt-2 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              >
                Apply Now
              </button>
            </div>
          ))}
        </div>
      </div>
      
      {/* Applications Status */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-bold text-white mb-4">Application Status</h2>
        <div className="space-y-3">
          {applications.map(app => (
            <div key={app.id} className="flex justify-between items-center bg-gray-700 p-4 rounded">
              <span className="text-white">Application #{app.id}</span>
              <span className={`px-3 py-1 rounded ${
                app.statut === 'acceptee' ? 'bg-green-600' :
                app.statut === 'refusee' ? 'bg-red-600' :
                'bg-yellow-600'
              } text-white`}>
                {app.statut}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;