// src/components/supervisor/Evaluations.jsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';

const SupervisorEvaluations = () => {
  const [evaluations, setEvaluations] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [typeFilter, setTypeFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Evaluation form
  const [showEvaluationForm, setShowEvaluationForm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [evaluationForm, setEvaluationForm] = useState({
    stage_id: '',
    type: 'pedagogique',
    note: '',
    commentaire: ''
  });
  const [formErrors, setFormErrors] = useState({});
  
  // Edit mode
  const [editingEvaluation, setEditingEvaluation] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  
  // Get current supervisor
  const supervisor = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (supervisor && supervisor.role === 'encadrant') {
      fetchData();
    } else {
      setError('Supervisor access required. Please login as supervisor.');
      setLoading(false);
    }
  }, [supervisor]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch internships assigned to this supervisor
      const internshipsResponse = await fetch(
        `http://localhost/mastage/backend/?action=index-stage&encadrant_id=${supervisor.id}`
      );
      const internshipsData = await internshipsResponse.json();
      
      let allStudents = [];
      let allEvaluations = [];
      
      if (internshipsData.status === 'success' && internshipsData.data) {
        allStudents = internshipsData.data;
        setStudents(allStudents);
        
        // Fetch evaluations for each internship
        for (const student of allStudents) {
          const evalsResponse = await fetch(
            `http://localhost/mastage/backend/?action=stage-evaluations&stage_id=${student.id}`
          );
          const evalsData = await evalsResponse.json();
          
          if (evalsData.status === 'success' && evalsData.data) {
            const pedEval = evalsData.data.find(e => e.type === 'pedagogique');
            if (pedEval) {
              allEvaluations.push({
                ...pedEval,
                student_name: student.etudiant_nom,
                entreprise_nom: student.entreprise_nom,
                stage_status: student.etat
              });
            }
          }
        }
      }
      
      setEvaluations(allEvaluations);
      
    } catch (err) {
      setError('Failed to load evaluations data');
      console.error('Evaluations load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredEvaluations = () => {
    let result = [...evaluations];
    
    // Apply type filter
    if (typeFilter !== 'all') {
      result = result.filter(e => e.type === typeFilter);
    }
    
    // Apply student filter
    if (studentFilter !== 'all') {
      result = result.filter(e => e.student_name === studentFilter);
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      if (statusFilter === 'completed') {
        result = result.filter(e => e.note !== null && e.note !== undefined);
      } else if (statusFilter === 'pending') {
        // For pending, we need to show students without evaluations
        const studentsWithoutEvals = students.filter(student => 
          !evaluations.some(e => e.stage_id === student.id)
        ).map(student => ({
          student_name: student.etudiant_nom,
          entreprise_nom: student.entreprise_nom,
          stage_status: student.etat,
          stage_id: student.id,
          note: null,
          type: 'pedagogique'
        }));
        result = [...studentsWithoutEvals];
      }
    }
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(e => 
        e.student_name?.toLowerCase().includes(term) ||
        e.entreprise_nom?.toLowerCase().includes(term) ||
        e.commentaire?.toLowerCase().includes(term)
      );
    }
    
    // Apply sorting
    result.sort((a, b) => {
      switch(sortBy) {
        case 'newest':
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        case 'oldest':
          return new Date(a.created_at || 0) - new Date(b.created_at || 0);
        case 'name':
          return (a.student_name || '').localeCompare(b.student_name || '');
        case 'grade':
          return (b.note || 0) - (a.note || 0);
        case 'company':
          return (a.entreprise_nom || '').localeCompare(b.entreprise_nom || '');
        default:
          return 0;
      }
    });
    
    return result;
  };

  const handleStartEvaluation = (student) => {
    setSelectedStudent(student);
    setEvaluationForm({
      stage_id: student.id,
      type: 'pedagogique',
      note: '',
      commentaire: ''
    });
    setFormErrors({});
    setShowEvaluationForm(true);
  };

  const handleEditEvaluation = (evaluation) => {
    setEditingEvaluation(evaluation);
    setEvaluationForm({
      stage_id: evaluation.stage_id,
      type: evaluation.type,
      note: evaluation.note,
      commentaire: evaluation.commentaire || ''
    });
    setFormErrors({});
    setShowEditForm(true);
  };

  const validateForm = () => {
    const errors = {};
    
    if (!evaluationForm.note || evaluationForm.note === '') {
      errors.note = 'Grade is required';
    } else {
      const grade = parseFloat(evaluationForm.note);
      if (isNaN(grade) || grade < 0 || grade > 20) {
        errors.note = 'Grade must be between 0 and 20';
      }
    }
    
    if (!evaluationForm.type) {
      errors.type = 'Evaluation type is required';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitEvaluation = async () => {
    if (!validateForm()) return;
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=store-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage_id: evaluationForm.stage_id,
          type: evaluationForm.type,
          note: parseFloat(evaluationForm.note),
          commentaire: evaluationForm.commentaire
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Evaluation submitted successfully!');
        setShowEvaluationForm(false);
        fetchData(); // Refresh data
      } else {
        alert('Failed to submit evaluation: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Evaluation submission error:', err);
    }
  };

  const handleUpdateEvaluation = async () => {
    if (!validateForm() || !editingEvaluation) return;
    
    try {
      const response = await fetch('http://localhost/mastage/backend/?action=update-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingEvaluation.id,
          note: parseFloat(evaluationForm.note),
          commentaire: evaluationForm.commentaire
        })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Evaluation updated successfully!');
        setShowEditForm(false);
        fetchData(); // Refresh data
      } else {
        alert('Failed to update evaluation: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Evaluation update error:', err);
    }
  };

  const handleDeleteEvaluation = async (evaluationId) => {
    if (!window.confirm('Are you sure you want to delete this evaluation? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('http://localhost/mastage/backend/?action=delete-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: evaluationId })
      });
      
      const data = await response.json();
      
      if (data.status === 'success') {
        alert('Evaluation deleted successfully!');
        fetchData(); // Refresh data
      } else {
        alert('Failed to delete evaluation: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Network error. Please try again.');
      console.error('Evaluation deletion error:', err);
    }
  };

  const getStatusBadge = (evaluation) => {
    if (evaluation.note === null || evaluation.note === undefined) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-900/30 text-yellow-400 border border-yellow-700">
          <span className="mr-2">⏳</span>
          Pending
        </span>
      );
    }
    
    const grade = parseFloat(evaluation.note);
    let color = 'red';
    let text = 'Poor';
    
    if (grade >= 16) {
      color = 'green';
      text = 'Excellent';
    } else if (grade >= 14) {
      color = 'green';
      text = 'Very Good';
    } else if (grade >= 12) {
      color = 'blue';
      text = 'Good';
    } else if (grade >= 10) {
      color = 'yellow';
      text = 'Satisfactory';
    }
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-${color}-900/30 text-${color}-400 border border-${color}-700`}>
        <span className="mr-2">📊</span>
        {text}
      </span>
    );
  };

  const getGradeColor = (grade) => {
    if (grade === null || grade === undefined) return 'text-gray-400';
    
    const numGrade = parseFloat(grade);
    if (numGrade >= 16) return 'text-green-400';
    if (numGrade >= 14) return 'text-green-300';
    if (numGrade >= 12) return 'text-blue-400';
    if (numGrade >= 10) return 'text-yellow-400';
    return 'text-red-400';
  };

  const resetFilters = () => {
    setTypeFilter('all');
    setStudentFilter('all');
    setStatusFilter('all');
    setSortBy('newest');
    setSearchTerm('');
  };

  const getStats = () => {
    const totalStudents = students.length;
    const completedEvals = evaluations.length;
    const pendingEvals = totalStudents - completedEvals;
    
    const averageGrade = evaluations.length > 0 
      ? (evaluations.reduce((sum, eval) => sum + parseFloat(eval.note), 0) / evaluations.length).toFixed(1)
      : 0;
    
    return { totalStudents, completedEvals, pendingEvals, averageGrade };
  };

  const filteredEvaluations = getFilteredEvaluations();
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
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Student Evaluations</h1>
            <p className="text-gray-400">Manage academic evaluations for assigned students</p>
          </div>
          <div className="mt-4 md:mt-0">
            <button
              onClick={() => {
                if (students.length === 0) {
                  alert('No students assigned for evaluation');
                } else {
                  setSelectedStudent(null);
                  setEvaluationForm({
                    stage_id: '',
                    type: 'pedagogique',
                    note: '',
                    commentaire: ''
                  });
                  setShowEvaluationForm(true);
                }
              }}
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Evaluation
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-purple-900/30 to-gray-800 border border-purple-700/30 rounded-lg p-6">
          <div className="text-3xl font-bold text-white mb-2">{stats.totalStudents}</div>
          <div className="text-gray-300">Assigned Students</div>
        </div>
        
        <div className="bg-gradient-to-br from-green-900/30 to-gray-800 border border-green-700/30 rounded-lg p-6">
          <div className="text-3xl font-bold text-white mb-2">{stats.completedEvals}</div>
          <div className="text-gray-300">Evaluated</div>
        </div>
        
        <div className="bg-gradient-to-br from-yellow-900/30 to-gray-800 border border-yellow-700/30 rounded-lg p-6">
          <div className="text-3xl font-bold text-white mb-2">{stats.pendingEvals}</div>
          <div className="text-gray-300">Pending</div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-900/30 to-gray-800 border border-blue-700/30 rounded-lg p-6">
          <div className="text-3xl font-bold text-white mb-2">{stats.averageGrade}</div>
          <div className="text-gray-300">Average Grade</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-gray-800 rounded-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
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
              <option value="pending">Pending Only</option>
              <option value="completed">Completed Only</option>
            </select>
          </div>

          {/* Student Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Student
            </label>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.etudiant_nom}>
                  {student.etudiant_nom}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Type
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Types</option>
              <option value="pedagogique">Academic</option>
              <option value="entreprise">Company</option>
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
              <option value="grade">Grade (High to Low)</option>
              <option value="company">Company Name</option>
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
              placeholder="Student, company, comments..."
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <p className="text-gray-400">
            Showing {filteredEvaluations.length} evaluations
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Evaluations List */}
      {filteredEvaluations.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-6xl mb-6">📝</div>
          <h3 className="text-2xl font-semibold text-white mb-3">
            {evaluations.length === 0 && students.length === 0 
              ? 'No students assigned' 
              : 'No evaluations match your filters'
            }
          </h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            {evaluations.length === 0 && students.length === 0
              ? "You don't have any students assigned for evaluation yet."
              : 'Try adjusting your search filters to see evaluations.'
            }
          </p>
          {students.length > 0 && (
            <button
              onClick={() => {
                const firstStudent = students[0];
                handleStartEvaluation(firstStudent);
              }}
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
            >
              Start First Evaluation
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {filteredEvaluations.map((evaluation, index) => (
            <div key={evaluation.id || `pending-${index}`} className="bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                <div className="mb-4 md:mb-0">
                  <div className="flex items-center mb-2">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl mr-4">
                      {evaluation.student_name?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{evaluation.student_name}</h3>
                      <p className="text-gray-400">{evaluation.entreprise_nom}</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  {evaluation.note !== null && evaluation.note !== undefined ? (
                    <div className="text-right">
                      <div className={`text-3xl font-bold ${getGradeColor(evaluation.note)}`}>
                        {evaluation.note}<span className="text-gray-400 text-lg">/20</span>
                      </div>
                      {getStatusBadge(evaluation)}
                    </div>
                  ) : (
                    getStatusBadge(evaluation)
                  )}
                </div>
              </div>
              
              {evaluation.commentaire && (
                <div className="mb-6">
                  <p className="text-gray-400 text-sm mb-2">Comments</p>
                  <p className="text-gray-300 bg-gray-700/50 rounded p-4">
                    {evaluation.commentaire}
                  </p>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <p className="text-gray-400 text-sm">Evaluation Type</p>
                  <p className="text-white">
                    {evaluation.type === 'pedagogique' ? 'Academic Evaluation' : 'Company Evaluation'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Submitted Date</p>
                  <p className="text-white">
                    {evaluation.created_at ? new Date(evaluation.created_at).toLocaleDateString() : 'Not submitted'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Internship Status</p>
                  <p className="text-white">
                    {evaluation.stage_status === 'en_cours' ? 'In Progress' :
                     evaluation.stage_status === 'termine' ? 'Completed' : 'Closed'}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3">
                {evaluation.note === null || evaluation.note === undefined ? (
                  <button
                    onClick={() => {
                      const student = students.find(s => s.etudiant_nom === evaluation.student_name);
                      if (student) handleStartEvaluation(student);
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                  >
                    Start Evaluation
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleEditEvaluation(evaluation)}
                      className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                    >
                      Edit Evaluation
                    </button>
                    <button
                      onClick={() => evaluation.id && handleDeleteEvaluation(evaluation.id)}
                      className="px-4 py-2 bg-red-900/30 text-red-400 rounded-md hover:bg-red-800/30 border border-red-700"
                    >
                      Delete
                    </button>
                    <button className="px-4 py-2 bg-green-900/30 text-green-400 rounded-md hover:bg-green-800/30 border border-green-700">
                      Download Report
                    </button>
                  </>
                )}
                <button className="px-4 py-2 bg-blue-900/30 text-blue-400 rounded-md hover:bg-blue-800/30 border border-blue-700">
                  View Student Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Evaluation Form Modal */}
      {showEvaluationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-white mb-2">
                {selectedStudent ? `Evaluate ${selectedStudent.etudiant_nom}` : 'New Evaluation'}
              </h2>
              <p className="text-gray-400 mb-6">
                {selectedStudent 
                  ? `Internship at ${selectedStudent.entreprise_nom}`
                  : 'Select a student to evaluate'
                }
              </p>

              <div className="space-y-6">
                {/* Student Selection (if not pre-selected) */}
                {!selectedStudent && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Select Student
                    </label>
                    <select
                      value={evaluationForm.stage_id}
                      onChange={(e) => {
                        const student = students.find(s => s.id === parseInt(e.target.value));
                        setSelectedStudent(student);
                        setEvaluationForm({...evaluationForm, stage_id: e.target.value});
                      }}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                    >
                      <option value="">Choose a student...</option>
                      {students
                        .filter(student => !evaluations.some(e => e.stage_id === student.id))
                        .map(student => (
                          <option key={student.id} value={student.id}>
                            {student.etudiant_nom} - {student.entreprise_nom}
                          </option>
                        ))
                      }
                    </select>
                    {formErrors.stage_id && (
                      <p className="text-red-400 text-sm mt-1">{formErrors.stage_id}</p>
                    )}
                  </div>
                )}

                {/* Grade Input */}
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
                  {formErrors.note && (
                    <p className="text-red-400 text-sm mt-1">{formErrors.note}</p>
                  )}
                  <div className="flex justify-between text-sm text-gray-400 mt-2">
                    <span>0 - 9.9: Needs improvement</span>
                    <span>10 - 11.9: Satisfactory</span>
                    <span>12 - 13.9: Good</span>
                    <span>14 - 15.9: Very Good</span>
                    <span>16 - 20: Excellent</span>
                  </div>
                </div>

                {/* Evaluation Type */}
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
                  {formErrors.type && (
                    <p className="text-red-400 text-sm mt-1">{formErrors.type}</p>
                  )}
                </div>

                {/* Comments */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Comments & Feedback
                  </label>
                  <textarea
                    value={evaluationForm.commentaire}
                    onChange={(e) => setEvaluationForm({...evaluationForm, commentaire: e.target.value})}
                    rows="5"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                    placeholder="Provide detailed feedback about the student's performance, strengths, areas for improvement, and overall assessment..."
                  ></textarea>
                </div>

                {/* Student Info (if selected) */}
                {selectedStudent && (
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-white mb-2">Student Information</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-gray-400 text-sm">Student</p>
                        <p className="text-white">{selectedStudent.etudiant_nom}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Company</p>
                        <p className="text-white">{selectedStudent.entreprise_nom}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Start Date</p>
                        <p className="text-white">{selectedStudent.date_debut || 'Not set'}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Status</p>
                        <p className="text-white">
                          {selectedStudent.etat === 'en_cours' ? 'In Progress' : 
                           selectedStudent.etat === 'termine' ? 'Completed' : 'Closed'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                  <button
                    onClick={() => setShowEvaluationForm(false)}
                    className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  
                  <button
                    onClick={handleSubmitEvaluation}
                    disabled={!evaluationForm.stage_id}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Submit Evaluation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Evaluation Form Modal */}
      {showEditForm && editingEvaluation && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-white mb-2">
                Edit Evaluation
              </h2>
              <p className="text-gray-400 mb-6">
                {editingEvaluation.student_name} - {editingEvaluation.entreprise_nom}
              </p>

              <div className="space-y-6">
                {/* Grade Input */}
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
                  {formErrors.note && (
                    <p className="text-red-400 text-sm mt-1">{formErrors.note}</p>
                  )}
                  <div className="flex justify-between text-sm text-gray-400 mt-2">
                    <span>Current: {editingEvaluation.note}/20</span>
                    <span>{getStatusBadge(editingEvaluation).props.children[1].props.children}</span>
                  </div>
                </div>

                {/* Comments */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Comments & Feedback
                  </label>
                  <textarea
                    value={evaluationForm.commentaire}
                    onChange={(e) => setEvaluationForm({...evaluationForm, commentaire: e.target.value})}
                    rows="5"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                    placeholder="Update your feedback..."
                  ></textarea>
                </div>

                {/* Evaluation Details */}
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-white mb-2">Evaluation Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-gray-400 text-sm">Student</p>
                      <p className="text-white">{editingEvaluation.student_name}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Type</p>
                      <p className="text-white">
                        {editingEvaluation.type === 'pedagogique' ? 'Academic' : 'Company'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Submitted</p>
                      <p className="text-white">
                        {editingEvaluation.created_at ? new Date(editingEvaluation.created_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Last Updated</p>
                      <p className="text-white">
                        {editingEvaluation.updated_at ? new Date(editingEvaluation.updated_at).toLocaleDateString() : 'Never'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                  <button
                    onClick={() => setShowEditForm(false)}
                    className="px-6 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  
                  <button
                    onClick={handleUpdateEvaluation}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700"
                  >
                    Update Evaluation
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

export default SupervisorEvaluations;