import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import {
  Search,
  Filter,
  Download,
  Eye,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Building,
  Users,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { adminAPI } from '../../utils/api';

const AdminApplications = () => {
  // Main states
  const [applications, setApplications] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedUniversity, setExpandedUniversity] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState({});

  // Fetch data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch applications
      const appsRes = await adminAPI.getApplications();
      const apps = appsRes?.data?.applications ?? appsRes?.data ?? [];
      setApplications(Array.isArray(apps) ? apps : []);

      // Fetch universities
      const uniRes = await adminAPI.getUniversities();
      const unis = uniRes?.data?.universities ?? uniRes?.data ?? [];
      setUniversities(Array.isArray(unis) ? unis : []);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Helper functions
  const getAppId = (app) => app?.ApplicationID ?? app?.applicationID ?? app?.id ?? app?._id;
  const getStatus = (app) => (app?.Status ?? app?.status ?? 'pending').toString();
  const getCreatedDate = (app) => app?.CreatedDate ?? app?.CreatedAt ?? app?.createdAt ?? app?.appliedDate ?? null;
  const getStudentEmail = (app) => app?.StudentEmail ?? app?.studentEmail ?? app?.email ?? 'N/A';
  const getCourseName = (app) => app?.CourseName ?? app?.courseName ?? app?.Name ?? 'N/A';
  const getUniversityId = (app) => app?.UniversityID ?? app?.universityId ?? app?.universityID;
  const getUniversityName = (app) => app?.UniversityName ?? app?.universityName ?? 'N/A';
  const getApplicationFee = (app) => app?.ApplicationFee ?? app?.applicationFee ?? app?.fee ?? 0;
  const getRequiresPayment = (app) => app?.RequiresApplicationFee ?? app?.requiresPayment ?? false;
  const hasDocuments = (app) => app?.ProofOfPaymentPath || app?.hasDocuments || false;

  // Group applications by university
  const applicationsByUniversity = useMemo(() => {
    const map = new Map();
    
    applications.forEach(app => {
      const uniId = getUniversityId(app);
      if (!uniId) return;
      
      const key = String(uniId);
      if (!map.has(key)) {
        map.set(key, {
          universityId: uniId,
          universityName: getUniversityName(app),
          applications: [],
          counts: {
            total: 0,
            pending: 0,
            under_review: 0,
            accepted: 0,
            rejected: 0
          }
        });
      }
      
      const uniData = map.get(key);
      uniData.applications.push(app);
      
      const status = getStatus(app).toLowerCase();
      if (uniData.counts[status] !== undefined) {
        uniData.counts[status]++;
      }
      uniData.counts.total++;
    });
    
    return Array.from(map.values());
  }, [applications]);

  // Filter universities
  const filteredUniversities = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    
    return applicationsByUniversity.filter(uni => {
      // Filter by search term
      if (term) {
        const matchesUniversity = uni.universityName.toLowerCase().includes(term);
        const matchesApplications = uni.applications.some(app => 
          getStudentEmail(app).toLowerCase().includes(term) ||
          getCourseName(app).toLowerCase().includes(term)
        );
        if (!matchesUniversity && !matchesApplications) return false;
      }
      
      // Filter by status
      if (statusFilter !== 'all') {
        const hasStatus = uni.applications.some(app => 
          getStatus(app).toLowerCase() === statusFilter.toLowerCase()
        );
        if (!hasStatus) return false;
      }
      
      return true;
    });
  }, [applicationsByUniversity, searchTerm, statusFilter]);

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return 'N/A';
    return new Intl.NumberFormat('en-ZA', { 
      style: 'currency', 
      currency: 'ZAR',
      minimumFractionDigits: 2 
    }).format(Number(amount) || 0);
  };

  // Status update function
  const handleStatusUpdate = async (applicationId, status) => {
    try {
      setUpdatingStatus(prev => ({ ...prev, [applicationId]: true }));
      
      await adminAPI.updateApplicationStatus(applicationId, { status });
      
      // Update local state
      setApplications(prev => prev.map(app => {
        const id = getAppId(app);
        if (String(id) !== String(applicationId)) return app;
        return { ...app, Status: status, status };
      }));
      
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update application status. Please try again.');
    } finally {
      setUpdatingStatus(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'under_review': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending':
      case 'submitted': 
      default: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return <CheckCircle className="w-3 h-3" />;
      case 'rejected': return <XCircle className="w-3 h-3" />;
      case 'under_review': return <Clock className="w-3 h-3" />;
      default: return <AlertCircle className="w-3 h-3" />;
    }
  };

  // Loading state
  if (loading) {
    return (
      <Layout userType="admin">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  // Error state
  if (error) {
    return (
      <Layout userType="admin">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
          <button
            onClick={fetchData}
            className="px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 transition-colors flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-navy-800">University Applications</h1>
            <p className="text-navy-600 mt-1">
              {applications.length} total application(s) • {applicationsByUniversity.length} university(s)
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={fetchData}
              className="px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 transition-colors flex items-center"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-navy-100">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-navy-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search university, student email, or course..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="under_review">Under Review</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Clear Filters */}
            <div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setExpandedUniversity(null);
                }}
                className="w-full px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Universities List */}
        <div className="space-y-4">
          {filteredUniversities.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-12 text-center">
              <Building className="w-12 h-12 text-navy-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-navy-700 mb-2">No universities found</h3>
              <p className="text-navy-600 mb-4">Try adjusting your filters or search term</p>
            </div>
          ) : (
            filteredUniversities.map(uni => {
              const isExpanded = expandedUniversity === uni.universityId;
              
              return (
                <div key={uni.universityId} className="bg-white rounded-xl shadow-sm border border-navy-100 overflow-hidden">
                  {/* University Header */}
                  <button
                    onClick={() => setExpandedUniversity(isExpanded ? null : uni.universityId)}
                    className="w-full flex items-center justify-between p-6 hover:bg-navy-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-navy-100 rounded-lg flex items-center justify-center">
                        <Building className="w-6 h-6 text-navy-600" />
                      </div>
                      <div className="text-left">
                        <h3 className="text-lg font-semibold text-navy-800">{uni.universityName}</h3>
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-sm text-navy-600 flex items-center">
                            <Users className="w-4 h-4 mr-1" />
                            {uni.counts.total} application(s)
                          </span>
                          <div className="flex items-center space-x-2">
                            {uni.counts.pending > 0 && (
                              <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                                {uni.counts.pending} pending
                              </span>
                            )}
                            {uni.counts.accepted > 0 && (
                              <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                                {uni.counts.accepted} accepted
                              </span>
                            )}
                            {uni.counts.rejected > 0 && (
                              <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                                {uni.counts.rejected} rejected
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-navy-600" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-navy-600" />
                      )}
                    </div>
                  </button>

                  {/* Applications List (Expanded) */}
                  {isExpanded && (
                    <div className="border-t border-navy-100">
                      <div className="p-6">
                        <h4 className="text-sm font-semibold text-navy-700 mb-4 uppercase tracking-wider">
                          Applications for {uni.universityName}
                        </h4>
                        
                        {uni.applications.length === 0 ? (
                          <div className="text-center py-8 text-navy-500">
                            No applications for this university
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="bg-navy-50">
                                  <th className="px-4 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                                    Student Email
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                                    Course
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                                    Status
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                                    Application Date
                                  </th>
                                  <th className="px-4 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                                    Actions
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-navy-100">
                                {uni.applications.map(app => {
                                  const appId = getAppId(app);
                                  const status = getStatus(app);
                                  const requiresPayment = getRequiresPayment(app);
                                  
                                  return (
                                    <tr key={String(appId)} className="hover:bg-navy-50">
                                      {/* Student Email */}
                                      <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm font-medium text-navy-900">
                                          {getStudentEmail(app)}
                                        </div>
                                      </td>
                                      
                                      {/* Course */}
                                      <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm text-navy-900">
                                          {getCourseName(app)}
                                        </div>
                                      </td>
                                      
                                      {/* Status */}
                                      <td className="px-4 py-3 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(status)}`}>
                                          {getStatusIcon(status)}
                                          <span className="ml-1">{status.replace('_', ' ')}</span>
                                        </span>
                                      </td>
                                      
                                      {/* Application Date */}
                                      <td className="px-4 py-3 whitespace-nowrap text-sm text-navy-700">
                                        {formatDate(getCreatedDate(app))}
                                      </td>
                                  
                                      
                                      {/* Actions */}
                                      <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="flex items-center space-x-2">
                                          {/* View Button */}
                                          <Link
                                            to={`/admin/applications/${appId}`}
                                            className="inline-flex items-center px-3 py-1.5 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 text-sm"
                                            title="View Application"
                                          >
                                            <Eye className="w-3 h-3 mr-1" />
                                            View
                                          </Link>
                                          
                                          {/* Status Dropdown */}
                                          <div className="relative">
                                            <select
                                              value={status}
                                              onChange={(e) => handleStatusUpdate(appId, e.target.value)}
                                              disabled={updatingStatus[appId]}
                                              className="appearance-none px-3 py-1.5 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent"
                                            >
                                              <option value="pending">Pending</option>
                                              <option value="under_review">Under Review</option>
                                              <option value="accepted">Accepted</option>
                                              <option value="rejected">Rejected</option>
                                            </select>
                                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-navy-700">
                                              <ChevronDown className="w-4 h-4" />
                                            </div>
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
};

export default AdminApplications;