// src/components/company/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';
import { Link } from 'react-router-dom';

const CompanyDashboard = () => {
  const [company, setCompany] = useState(null);
  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [internships, setInternships] = useState([]);
  const [stats, setStats] = useState({
    totalOffers: 0,
    activeOffers: 0,
    totalApplications: 0,
    pendingApplications: 0,
    activeInternships: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadCompanyData();
  }, []);

  const loadCompanyData = async () => {
    try {
      setLoading(true);
      
      // Get company from localStorage (fallback to `user` stored on login)
      let storedCompany = null;
      try {
        storedCompany = JSON.parse(localStorage.getItem('company')) || JSON.parse(localStorage.getItem('user')) || null;
      } catch (err) {
        console.error('Error parsing stored company/user:', err);
      }

      // Normalize company object: some backends return `entreprise` role on `user`
      if (!storedCompany || !(storedCompany.id || storedCompany.id === 0)) {
        setError('Company not found. Please login again.');
        setLoading(false);
        return;
      }

      // If the stored object is a user with `role === 'entreprise'` or has `nom`, treat as company
      const role = (storedCompany.role || '').toLowerCase();
      if (!(role === 'entreprise' || storedCompany.nom)) {
        setError('Please login with a company account to view the company dashboard');
        setLoading(false);
        return;
      }

      // Persist a `company` key for older code paths
      try { localStorage.setItem('company', JSON.stringify(storedCompany)); } catch (e) { /* ignore */ }

      setCompany(storedCompany);
      
      // Fetch company offers (fixed query string separator)
      const offersResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-offer&entreprise_id=${storedCompany.id}`
      );
      const offersData = await offersResponse.json();
      
      // Fetch all applications for company's offers
      let allApplications = [];
      let allInternships = [];
      
      if (offersData.status === 'success' && offersData.data) {
        setOffers(offersData.data);
        
        // Get applications for each offer
        for (const offer of offersData.data) {
          const appsResponse = await fetch(
            `http://localhost/mastage/backend/?action=offer-candidatures&offre_id=${offer.id}`
          );
          const appsData = await appsResponse.json();
          if (appsData.status === 'success' && appsData.data) {
            allApplications = [...allApplications, ...appsData.data.map(app => ({
              ...app,
              offer_title: offer.titre
            }))];
          }
          
          // Get internships for this offer
          const internshipsResponse = await fetch(
            `http://localhost/mastage/backend/?action=index-stage&entreprise_id=${storedCompany.id}&offre_id=${offer.id}`
          );
          const internshipsData = await internshipsResponse.json();
          if (internshipsData.status === 'success' && internshipsData.data) {
            allInternships = [...allInternships, ...internshipsData.data];
          }
        }
      }
      
      setApplications(allApplications);
      setInternships(allInternships);
      
      // Calculate statistics
      calculateStats(offersData.data || [], allApplications, allInternships);
      
    } catch (err) {
      setError('Failed to load company data');
      console.error('Company dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (offersList, appsList, internshipsList) => {
    const activeOffers = offersList.filter(offer => offer.statut === 'ouverte').length;
    const pendingApplications = appsList.filter(app => app.statut === 'en_attente').length;
    const activeInternships = internshipsList.filter(intern => intern.etat === 'en_cours').length;
    
    setStats({
      totalOffers: offersList.length,
      activeOffers,
      totalApplications: appsList.length,
      pendingApplications,
      activeInternships
    });
  };

  const handleUpdateOfferStatus = async (offerId, newStatus) => {
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: offerId,
          statut: newStatus
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        // Update local state
        setOffers(offers.map(offer => 
          offer.id === offerId ? { ...offer, statut: newStatus } : offer
        ));
        
        // Recalculate stats
        calculateStats(
          offers.map(offer => offer.id === offerId ? { ...offer, statut: newStatus } : offer),
          applications,
          internships
        );
        
        alert(`Offer ${newStatus === 'ouverte' ? 'opened' : 'closed'} successfully!`);
      } else {
        alert('Failed to update offer status');
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  };

  const handleApplicationAction = async (applicationId, action) => {
    if (!window.confirm(`Are you sure you want to ${action} this application?`)) {
      return;
    }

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
        
        // Recalculate stats
        calculateStats(offers, 
          applications.map(app => app.id === applicationId ? { ...app, statut: newStatus } : app),
          internships
        );
        
        // If accepted, create internship
        if (action === 'accept') {
          const app = applications.find(a => a.id === applicationId);
          if (app) {
            await createInternship(app);
          }
        }
        
        alert(`Application ${action === 'accept' ? 'accepted' : 'rejected'}!`);
      } else {
        alert(`Failed to ${action} application`);
      }
    } catch (err) {
      alert('Network error. Please try again.');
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
        loadCompanyData(); // Refresh data
      }
    } catch (err) {
      console.error('Error creating internship:', err);
    }
  };

  // Fetch candidature details (enriched by backend) and show a confirm with student info
  const fetchCandidatureDetails = async (id) => {
    try {
      const resp = await fetch(`http://localhost/mastage/backend/?action=show-candidature&id=${id}`);
      const d = await resp.json();
      return d.status === 'success' ? d.data : null;
    } catch (err) {
      console.error('Error fetching candidature details:', err);
      return null;
    }
  };

  const handleViewAndConfirm = async (applicationId, action) => {
    const details = await fetchCandidatureDetails(applicationId);
    const name = details?.etudiant_nom || `Student #${details?.etudiant_id || ''}`;
    const email = details?.etudiant_email || '';
    const offer = details?.offer_title ? ` for offer "${details.offer_title}"` : '';

    const ok = window.confirm(
      `Are you sure you want to ${action} the application of ${name}${email ? ' ('+email+')' : ''}${offer}?`
    );

    if (ok) {
      await handleApplicationAction(applicationId, action);
    }
  };

  const getRecentActivity = () => {
    const allActivities = [
      ...offers.map(offer => ({
        type: 'offer',
        action: offer.statut === 'ouverte' ? 'created' : 'closed',
        item: offer.titre,
        date: offer.created_at,
        color: offer.statut === 'ouverte' ? 'green' : 'gray'
      })),
      ...applications.map(app => ({
        type: 'application',
        action: app.statut,
        item: app.offer_title || 'Application',
        date: app.created_at,
        color: app.statut === 'acceptee' ? 'green' : app.statut === 'refusee' ? 'red' : 'yellow'
      }))
    ];
    
    return allActivities
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 text-lg">Please login to view company dashboard</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Company Dashboard</h1>
          <p className="text-gray-400">Welcome back, {company.nom}!</p>
        </div>
        <div className="mt-4 md:mt-0">
          <Link
            to="/company/create-offer"
            className="inline-flex items-center px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Create New Offer
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-700 mb-8">
        <nav className="-mb-px flex space-x-8">
          {['overview', 'offers', 'applications', 'internships'].map((tab) => (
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
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="bg-linear-to-br from-purple-900/30 to-gray-800 border border-purple-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.totalOffers}</div>
              <div className="text-gray-300">Total Offers</div>
            </div>
            
            <div className="bg-linear-to-br from-green-900/30 to-gray-800 border border-green-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.activeOffers}</div>
              <div className="text-gray-300">Active Offers</div>
            </div>
            
            <div className="bg-linear-to-br from-green-900/30 to-gray-800 border border-green-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.totalApplications}</div>
              <div className="text-gray-300">Total Applications</div>
            </div>
            
            <div className="bg-linear-to-br from-yellow-900/30 to-gray-800 border border-yellow-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.pendingApplications}</div>
              <div className="text-gray-300">Pending Applications</div>
            </div>
            
            <div className="bg-linear-to-br from-indigo-900/30 to-gray-800 border border-indigo-700/30 rounded-lg p-6">
              <div className="text-3xl font-bold text-white mb-2">{stats.activeInternships}</div>
              <div className="text-gray-300">Active Internships</div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Recent Offers */}
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Recent Offers</h2>
                <Link 
                  to="/company/offers" 
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  View All →
                </Link>
              </div>
              
              {offers.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-4">📋</div>
                  <p className="text-gray-400">No offers created yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {offers.slice(0, 3).map(offer => (
                    <div key={offer.id} className="bg-gray-700/50 rounded p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-white">{offer.titre}</h3>
                          <p className="text-gray-400 text-sm mt-1">
                            {offer.nb_places} places • {offer.duree} days
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          offer.statut === 'ouverte' 
                            ? 'bg-green-900/30 text-green-400' 
                            : 'bg-gray-700 text-gray-400'
                        }`}>
                          {offer.statut === 'ouverte' ? 'Active' : 'Closed'}
                        </span>
                      </div>
                      <div className="flex space-x-2 mt-3">
                        <button
                          onClick={() => handleUpdateOfferStatus(offer.id, 
                            offer.statut === 'ouverte' ? 'fermee' : 'ouverte'
                          )}
                          className="text-sm px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600"
                        >
                          {offer.statut === 'ouverte' ? 'Close' : 'Reopen'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Applications */}
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Recent Applications</h2>
                <Link 
                  to="/company/applications" 
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  View All →
                </Link>
              </div>
              
              {applications.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-4">📄</div>
                  <p className="text-gray-400">No applications yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.slice(0, 3).map(app => (
                    <div key={app.id} className="bg-gray-700/50 rounded p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-white">{app.offer_title}</h3>
                          <p className="text-gray-400 text-sm mt-1">
                            Applicant #{app.etudiant_id}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          app.statut === 'en_attente' ? 'bg-yellow-900/30 text-yellow-400' :
                          app.statut === 'acceptee' ? 'bg-green-900/30 text-green-400' :
                          'bg-red-900/30 text-red-400'
                        }`}>
                          {app.statut === 'en_attente' ? 'Pending' :
                           app.statut === 'acceptee' ? 'Accepted' : 'Rejected'}
                        </span>
                      </div>
                      {app.statut === 'en_attente' && (
                        <div className="flex space-x-2 mt-3">
                          <button
                            onClick={() => handleViewAndConfirm(app.id, 'accept')}
                            className="text-sm px-3 py-1 bg-green-900/30 text-green-400 rounded hover:bg-green-800/30"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleViewAndConfirm(app.id, 'reject')}
                            className="text-sm px-3 py-1 bg-red-900/30 text-red-400 rounded hover:bg-red-800/30"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-6">Recent Activity</h2>
            <div className="space-y-4">
              {getRecentActivity().length === 0 ? (
                <p className="text-gray-400 text-center py-4">No recent activity</p>
              ) : (
                getRecentActivity().map((activity, index) => (
                  <div key={index} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-4
                      ${activity.color === 'green' ? 'bg-green-900/30' :
                        activity.color === 'red' ? 'bg-red-900/30' :
                        activity.color === 'yellow' ? 'bg-yellow-900/30' :
                        'bg-gray-700'}`}
                    >
                      {activity.type === 'offer' ? '📋' : '📄'}
                    </div>
                    <div className="flex-1">
                      <p className="text-white">
                        {activity.type === 'offer' ? 'Offer' : 'Application'} <span className="font-semibold">{activity.item}</span> was {activity.action}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {activity.date ? new Date(activity.date).toLocaleDateString() : 'Recently'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offers Tab */}
      {activeTab === 'offers' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">Internship Offers</h2>
            <Link
              to="/company/create-offer"
              className="px-6 py-2 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              + New Offer
            </Link>
          </div>
          
          {offers.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-12 text-center">
              <div className="text-gray-400 text-6xl mb-6">📋</div>
              <h3 className="text-2xl font-semibold text-white mb-3">No internship offers yet</h3>
              <p className="text-gray-400 mb-6">Create your first internship offer to start receiving applications</p>
              <Link
                to="/company/create-offer"
                className="inline-flex items-center px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
              >
                Create Your First Offer
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {offers.map(offer => (
                <div key={offer.id} className="bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-white">{offer.titre}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      offer.statut === 'ouverte' 
                        ? 'bg-green-900/30 text-green-400' 
                        : 'bg-gray-700 text-gray-400'
                    }`}>
                      {offer.statut === 'ouverte' ? 'Active' : 'Closed'}
                    </span>
                  </div>
                  
                  <p className="text-gray-300 mb-6 line-clamp-3">{offer.description}</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-gray-400 text-sm">Duration</p>
                      <p className="text-white font-semibold">{offer.duree} days</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Places</p>
                      <p className="text-white font-semibold">{offer.nb_places}</p>
                    </div>
                  </div>
                  
                  {offer.competences && (
                    <div className="mb-6">
                      <p className="text-gray-400 text-sm mb-2">Required Skills</p>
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
                  
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleUpdateOfferStatus(offer.id, 
                        offer.statut === 'ouverte' ? 'fermee' : 'ouverte'
                      )}
                      className={`flex-1 py-2 px-4 rounded ${
                        offer.statut === 'ouverte'
                          ? 'bg-red-900/30 text-red-400 hover:bg-red-800/30'
                          : 'bg-green-900/30 text-green-400 hover:bg-green-800/30'
                      }`}
                    >
                      {offer.statut === 'ouverte' ? 'Close Offer' : 'Reopen Offer'}
                    </button>
                    <Link
                      to={`/company/offer/${offer.id}`}
                      className="flex-1 py-2 px-4 bg-gray-700 text-white rounded text-center hover:bg-gray-600"
                    >
                      View Details
                    </Link>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-700 flex justify-between text-sm text-gray-400">
                    <span>ID: #{offer.id}</span>
                    <span>{offer.created_at ? new Date(offer.created_at).toLocaleDateString() : ''}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Applications Tab */}
      {activeTab === 'applications' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">Applications</h2>
            <div className="text-gray-400">
              {applications.length} total • {stats.pendingApplications} pending
            </div>
          </div>
          
          {applications.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-12 text-center">
              <div className="text-gray-400 text-6xl mb-6">📄</div>
              <h3 className="text-2xl font-semibold text-white mb-3">No applications received</h3>
              <p className="text-gray-400">Applications will appear here once students apply to your offers</p>
            </div>
          ) : (
            <div className="bg-gray-800 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Applicant</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Offer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {applications.map(app => (
                      <tr key={app.id} className="hover:bg-gray-700/50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-white">Student #{app.etudiant_id}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-white">{app.offer_title || 'Offer'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            app.statut === 'en_attente' ? 'bg-yellow-900/30 text-yellow-400' :
                            app.statut === 'acceptee' ? 'bg-green-900/30 text-green-400' :
                            'bg-red-900/30 text-red-400'
                          }`}>
                            {app.statut === 'en_attente' ? 'Pending' :
                             app.statut === 'acceptee' ? 'Accepted' : 'Rejected'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                          {app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {app.statut === 'en_attente' && (
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleApplicationAction(app.id, 'accept')}
                                className="px-3 py-1 bg-green-900/30 text-green-400 rounded text-sm hover:bg-green-800/30"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleApplicationAction(app.id, 'reject')}
                                className="px-3 py-1 bg-red-900/30 text-red-400 rounded text-sm hover:bg-red-800/30"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                          {app.statut !== 'en_attente' && (
                            <span className="text-gray-400 text-sm">Action completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Internships Tab */}
      {activeTab === 'internships' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">Current Internships</h2>
            <div className="text-gray-400">
              {internships.length} total • {stats.activeInternships} active
            </div>
          </div>
          
          {internships.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-12 text-center">
              <div className="text-gray-400 text-6xl mb-6">🎓</div>
              <h3 className="text-2xl font-semibold text-white mb-3">No internships yet</h3>
              <p className="text-gray-400">Internships will appear here once you accept applications</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {internships.map(internship => (
                <div key={internship.id} className="bg-gray-800 rounded-lg border border-gray-700 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">Student #{internship.etudiant_id}</h3>
                      <p className="text-gray-400">{internship.offre_titre}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      internship.etat === 'en_cours' ? 'bg-blue-900/30 text-blue-400' :
                      internship.etat === 'termine' ? 'bg-green-900/30 text-green-400' :
                      'bg-gray-700 text-gray-400'
                    }`}>
                      {internship.etat === 'en_cours' ? 'In Progress' :
                       internship.etat === 'termine' ? 'Completed' : 'Closed'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-gray-400 text-sm">Start Date</p>
                      <p className="text-white">{internship.date_debut || 'Not set'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">End Date</p>
                      <p className="text-white">{internship.date_fin || 'Not set'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Supervisor</p>
                      <p className="text-white">{internship.encadrant_name || 'Not assigned'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Final Grade</p>
                      <p className="text-white text-lg font-bold">
                        {internship.note_finale || 'Not graded'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-3">
                    <button className="flex-1 py-2 px-4 bg-gray-700 text-white rounded hover:bg-gray-600">
                      View Details
                    </button>
                    {internship.etat === 'en_cours' && (
                      <button className="flex-1 py-2 px-4 bg-linear-to-r from-purple-600 to-indigo-600 text-white rounded hover:from-purple-700 hover:to-indigo-700">
                        Add Evaluation
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CompanyDashboard;