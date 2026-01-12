// src/components/company/CreateOffer.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const CreateOffer = () => {
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    duree: '90',
    competences: '',
    nb_places: '1',
    statut: 'ouverte'
  });
  
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    // Read company from localStorage; some sessions store company under `company`, others under `user`
    const getStoredCompany = () => {
      try {
        return JSON.parse(localStorage.getItem('company')) || JSON.parse(localStorage.getItem('user')) || null;
      } catch (e) {
        return null;
      }
    };

    const stored = getStoredCompany();
    if (!stored || !(stored.id || stored.id === 0)) {
      navigate('/login');
      return;
    }

    setCompany(stored);

    const onStorage = () => setCompany(getStoredCompany());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors({
        ...formErrors,
        [name]: ''
      });
    }
  };

  const handleSkillsChange = (e) => {
    const skills = e.target.value;
    setFormData({
      ...formData,
      competences: skills
    });
  };

  const addSkill = (skill) => {
    const currentSkills = formData.competences ? formData.competences.split(',').map(s => s.trim()) : [];
    if (!currentSkills.includes(skill) && skill.trim() !== '') {
      const newSkills = [...currentSkills, skill.trim()];
      setFormData({
        ...formData,
        competences: newSkills.join(', ')
      });
    }
  };

  const removeSkill = (skillToRemove) => {
    const currentSkills = formData.competences ? formData.competences.split(',').map(s => s.trim()) : [];
    const newSkills = currentSkills.filter(skill => skill !== skillToRemove);
    setFormData({
      ...formData,
      competences: newSkills.join(', ')
    });
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.titre.trim()) {
      errors.titre = 'Offer title is required';
    } else if (formData.titre.length < 5) {
      errors.titre = 'Title must be at least 5 characters';
    }
    
    if (!formData.description.trim()) {
      errors.description = 'Description is required';
    } else if (formData.description.length < 20) {
      errors.description = 'Description must be at least 20 characters';
    }
    
    if (!formData.duree || parseInt(formData.duree) < 1) {
      errors.duree = 'Duration must be at least 1 day';
    }
    
    if (!formData.nb_places || parseInt(formData.nb_places) < 1) {
      errors.nb_places = 'Number of places must be at least 1';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    if (!company || !company.id) {
      setError('Company information not found. Please login again.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const offerData = {
        entreprise_id: company.id,
        titre: formData.titre,
        description: formData.description,
        duree: parseInt(formData.duree),
        competences: formData.competences,
        nb_places: parseInt(formData.nb_places),
        statut: formData.statut
      };

      const response = await fetch('http://localhost/mastage/backend/?action=store-offer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(offerData)
      });

      const data = await response.json();

      if (data.status === 'success') {
        setSuccess('Internship offer created successfully!');
        
        // Reset form
        setFormData({
          titre: '',
          description: '',
          duree: '90',
          competences: '',
          nb_places: '1',
          statut: 'ouverte'
        });
        
        // Redirect after 2 seconds
        setTimeout(() => {
          navigate('/company/offers');
        }, 2000);
      } else {
        setError(data.message || 'Failed to create offer. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
      console.error('Create offer error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      navigate('/company/offers');
    }
  };

  const popularSkills = [
    'HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Python',
    'Java', 'PHP', 'SQL', 'MongoDB', 'Git', 'Docker',
    'AWS', 'UI/UX Design', 'Project Management', 'Communication',
    'Teamwork', 'Problem Solving', 'Analytical Thinking'
  ];

  if (!company) {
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
        <div className="flex items-center mb-4">
          <button
            onClick={() => navigate('/company/offers')}
            className="mr-4 text-gray-400 hover:text-white"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">Create Internship Offer</h1>
            <p className="text-gray-400">Post a new internship opportunity for students</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded mb-6">
          <div className="flex">
            <div className="shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p>{error}</p>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-900/30 border border-green-700 text-green-300 p-4 rounded mb-6">
          <div className="flex">
            <div className="shrink-0">
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p>{success}</p>
              <p className="text-sm mt-1">Redirecting to offers page...</p>
            </div>
          </div>
        </div>
      )}

      {/* Company Info */}
      <div className="bg-gray-800 rounded-lg p-6 mb-8">
        <div className="flex items-center mb-4">
          <div className="w-12 h-12 bg-linear-to-r from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl mr-4">
            {(company?.nom || company?.name || company?.first_name || '?').charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{company?.nom || company?.name || company?.first_name}</h2>
            <p className="text-gray-400">{company?.email || company?.mail || ''}</p>
          </div>
        </div>
        <p className="text-gray-300">
          You are creating this internship offer as <span className="text-purple-400">{company.nom}</span>. 
          This offer will be visible to all students in the platform.
        </p>
      </div>

      {/* Create Form */}
      <div className="bg-gray-800 rounded-lg p-6">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Offer Title */}
          <div>
            <label className="block text-lg font-medium text-white mb-2">
              Internship Title *
            </label>
            <input
              type="text"
              name="titre"
              value={formData.titre}
              onChange={handleInputChange}
              placeholder="e.g., Web Development Intern, Data Science Internship, Marketing Assistant"
              className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                formErrors.titre ? 'border-red-500' : 'border-gray-600'
              }`}
            />
            {formErrors.titre && (
              <p className="text-red-400 text-sm mt-2">{formErrors.titre}</p>
            )}
            <p className="text-gray-400 text-sm mt-2">
              Be specific and descriptive. This is the first thing students will see.
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-lg font-medium text-white mb-2">
              Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="6"
              placeholder="Describe the internship responsibilities, tasks, learning opportunities, and what the student will gain from this experience..."
              className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                formErrors.description ? 'border-red-500' : 'border-gray-600'
              }`}
            />
            {formErrors.description && (
              <p className="text-red-400 text-sm mt-2">{formErrors.description}</p>
            )}
            <div className="flex justify-between text-gray-400 text-sm mt-2">
              <span>Minimum 20 characters</span>
              <span>{formData.description.length} characters</span>
            </div>
          </div>

          {/* Duration and Places */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Duration */}
            <div>
              <label className="block text-lg font-medium text-white mb-2">
                Duration (days) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="duree"
                  min="1"
                  max="365"
                  value={formData.duree}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    formErrors.duree ? 'border-red-500' : 'border-gray-600'
                  }`}
                />
                <div className="absolute right-3 top-3 text-gray-400">
                  days
                </div>
              </div>
              {formErrors.duree && (
                <p className="text-red-400 text-sm mt-2">{formErrors.duree}</p>
              )}
              <div className="flex items-center space-x-4 mt-4">
                {[30, 60, 90, 120].map(days => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setFormData({...formData, duree: days.toString()})}
                    className={`px-3 py-1 rounded text-sm ${
                      formData.duree === days.toString()
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {days} days
                  </button>
                ))}
              </div>
            </div>

            {/* Number of Places */}
            <div>
              <label className="block text-lg font-medium text-white mb-2">
                Number of Places *
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="nb_places"
                  min="1"
                  max="20"
                  value={formData.nb_places}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 bg-gray-700 border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                    formErrors.nb_places ? 'border-red-500' : 'border-gray-600'
                  }`}
                />
                <div className="absolute right-3 top-3 text-gray-400">
                  places
                </div>
              </div>
              {formErrors.nb_places && (
                <p className="text-red-400 text-sm mt-2">{formErrors.nb_places}</p>
              )}
              <div className="flex items-center space-x-4 mt-4">
                {[1, 2, 3, 5].map(places => (
                  <button
                    key={places}
                    type="button"
                    onClick={() => setFormData({...formData, nb_places: places.toString()})}
                    className={`px-3 py-1 rounded text-sm ${
                      formData.nb_places === places.toString()
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {places} {places === 1 ? 'place' : 'places'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className="block text-lg font-medium text-white mb-2">
              Required Skills & Competences
            </label>
            <div className="mb-4">
              <textarea
                value={formData.competences}
                onChange={handleSkillsChange}
                placeholder="List required skills separated by commas (e.g., JavaScript, React, Teamwork, Communication)..."
                rows="3"
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            {/* Popular Skills */}
            <div className="mb-6">
              <p className="text-gray-400 text-sm mb-3">Quick add popular skills:</p>
              <div className="flex flex-wrap gap-2">
                {popularSkills.map(skill => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => addSkill(skill)}
                    className="px-3 py-1 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 text-sm"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Selected Skills */}
            {formData.competences && (
              <div>
                <p className="text-gray-400 text-sm mb-3">Selected skills:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.competences.split(',').map((skill, index) => {
                    const trimmedSkill = skill.trim();
                    if (!trimmedSkill) return null;
                    return (
                      <div
                        key={index}
                        className="flex items-center px-3 py-1 bg-purple-900/30 text-purple-300 rounded-full border border-purple-700"
                      >
                        <span>{trimmedSkill}</span>
                        <button
                          type="button"
                          onClick={() => removeSkill(trimmedSkill)}
                          className="ml-2 text-purple-400 hover:text-purple-300"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-lg font-medium text-white mb-2">
              Offer Status
            </label>
            <div className="flex space-x-6">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="statut"
                  value="ouverte"
                  checked={formData.statut === 'ouverte'}
                  onChange={handleInputChange}
                  className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 focus:ring-purple-500"
                />
                <span className="ml-3 text-white">
                  <span className="font-semibold">Open</span>
                  <span className="text-gray-400 text-sm block">Students can apply immediately</span>
                </span>
              </label>
              
              <label className="flex items-center">
                <input
                  type="radio"
                  name="statut"
                  value="fermee"
                  checked={formData.statut === 'fermee'}
                  onChange={handleInputChange}
                  className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 focus:ring-purple-500"
                />
                <span className="ml-3 text-white">
                  <span className="font-semibold">Closed</span>
                  <span className="text-gray-400 text-sm block">Students cannot apply</span>
                </span>
              </label>
            </div>
            <p className="text-gray-400 text-sm mt-2">
              You can change this status later from your offers dashboard.
            </p>
          </div>

          {/* Preview Card */}
          <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
            <h3 className="text-lg font-semibold text-white mb-4">Offer Preview</h3>
            <div className="space-y-4">
              <div>
                <p className="text-gray-400 text-sm">Title</p>
                <p className="text-white text-lg font-semibold">
                  {formData.titre || 'Your offer title will appear here'}
                </p>
              </div>
              
              <div>
                <p className="text-gray-400 text-sm">Description Preview</p>
                <p className="text-gray-300">
                  {formData.description 
                    ? (formData.description.length > 150 
                      ? formData.description.substring(0, 150) + '...' 
                      : formData.description)
                    : 'Your description will appear here'
                  }
                </p>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Duration</p>
                  <p className="text-white">{formData.duree || '0'} days</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Places</p>
                  <p className="text-white">{formData.nb_places || '0'}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Status</p>
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    formData.statut === 'ouverte'
                      ? 'bg-green-900/30 text-green-400'
                      : 'bg-gray-700 text-gray-400'
                  }`}>
                    {formData.statut === 'ouverte' ? 'Open' : 'Closed'}
                  </span>
                </div>
              </div>
              
              {formData.competences && (
                <div>
                  <p className="text-gray-400 text-sm">Required Skills</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.competences.split(',').slice(0, 5).map((skill, index) => {
                      const trimmedSkill = skill.trim();
                      if (!trimmedSkill) return null;
                      return (
                        <span key={index} className="px-2 py-1 bg-gray-600 text-gray-300 rounded text-xs">
                          {trimmedSkill}
                        </span>
                      );
                    })}
                    {formData.competences.split(',').length > 5 && (
                      <span className="px-2 py-1 bg-gray-600 text-gray-300 rounded text-xs">
                        +{formData.competences.split(',').length - 5} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse md:flex-row justify-between space-y-4 md:space-y-0 space-y-reverse pt-6 border-t border-gray-700">
            <div>
              <button
                type="button"
                onClick={handleCancel}
                className="px-8 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
            </div>
            
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => {
                  // Save as draft functionality
                  const draftData = {
                    ...formData,
                    draft: true
                  };
                  localStorage.setItem('offerDraft', JSON.stringify(draftData));
                  alert('Draft saved locally!');
                }}
                className="px-8 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Save as Draft
              </button>
              
              <button
                type="submit"
                disabled={loading}
                className={`px-8 py-3 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                  loading
                    ? 'bg-purple-700 text-white cursor-not-allowed'
                    : 'bg-linear-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700'
                }`}
              >
                {loading ? (
                  <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating Offer...
                  </div>
                ) : 'Publish Internship Offer'}
              </button>
            </div>
          </div>

          {/* Required Fields Note */}
          <div className="text-center text-gray-400 text-sm">
            <p>* Required fields</p>
            <p className="mt-1">All offers are subject to review and must comply with platform guidelines.</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateOffer;