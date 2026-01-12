// src/components/supervisor/InternshipsList.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

const InternshipsList = () => {
  const [internships, setInternships] = useState([]);
  const [filteredInternships, setFilteredInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    closed: 0
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Evaluation form
  const [evaluationForm, setEvaluationForm] = useState({
    type: 'pedagogique',
    note: '',
    commentaire: ''
  });

  // Get current supervisor
  const supervisor = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (supervisor && supervisor.id) {
      fetchInternships();
    } else {
      setError('Please login as a supervisor');
      setLoading(false);
    }
  }, [supervisor]);

  useEffect(() => {
    filterInternships();
  }, [internships, statusFilter, searchTerm]);

  const fetchInternships = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch internships assigned to this supervisor
      const response = await fetch(
        `http://localhost/mastage/backend/?action=index-stage&encadrant_id=${supervisor.id}`
      );
      
      const data = await response.json();
      
      if (data.status === 'success') {
        const supervisorInternships = data.data || [];
        setInternships(supervisorInternships);
        calculateStats(supervisorInternships);
        
        // Fetch additional details for each internship
        fetchInternshipDetails(supervisorInternships);
      } else {
        setError('Failed to load internships');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error fetching internships:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInternshipDetails = async (internshipsList) => {
    const updatedInternships = [...internshipsList];
    
    for (let i = 0; i < updatedInternships.length; i++) {
      try {
        // Fetch student details
        if (updatedInternships[i].etudiant_id) {
          const studentResponse = await fetch(
            `http://localhost/mastage/backend/?action=show-user&id=${updatedInternships[i].etudiant_id}`
          );
          const studentData = await studentResponse.json();
          if (studentData.status === 'success') {
            updatedInternships[i].student = studentData.data;
          }
        }
        
        // Fetch company details
        if (updatedInternships[i].entreprise_id) {
          const companyResponse = await fetch(
            `http://localhost/mastage/backend/?action=show-company&id=${updatedInternships[i].entreprise_id}`
          );
          const companyData = await companyResponse.json();
          if (companyData.status === 'success') {
            updatedInternships[i].company = companyData.data;
          }
        }
        
        // Fetch offer details
        if (updatedInternships[i].offre_id) {
          const offerResponse = await fetch(
            `http://localhost/mastage/backend/?action=show-offer&id=${updatedInternships[i].offre_id}`
          );
          const offerData = await offerResponse.json();
          if (offerData.status === 'success') {
            updatedInternships[i].offer = offerData.data;
          }
        }
        
        // Fetch evaluations
        const evalResponse = await fetch(
          `http://localhost/mastage/backend/?action=stage-evaluations&stage_id=${updatedInternships[i].id}`
        );
        const evalData = await evalResponse.json();
        if (evalData.status === 'success') {
          updatedInternships[i].evaluations = evalData.data || [];
        }
        
      } catch (err) {
        console.error(`Error fetching details for internship ${updatedInternships[i].id}:`, err);
      }
    }
    
    setInternships(updatedInternships);
  };

  const calculateStats = (internshipsList) => {
    const stats = {
      total: internshipsList.length,
      inProgress: internshipsList.filter(intern => intern.etat === 'en_cours').length,
      completed: internshipsList.filter(intern => intern.etat === 'termine').length,
      closed: internshipsList.filter(intern => intern.etat === 'cloture').length
    };
    setStats(stats);
  };

  const filterInternships = () => {
    let result = [...internships];
    
    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter(intern => intern.etat === statusFilter);
    }
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(intern => 
        (intern.student?.first_name?.toLowerCase().includes(term) ||
         intern.student?.last_name?.toLowerCase().includes(term) ||
         intern.company?.nom?.toLowerCase().includes(term) ||
         intern.offer?.titre?.toLowerCase().includes(term))
      );
    }
    
    setFilteredInternships(result);
  };

  const handleViewDetails = (internship) => {
    setSelectedInternship(internship);
    setShowDetailsModal(true);
  };

  const handleStartEvaluation = (internship) => {
    setSelectedInternship(internship);
    setEvaluationForm({
      type: 'pedagogique',
      note: '',
      commentaire: ''
    });
    setShowEvaluationModal(true);
  };

  const handleEvaluationChange = (e) => {
    setEvaluationForm({
      ...evaluationForm,
      [e.target.name]: e.target.value
    });
  };

  const submitEvaluation = async (e) => {
    e.preventDefault();
    
    if (!selectedInternship) return;
    
    // Validate note
    const note = parseFloat(evaluationForm.note);
    if (isNaN(note) || note < 0 || note > 20) {
      alert('Please enter a valid grade between 0 and 20');
      return;
    }
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=store-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage_id: selectedInternship.id,
          type: evaluationForm.type,
          note: note,
          commentaire: evaluationForm.commentaire || null
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Evaluation submitted successfully!');
        setShowEvaluationModal(false);
        fetchInternships(); // Refresh data
      } else {
        alert('Failed to submit evaluation: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Evaluation error:', err);
    }
  };

  const handleUpdateInternship = async (internshipId, updates) => {
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: internshipId,
          ...updates
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Internship updated successfully!');
        fetchInternships(); // Refresh data
      } else {
        alert('Failed to update internship: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Update error:', err);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'en_cours': { color: 'blue', text: 'In Progress', icon: '🔄' },
      'termine': { color: 'green', text: 'Completed', icon: '✅' },
      'cloture': { color: 'gray', text: 'Closed', icon: '🔒' }
    };
    
    const config = statusConfig[status] || { color: 'gray', text: 'Unknown', icon: '❓' };
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-${config.color}-900/30 text-${config.color}-400 border border-${config.color}-700`}>
        <span className="mr-2">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const calculateDaysRemaining = (endDate) => {
    if (!endDate) return 'N/A';
    
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Ended';
    if (diffDays === 0) return 'Ends today';
    if (diffDays === 1) return '1 day left';
    return `${diffDays} days left`;
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSearchTerm('');
  };

  if (loading && internships.length === 0) {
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
        <h1 className="text-3xl font-bold text-white mb-2">My Internships</h1>
        <p className="text-gray-400">Manage and evaluate internships under your supervision</p>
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
            <div className="w-12 h-12 bg-gradient-to-br from-purple-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">🎓</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Total Internships</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">🔄</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">In Progress</p>
              <p className="text-2xl font-bold text-white">{stats.inProgress}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-green-900/30 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">✅</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Completed</p>
              <p className="text-2xl font-bold text-white">{stats.completed}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-800 rounded-lg flex items-center justify-center mr-4">
              <span className="text-2xl">🔒</span>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Closed</p>
              <p className="text-2xl font-bold text-white">{stats.closed}</p>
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
              <option value="en_cours">In Progress</option>
              <option value="termine">Completed</option>
              <option value="cloture">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Search
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Student name, company, or offer..."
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

      {/* Internships List */}
      {filteredInternships.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-6xl mb-6">📭</div>
          <h3 className="text-2xl font-semibold text-white mb-3">
            {internships.length === 0 ? 'No internships assigned' : 'No internships match your filters'}
          </h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {internships.length === 0 
              ? "You haven't been assigned any internships yet. Check back later or contact the administrator."
              : 'Try adjusting your search filters to see more internships.'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredInternships.map((internship) => (
            <div key={internship.id} className="bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors">
              <div className="p-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                  <div className="mb-4 md:mb-0">
                    <h3 className="text-xl font-bold text-white mb-2">
                      {internship.offer?.titre || 'Internship'} - {internship.company?.nom || 'Company'}
                    </h3>
                    <div className="flex items-center text-gray-400">
                      <div className="w-6 h-6 bg-gray-700 rounded-full flex items-center justify-center mr-2">
                        <span className="text-xs">👨‍🎓</span>
                      </div>
                      <span>{internship.student?.first_name} {internship.student?.last_name}</span>
                      {internship.student?.specialite && (
                        <>
                          <span className="mx-2">•</span>
                          <span>{internship.student.specialite}</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {getStatusBadge(internship.etat)}
                    <span className="text-gray-400 text-sm">
                      {calculateDaysRemaining(internship.date_fin)}
                    </span>
                  </div>
                </div>
                
                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Period</p>
                    <p className="text-white">
                      {internship.date_debut ? new Date(internship.date_debut).toLocaleDateString() : 'N/A'} 
                      {' → '}
                      {internship.date_fin ? new Date(internship.date_fin).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Duration</p>
                    <p className="text-white">
                      {(() => {
                        if (!internship.date_debut || !internship.date_fin) return 'N/A';
                        const start = new Date(internship.date_debut);
                        const end = new Date(internship.date_fin);
                        const diffTime = Math.abs(end - start);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return `${diffDays} days`;
                      })()}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Final Grade</p>
                    <p className="text-white text-xl font-bold">
                      {internship.note_finale ? `${internship.note_finale}/20` : 'Not graded'}
                    </p>
                  </div>
                </div>
                
                {/* Evaluations Summary */}
                {internship.evaluations && internship.evaluations.length > 0 && (
                  <div className="mb-6">
                    <p className="text-gray-400 text-sm mb-2">Evaluations</p>
                    <div className="flex flex-wrap gap-2">
                      {internship.evaluations.map((evalItem, index) => (
                        <div key={index} className="px-3 py-1 bg-gray-700 rounded-md flex items-center">
                          <span className="text-sm text-gray-300 mr-2">
                            {evalItem.type === 'pedagogique' ? 'Academic' : 'Company'}:
                          </span>
                          <span className="font-semibold text-white">{evalItem.note}/20</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleViewDetails(internship)}
                    className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                  >
                    View Details
                  </button>
                  
                  {internship.etat === 'en_cours' && (
                    <button
                      onClick={() => handleStartEvaluation(internship)}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                    >
                      Submit Evaluation
                    </button>
                  )}
                  
                  {internship.etat === 'en_cours' && (
                    <button
                      onClick={() => handleUpdateInternship(internship.id, { etat: 'termine' })}
                      className="px-4 py-2 bg-green-900/30 text-green-400 rounded-md hover:bg-green-800/30 border border-green-700"
                    >
                      Mark as Completed
                    </button>
                  )}
                  
                  {internship.etat === 'termine' && !internship.note_finale && (
                    <button
                      onClick={() => {
                        const note = prompt('Enter final grade (0-20):');
                        if (note && !isNaN(note) && note >= 0 && note <= 20) {
                          handleUpdateInternship(internship.id, { note_finale: parseFloat(note) });
                        }
                      }}
                      className="px-4 py-2 bg-blue-900/30 text-blue-400 rounded-md hover:bg-blue-800/30 border border-blue-700"
                    >
                      Set Final Grade
                    </button>
                  )}
                </div>
              </div>
              
              {/* Footer */}
              <div className="bg-gray-900 px-6 py-4 border-t border-gray-700">
                <div className="flex justify-between text-sm text-gray-400">
                  <span>Internship ID: #{internship.id}</span>
                  <span>
                    Assigned: {internship.created_at ? new Date(internship.created_at).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Internship Details Modal */}
      {showDetailsModal && selectedInternship && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Internship Details</h2>
                  <p className="text-gray-400">Complete information about the internship</p>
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
                {getStatusBadge(selectedInternship.etat)}
              </div>

              {/* Student Information */}
              <div className="bg-gray-700/50 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-white mb-4">Student Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Name</p>
                    <p className="text-white">
                      {selectedInternship.student?.first_name} {selectedInternship.student?.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Email</p>
                    <p className="text-white">{selectedInternship.student?.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Phone</p>
                    <p className="text-white">{selectedInternship.student?.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">City</p>
                    <p className="text-white">{selectedInternship.student?.ville || 'N/A'}</p>
                  </div>
                  {selectedInternship.student?.specialite && (
                    <div className="md:col-span-2">
                      <p className="text-gray-400 text-sm">Field of Study</p>
                      <p className="text-white">{selectedInternship.student.specialite}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Company Information */}
              <div className="bg-gray-700/50 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-white mb-4">Company Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Company Name</p>
                    <p className="text-white">{selectedInternship.company?.nom || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Email</p>
                    <p className="text-white">{selectedInternship.company?.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Phone</p>
                    <p className="text-white">{selectedInternship.company?.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">City</p>
                    <p className="text-white">{selectedInternship.company?.ville || 'N/A'}</p>
                  </div>
                  {selectedInternship.company?.description && (
                    <div className="md:col-span-2">
                      <p className="text-gray-400 text-sm">Description</p>
                      <p className="text-white">{selectedInternship.company.description}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Internship Details */}
              <div className="bg-gray-700/50 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-white mb-4">Internship Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Offer Title</p>
                    <p className="text-white">{selectedInternship.offer?.titre || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Start Date</p>
                    <p className="text-white">
                      {selectedInternship.date_debut ? new Date(selectedInternship.date_debut).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">End Date</p>
                    <p className="text-white">
                      {selectedInternship.date_fin ? new Date(selectedInternship.date_fin).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Final Grade</p>
                    <p className="text-white text-xl font-bold">
                      {selectedInternship.note_finale ? `${selectedInternship.note_finale}/20` : 'Not graded'}
                    </p>
                  </div>
                  {selectedInternship.offer?.description && (
                    <div className="md:col-span-2">
                      <p className="text-gray-400 text-sm">Offer Description</p>
                      <p className="text-white">{selectedInternship.offer.description}</p>
                    </div>
                  )}
                  {selectedInternship.offer?.competences && (
                    <div className="md:col-span-2">
                      <p className="text-gray-400 text-sm mb-2">Required Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedInternship.offer.competences.split(',').map((skill, index) => (
                          <span key={index} className="px-3 py-1 bg-gray-600 text-gray-300 rounded-full text-sm">
                            {skill.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Evaluations */}
              {selectedInternship.evaluations && selectedInternship.evaluations.length > 0 && (
                <div className="bg-gray-700/50 rounded-lg p-6 mb-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Evaluations</h3>
                  <div className="space-y-4">
                    {selectedInternship.evaluations.map((evalItem, index) => (
                      <div key={index} className="bg-gray-600/50 rounded p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-white font-medium">
                              {evalItem.type === 'pedagogique' ? 'Academic Evaluation' : 'Company Evaluation'}
                            </p>
                            <p className="text-gray-300 text-sm mt-1">{evalItem.commentaire}</p>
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

              {/* Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                >
                  Close
                </button>
                
                {selectedInternship.etat === 'en_cours' && (
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      handleStartEvaluation(selectedInternship);
                    }}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                  >
                    Submit Evaluation
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {showEvaluationModal && selectedInternship && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Submit Evaluation</h2>
                <button
                  onClick={() => setShowEvaluationModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="mb-6">
                <p className="text-gray-300">
                  Evaluating: <span className="text-white font-semibold">
                    {selectedInternship.student?.first_name} {selectedInternship.student?.last_name}
                  </span>
                </p>
                <p className="text-gray-300">
                  Internship: <span className="text-white">{selectedInternship.offer?.titre}</span>
                </p>
              </div>

              <form onSubmit={submitEvaluation}>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Evaluation Type
                    </label>
                    <select
                      name="type"
                      value={evaluationForm.type}
                      onChange={handleEvaluationChange}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="pedagogique">Academic Evaluation</option>
                      <option value="entreprise">Company Evaluation</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Grade (0-20) *
                    </label>
                    <input
                      type="number"
                      name="note"
                      value={evaluationForm.note}
                      onChange={handleEvaluationChange}
                      min="0"
                      max="20"
                      step="0.5"
                      required
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="e.g., 16.5"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Comments
                    </label>
                    <textarea
                      name="commentaire"
                      value={evaluationForm.commentaire}
                      onChange={handleEvaluationChange}
                      rows={4}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Provide detailed feedback about the student's performance, strengths, areas for improvement..."
                    />
                  </div>

                  <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                    <button
                      type="button"
                      onClick={() => setShowEvaluationModal(false)}
                      className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                    >
                      Submit Evaluation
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

export default InternshipsList;