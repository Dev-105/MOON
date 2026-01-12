// src/components/supervisor/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';
import { Link } from 'react-router-dom';

const SupervisorDashboard = () => {
  const [supervisor, setSupervisor] = useState(null);
  const [assignedInternships, setAssignedInternships] = useState([]);
  const [pendingEvaluations, setPendingEvaluations] = useState([]);
  const [completedEvaluations, setCompletedEvaluations] = useState([]);
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeInternships: 0,
    pendingEvals: 0,
    completedEvals: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [evaluationForm, setEvaluationForm] = useState({
    note: '',
    commentaire: '',
    type: 'pedagogique'
  });

  useEffect(() => {
    loadSupervisorData();
  }, []);

  const loadSupervisorData = async () => {
    try {
      setLoading(true);
      
      // Get supervisor from localStorage
      const storedUser = JSON.parse(localStorage.getItem('user'));
      if (!storedUser || storedUser.role !== 'encadrant') {
        setError('Supervisor access required. Please login as supervisor.');
        setLoading(false);
        return;
      }
      
      setSupervisor(storedUser);
      
      // Fetch internships assigned to this supervisor
      const internshipsResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-stage&encadrant_id=${storedUser.id}`
      );
      const internshipsData = await internshipsResponse.json();
      
      let assignedInterns = [];
      let pendingEvals = [];
      let completedEvals = [];
      
      if (internshipsData.status === 'success' && internshipsData.data) {
        assignedInterns = internshipsData.data;
        setAssignedInternships(assignedInterns);
        
        // Fetch evaluations for each internship
        for (const internship of assignedInterns) {
          const evalsResponse = await fetch(
            `http://localhost/mastage/backend/?action=stage-evaluations&stage_id=${internship.id}`
          );
          const evalsData = await evalsResponse.json();
          
          if (evalsData.status === 'success' && evalsData.data) {
            // Separate pending and completed evaluations
            const pedEval = evalsData.data.find(e => e.type === 'pedagogique');
            if (pedEval) {
              completedEvals.push({ ...pedEval, student_name: internship.etudiant_nom });
            } else {
              pendingEvals.push({
                stage_id: internship.id,
                student_name: internship.etudiant_nom,
                entreprise_nom: internship.entreprise_nom,
                date_debut: internship.date_debut
              });
            }
          } else {
            // No evaluation exists - add to pending
            pendingEvals.push({
              stage_id: internship.id,
              student_name: internship.etudiant_nom,
              entreprise_nom: internship.entreprise_nom,
              date_debut: internship.date_debut
            });
          }
        }
      }
      
      setPendingEvaluations(pendingEvals);
      setCompletedEvaluations(completedEvals);
      
      // Calculate statistics
      calculateStats(assignedInterns, pendingEvals, completedEvals);
      
    } catch (err) {
      setError('Failed to load supervisor data');
      console.error('Supervisor dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (internships, pendingEvals, completedEvals) => {
    const activeInternships = internships.filter(intern => intern.etat === 'en_cours').length;
    
    setStats({
      totalStudents: internships.length,
      activeInternships,
      pendingEvals: pendingEvals.length,
      completedEvals: completedEvals.length
    });
  };

  const handleViewInternshipDetails = (internship) => {
    setSelectedInternship(internship);
    setShowDetailsModal(true);
  };

  const handleStartEvaluation = (internship) => {
    setSelectedInternship(internship);
    setEvaluationForm({
      note: '',
      commentaire: '',
      type: 'pedagogique'
    });
    setShowEvaluationModal(true);
  };

  const handleSubmitEvaluation = async () => {
    if (!selectedInternship) return;
    
    if (!evaluationForm.note || parseFloat(evaluationForm.note) < 0 || parseFloat(evaluationForm.note) > 20) {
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
          note: parseFloat(evaluationForm.note),
          commentaire: evaluationForm.commentaire
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Evaluation submitted successfully!');
        setShowEvaluationModal(false);
        loadSupervisorData(); // Refresh data
      } else {
        alert('Failed to submit evaluation: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Evaluation submission error:', err);
    }
  };

  const getStudentProgress = (internship) => {
    if (!internship.date_debut || !internship.date_fin) return 0;
    
    const start = new Date(internship.date_debut);
    const end = new Date(internship.date_fin);
    const today = new Date();
    
    if (today < start) return 0;
    if (today > end) return 100;
    
    const totalDuration = end - start;
    const elapsed = today - start;
    
    return Math.min(100, Math.round((elapsed / totalDuration) * 100));
  };

  const getInternshipStatusBadge = (status) => {
    const statusConfig = {
      'en_cours': { color: 'blue', text: 'In Progress', icon: '🔄' },
      'termine': { color: 'green', text: 'Completed', icon: '✅' },
      'cloture': { color: 'gray', text: 'Closed', icon: '🔒' }
    };
    
    const config = statusConfig[status] || { color: 'gray', text: 'Unknown', icon: '❓' };
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-${config.color}-900/30 text-${config.color}-400 border border-${config.color}-700`}>
        <span className="mr-2">{config.icon}</span>
        {config.text}
      </span>
    );
  };

  const getRecentActivity = () => {
    const activities = [
      ...assignedInternships.map(intern => ({
        type: 'internship',
        action: 'assigned',
        item: intern.etudiant_nom,
        date: intern.created_at,
        color: 'blue'
      })),
      ...completedEvaluations.map(e => ({
        type: 'evaluation',
        action: 'submitted',
        item: e.student_name,
        date: e.created_at,
        color: 'green'
      }))
    ];
    
    return activities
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

  if (!supervisor) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 text-lg">Please login as supervisor</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Supervisor Dashboard</h1>
            <p className="text-gray-400">Welcome, Prof. {supervisor.first_name} {supervisor.last_name}</p>
          </div>
          <div className="mt-4 md:mt-0">
            <span className="inline-flex items-center px-4 py-2 bg-purple-900/30 text-purple-400 rounded-full border border-purple-700">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              Academic Supervisor
            </span>
          </div>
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
          {['overview', 'students', 'evaluations', 'reports'].map((tab) => (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-linear-to-br from-purple-900/30 to-gray-800 border border-purple-700/30 rounded-lg p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-900/30 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-2xl">👨‍🎓</span>
                </div>
                <div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.totalStudents}</div>
                  <div className="text-gray-300">Assigned Students</div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-blue-900/30 to-gray-800 border border-blue-700/30 rounded-lg p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-900/30 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-2xl">🔄</span>
                </div>
                <div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.activeInternships}</div>
                  <div className="text-gray-300">Active Internships</div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-yellow-900/30 to-gray-800 border border-yellow-700/30 rounded-lg p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-yellow-900/30 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-2xl">📝</span>
                </div>
                <div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.pendingEvals}</div>
                  <div className="text-gray-300">Pending Evaluations</div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-900/30 to-gray-800 border border-green-700/30 rounded-lg p-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-green-900/30 rounded-lg flex items-center justify-center mr-4">
                  <span className="text-2xl">✅</span>
                </div>
                <div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.completedEvals}</div>
                  <div className="text-gray-300">Completed Evaluations</div>
                </div>
              </div>
            </div>
          </div>

          {/* Assigned Students */}
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Your Assigned Students</h2>
              <span className="text-gray-400">{assignedInternships.length} students</span>
            </div>
            
            {assignedInternships.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 text-5xl mb-4">👨‍🏫</div>
                <h3 className="text-xl font-semibold text-white mb-2">No students assigned yet</h3>
                <p className="text-gray-400">Students will be assigned to you by the administration</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {assignedInternships.slice(0, 6).map(internship => (
                  <div key={internship.id} className="bg-gray-700/50 rounded-lg p-6 border border-gray-600 hover:border-gray-500">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl mr-4">
                        {internship.etudiant_nom?.charAt(0) || 'S'}
                      </div>
                      <div>
                        <h3 className="font-bold text-white">{internship.etudiant_nom || `Student #${internship.etudiant_id}`}</h3>
                        <p className="text-gray-400 text-sm">{internship.entreprise_nom}</p>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400">Progress</span>
                        <span className="text-white">{getStudentProgress(internship)}%</span>
                      </div>
                      <div className="w-full bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-purple-600 to-indigo-600 h-2 rounded-full"
                          style={{ width: `${getStudentProgress(internship)}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <p className="text-gray-400 text-sm">Status</p>
                        {getInternshipStatusBadge(internship.etat)}
                      </div>
                      <div className="text-right">
                        <p className="text-gray-400 text-sm">Final Grade</p>
                        <p className="text-white text-lg font-bold">
                          {internship.note_finale || '--/20'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleViewInternshipDetails(internship)}
                        className="flex-1 py-2 px-4 bg-gray-700 text-white rounded text-sm hover:bg-gray-600"
                      >
                        Details
                      </button>
                      <button
                        onClick={() => handleStartEvaluation(internship)}
                        className="flex-1 py-2 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded text-sm hover:from-purple-700 hover:to-indigo-700"
                      >
                        Evaluate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {assignedInternships.length > 6 && (
              <div className="mt-6 text-center">
                <Link
                  to="/supervisor/students"
                  className="inline-flex items-center text-purple-400 hover:text-purple-300"
                >
                  View All Students
                  <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            )}
          </div>

          {/* Pending Evaluations */}
          {pendingEvaluations.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">Pending Evaluations</h2>
                <span className="px-3 py-1 bg-yellow-900/30 text-yellow-400 rounded-full text-sm">
                  {pendingEvaluations.length} waiting
                </span>
              </div>
              
              <div className="space-y-4">
                {pendingEvaluations.slice(0, 3).map((evalItem, index) => (
                  <div key={index} className="bg-gray-700/50 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-yellow-900/30 rounded-full flex items-center justify-center mr-4">
                        <span className="text-yellow-400">📝</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{evalItem.student_name}</h3>
                        <p className="text-gray-400 text-sm">{evalItem.entreprise_nom}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const internship = assignedInternships.find(i => i.etudiant_nom === evalItem.student_name);
                        if (internship) handleStartEvaluation(internship);
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded text-sm hover:from-purple-700 hover:to-indigo-700"
                    >
                      Start Evaluation
                    </button>
                  </div>
                ))}
              </div>
              
              {pendingEvaluations.length > 3 && (
                <div className="mt-6 text-center">
                  <Link
                    to="/supervisor/evaluations"
                    className="inline-flex items-center text-purple-400 hover:text-purple-300"
                  >
                    View All Pending Evaluations
                    <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>
          )}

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
                      ${activity.color === 'blue' ? 'bg-blue-900/30' :
                        activity.color === 'green' ? 'bg-green-900/30' :
                        'bg-gray-700'}`}
                    >
                      {activity.type === 'internship' ? '👨‍🎓' : '📝'}
                    </div>
                    <div className="flex-1">
                      <p className="text-white">
                        {activity.type === 'internship' 
                          ? `Student ${activity.item} was assigned to you`
                          : `Evaluation submitted for ${activity.item}`
                        }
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

      {/* Students Tab */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">All Assigned Students</h2>
            <span className="text-gray-400">{assignedInternships.length} students</span>
          </div>
          
          {assignedInternships.length === 0 ? (
            <div className="bg-gray-800 rounded-lg p-12 text-center">
              <div className="text-gray-400 text-6xl mb-6">👨‍🏫</div>
              <h3 className="text-2xl font-semibold text-white mb-3">No students assigned</h3>
              <p className="text-gray-400">You will be notified when students are assigned to you</p>
            </div>
          ) : (
            <div className="bg-gray-800 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Student</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Duration</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Grade</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {assignedInternships.map(internship => (
                      <tr key={internship.id} className="hover:bg-gray-700/50">
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold mr-3">
                              {internship.etudiant_nom?.charAt(0) || 'S'}
                            </div>
                            <div>
                              <div className="text-white font-medium">
                                {internship.etudiant_nom || `Student #${internship.etudiant_id}`}
                              </div>
                              <div className="text-gray-400 text-sm">
                                {internship.etudiant_email || 'No email'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-white">{internship.entreprise_nom}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-gray-300">
                            {internship.date_debut ? new Date(internship.date_debut).toLocaleDateString() : 'N/A'}
                          </div>
                          <div className="text-gray-400 text-sm">
                            {internship.duree || '?'} days
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {getInternshipStatusBadge(internship.etat)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-2xl font-bold text-white">
                            {internship.note_finale || '--'}<span className="text-gray-400 text-lg">/20</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleViewInternshipDetails(internship)}
                              className="px-3 py-1 bg-gray-700 text-white rounded text-sm hover:bg-gray-600"
                            >
                              Details
                            </button>
                            <button
                              onClick={() => handleStartEvaluation(internship)}
                              className="px-3 py-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded text-sm hover:from-purple-700 hover:to-indigo-700"
                            >
                              Evaluate
                            </button>
                          </div>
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

      {/* Evaluations Tab */}
      {activeTab === 'evaluations' && (
        <div className="space-y-8">
          {/* Pending Evaluations */}
          <div className="bg-gray-800 rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Pending Evaluations</h2>
              <span className="px-3 py-1 bg-yellow-900/30 text-yellow-400 rounded-full text-sm">
                {pendingEvaluations.length} waiting
              </span>
            </div>
            
            {pendingEvaluations.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 text-5xl mb-4">🎉</div>
                <h3 className="text-xl font-semibold text-white mb-2">All evaluations completed!</h3>
                <p className="text-gray-400">No pending evaluations at the moment</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pendingEvaluations.map((evalItem, index) => {
                  const internship = assignedInternships.find(i => i.etudiant_nom === evalItem.student_name);
                  return (
                    <div key={index} className="bg-gray-700/50 rounded-lg p-6 border border-yellow-700/50">
                      <div className="flex items-center mb-4">
                        <div className="w-12 h-12 bg-yellow-900/30 rounded-full flex items-center justify-center mr-4">
                          <span className="text-yellow-400 text-xl">📝</span>
                        </div>
                        <div>
                          <h3 className="font-bold text-white">{evalItem.student_name}</h3>
                          <p className="text-gray-400 text-sm">{evalItem.entreprise_nom}</p>
                        </div>
                      </div>
                      
                      <div className="mb-6">
                        <p className="text-gray-400 text-sm mb-2">Internship Started</p>
                        <p className="text-white">
                          {evalItem.date_debut ? new Date(evalItem.date_debut).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => internship && handleStartEvaluation(internship)}
                        className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded hover:from-purple-700 hover:to-indigo-700"
                      >
                        Start Evaluation
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Completed Evaluations */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-6">Completed Evaluations</h2>
            
            {completedEvaluations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400">No evaluations completed yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {completedEvaluations.map(evalItem => (
                  <div key={evalItem.id} className="bg-gray-700/30 rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-white">{evalItem.student_name}</h3>
                        <p className="text-gray-400">Academic Evaluation</p>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold text-white">{evalItem.note}<span className="text-gray-400 text-lg">/20</span></div>
                        <p className="text-gray-400 text-sm">
                          {evalItem.created_at ? new Date(evalItem.created_at).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                    
                    {evalItem.commentaire && (
                      <div className="mt-4 pt-4 border-t border-gray-600">
                        <p className="text-gray-400 text-sm mb-2">Comments</p>
                        <p className="text-gray-300">{evalItem.commentaire}</p>
                      </div>
                    )}
                    
                    <div className="mt-4 flex space-x-3">
                      <button className="px-4 py-2 bg-gray-700 text-white rounded text-sm hover:bg-gray-600">
                        View Details
                      </button>
                      <button className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded text-sm hover:from-purple-700 hover:to-indigo-700">
                        Edit Evaluation
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-6">Student Reports</h2>
            
            {assignedInternships.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 text-5xl mb-4">📊</div>
                <h3 className="text-xl font-semibold text-white mb-2">No reports available</h3>
                <p className="text-gray-400">Reports will appear here once students are assigned</p>
              </div>
            ) : (
              <div className="space-y-6">
                {assignedInternships.map(internship => (
                  <div key={internship.id} className="bg-gray-700/30 rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-white">{internship.etudiant_nom}</h3>
                        <p className="text-gray-400">{internship.entreprise_nom}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-white">
                          {internship.note_finale || '--'}<span className="text-gray-400 text-lg">/20</span>
                        </div>
                        <p className="text-gray-400 text-sm">
                          {getInternshipStatusBadge(internship.etat)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div>
                        <p className="text-gray-400 text-sm">Start Date</p>
                        <p className="text-white">{internship.date_debut || 'Not set'}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">End Date</p>
                        <p className="text-white">{internship.date_fin || 'Not set'}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Progress</p>
                        <div className="flex items-center">
                          <div className="w-full bg-gray-600 rounded-full h-2 mr-3">
                            <div 
                              className="bg-gradient-to-r from-purple-600 to-indigo-600 h-2 rounded-full"
                              style={{ width: `${getStudentProgress(internship)}%` }}
                            ></div>
                          </div>
                          <span className="text-white text-sm">{getStudentProgress(internship)}%</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex space-x-3">
                      <button className="px-4 py-2 bg-gray-700 text-white rounded text-sm hover:bg-gray-600">
                        View Internship Report
                      </button>
                      <button className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded text-sm hover:from-purple-700 hover:to-indigo-700">
                        Download Report
                      </button>
                      <button className="px-4 py-2 bg-green-900/30 text-green-400 rounded text-sm hover:bg-green-800/30 border border-green-700">
                        Validate Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Internship Details Modal */}
      {showDetailsModal && selectedInternship && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Internship Details</h2>
                  <p className="text-gray-400">{selectedInternship.entreprise_nom}</p>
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

              {/* Student Info */}
              <div className="bg-gray-700/50 rounded-lg p-6 mb-6">
                <div className="flex items-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mr-6">
                    {selectedInternship.etudiant_nom?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{selectedInternship.etudiant_nom}</h3>
                    <p className="text-gray-400">{selectedInternship.etudiant_email}</p>
                    <p className="text-gray-400 text-sm">Student ID: {selectedInternship.etudiant_id}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-gray-400 text-sm mb-2">Phone</p>
                    <p className="text-white">{selectedInternship.etudiant_phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm mb-2">City</p>
                    <p className="text-white">{selectedInternship.etudiant_ville || 'Not provided'}</p>
                  </div>
                </div>
              </div>

              {/* Internship Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Internship Information</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-gray-400 text-sm">Status</p>
                      {getInternshipStatusBadge(selectedInternship.etat)}
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Start Date</p>
                      <p className="text-white">{selectedInternship.date_debut || 'Not set'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">End Date</p>
                      <p className="text-white">{selectedInternship.date_fin || 'Not set'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Duration</p>
                      <p className="text-white">{selectedInternship.duree || '?'} days</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Company Information</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-gray-400 text-sm">Company Name</p>
                      <p className="text-white">{selectedInternship.entreprise_nom}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Location</p>
                      <p className="text-white">{selectedInternship.entreprise_ville || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Contact Email</p>
                      <p className="text-white">{selectedInternship.entreprise_email || 'Not provided'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-8">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Internship Progress</span>
                  <span className="text-white">{getStudentProgress(selectedInternship)}%</span>
                </div>
                <div className="w-full bg-gray-600 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-purple-600 to-indigo-600 h-3 rounded-full"
                    style={{ width: `${getStudentProgress(selectedInternship)}%` }}
                  ></div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                >
                  Close
                </button>
                
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    handleStartEvaluation(selectedInternship);
                  }}
                  className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                >
                  Evaluate Student
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {showEvaluationModal && selectedInternship && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-white mb-2">Student Evaluation</h2>
              <p className="text-gray-400 mb-6">
                Evaluating {selectedInternship.etudiant_nom} at {selectedInternship.entreprise_nom}
              </p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Grade (0-20)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={evaluationForm.note}
                    onChange={(e) => setEvaluationForm({...evaluationForm, note: e.target.value})}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white text-2xl text-center"
                    placeholder="0.0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Evaluation Type
                  </label>
                  <select
                    value={evaluationForm.type}
                    onChange={(e) => setEvaluationForm({...evaluationForm, type: e.target.value})}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  >
                    <option value="pedagogique">Academic Evaluation</option>
                    <option value="entreprise">Company Evaluation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Comments (Optional)
                  </label>
                  <textarea
                    value={evaluationForm.commentaire}
                    onChange={(e) => setEvaluationForm({...evaluationForm, commentaire: e.target.value})}
                    rows="4"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                    placeholder="Add your comments about the student's performance..."
                  ></textarea>
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                  <button
                    onClick={() => setShowEvaluationModal(false)}
                    className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  
                  <button
                    onClick={handleSubmitEvaluation}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                  >
                    Submit Evaluation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupervisorDashboard;