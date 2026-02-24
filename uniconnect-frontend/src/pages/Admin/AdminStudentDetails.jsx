import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import { adminAPI } from "../../utils/api";
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  User, 
  Calendar, 
  MapPin, 
  FileText, 
  CheckCircle,
  XCircle,
  BookOpen,
  Building,
  GraduationCap,
  Shield,
  Download,
  MessageSquare,
  Clock,
  Briefcase,
  School,
  Award,
  Globe,
  Users,
  Home,
  File,
  Image,
  RefreshCw
} from "lucide-react";

export default function AdminStudentDetails() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applications, setApplications] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch student details
      const studentRes = await adminAPI.getStudentById(id);
      const studentData = studentRes?.data?.student || studentRes?.data?.data || studentRes?.data;
      
      if (!studentData) {
        throw new Error("Student not found");
      }
      
      setStudent(studentData);

      // Fetch student's applications
      await fetchApplications();

      // Fetch student's documents
      await fetchDocuments();

    } catch (e) {
      console.error("Error fetching student data:", e);
      setError(e?.response?.data?.message || e.message || "Failed to load student data.");
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async () => {
    try {
      setLoadingApplications(true);
      // This assumes you have an endpoint to get applications by student
      // If not, you might need to filter from all applications
      const params = { studentId: id };
      const res = await adminAPI.getApplications(params);
      const apps = res?.data?.applications || res?.data || [];
      setApplications(Array.isArray(apps) ? apps : []);
    } catch (e) {
      console.error("Error fetching applications:", e);
      setApplications([]);
    } finally {
      setLoadingApplications(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      setLoadingDocuments(true);
      // Try to get documents from student data or a separate endpoint
      const studentRes = await adminAPI.getStudentById(id);
      const studentData = studentRes?.data?.student || studentRes?.data?.data || studentRes?.data;
      
      const docs = [];
      
      // Check for common document fields
      const documentFields = [
        { field: 'IDDocument', name: 'ID Document' },
        { field: 'idDocument', name: 'ID Document' },
        { field: 'MatricCertificate', name: 'Matric Certificate' },
        { field: 'matricCertificate', name: 'Matric Certificate' },
        { field: 'ProofOfAddress', name: 'Proof of Address' },
        { field: 'proofOfAddress', name: 'Proof of Address' },
        { field: 'Transcript', name: 'Academic Transcript' },
        { field: 'transcript', name: 'Academic Transcript' },
        { field: 'ProofOfPaymentPath', name: 'Proof of Payment' },
        { field: 'proofOfPaymentPath', name: 'Proof of Payment' },
      ];

      documentFields.forEach(({ field, name }) => {
        if (studentData[field] && studentData[field] !== 'N/A' && studentData[field] !== '') {
          docs.push({
            name: name,
            url: studentData[field],
            type: field,
            uploadedAt: studentData.CreatedAt || new Date().toISOString()
          });
        }
      });

      // Also check for documents array
      if (studentData.documents && Array.isArray(studentData.documents)) {
        studentData.documents.forEach(doc => {
          docs.push({
            name: doc.name || doc.documentType || 'Document',
            url: doc.path || doc.url || doc.filePath,
            type: doc.documentType || 'document',
            uploadedAt: doc.uploadedAt || studentData.CreatedAt
          });
        });
      }

      setDocuments(docs);
    } catch (e) {
      console.error("Error fetching documents:", e);
      setDocuments([]);
    } finally {
      setLoadingDocuments(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchStudentData();
    }
  }, [id]);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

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

  const getFileIcon = (fileName) => {
    if (!fileName) return <File className="w-4 h-4 text-gray-500" />;
    
    const extension = fileName.split('.').pop().toLowerCase();
    let color = 'text-gray-500';
    
    if (extension === 'pdf') color = 'text-red-500';
    else if (['doc', 'docx'].includes(extension)) color = 'text-blue-500';
    else if (['jpg', 'jpeg', 'png', 'gif'].includes(extension)) color = 'text-green-500';
    
    return <File className={`w-4 h-4 ${color}`} />;
  };

  const handleViewDocument = (url) => {
    if (!url) {
      alert('No document URL available');
      return;
    }
    
    if (url.startsWith('http') || url.startsWith('//')) {
      window.open(url, '_blank');
    } else {
      const baseUrl = 'http://localhost:5000';
      const fullUrl = `${baseUrl}${url.startsWith('/') ? url : '/' + url}`;
      window.open(fullUrl, '_blank');
    }
  };

  const handleDownloadDocument = (url, name) => {
    if (!url) {
      alert('No document URL available');
      return;
    }
    
    const link = document.createElement('a');
    
    if (url.startsWith('http') || url.startsWith('//')) {
      link.href = url;
    } else {
      const baseUrl = 'http://localhost:5000';
      link.href = `${baseUrl}${url.startsWith('/') ? url : '/' + url}`;
    }
    
    link.download = name || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <Layout userType="admin">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  if (error || !student) {
    return (
      <Layout userType="admin">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <Link
              to="/admin/students"
              className="inline-flex items-center px-4 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Students
            </Link>
          </div>
          
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl">
            <h3 className="font-bold text-lg mb-2">Error Loading Student</h3>
            <p>{error || "Student not found"}</p>
            <button
              onClick={fetchStudentData}
              className="mt-4 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  // Calculate application statistics
  const applicationStats = {
    total: applications.length,
    accepted: applications.filter(app => (app.Status || app.status)?.toLowerCase() === 'accepted').length,
    pending: applications.filter(app => 
      ['pending', 'submitted', 'under_review'].includes((app.Status || app.status)?.toLowerCase())
    ).length,
    rejected: applications.filter(app => (app.Status || app.status)?.toLowerCase() === 'rejected').length
  };

  return (
    <Layout userType="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Back Button */}
        <div>
          <Link
            to="/admin/students"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Students
          </Link>
        </div>

        {/* Student Header */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-navy-100 rounded-full flex items-center justify-center">
                <User className="w-10 h-10 text-navy-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-navy-800">
                  {student.Name || student.name || "Unknown Student"}
                </h1>
                <div className="flex flex-wrap gap-4 mt-2">
                  <div className="flex items-center gap-2 text-navy-600">
                    <Mail className="w-4 h-4" />
                    <span>{student.Email || student.email}</span>
                  </div>
                  {student.ContactInfo && (
                    <div className="flex items-center gap-2 text-navy-600">
                      <Phone className="w-4 h-4" />
                      <span>{student.ContactInfo}</span>
                    </div>
                  )}
                  {student.IDNumber && (
                    <div className="flex items-center gap-2 text-navy-600">
                      <Shield className="w-4 h-4" />
                      <span>ID: {student.IDNumber}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-end">
              <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                student.EmailVerified 
                  ? 'bg-green-100 text-green-800 border border-green-200' 
                  : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
              }`}>
                {student.EmailVerified ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Verified Account
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 mr-2" />
                    Unverified Email
                  </>
                )}
              </div>
              <div className="mt-2 text-sm text-navy-500">
                Member since {formatDate(student.CreatedAt || student.createdAt)}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-navy-100">
            <nav className="flex space-x-8">
              <button
                onClick={() => setActiveTab('profile')}
                className={`py-3 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'profile'
                    ? 'border-navy-600 text-navy-700'
                    : 'border-transparent text-navy-500 hover:text-navy-700 hover:border-navy-300'
                }`}
              >
                <User className="w-4 h-4 inline mr-2" />
                Profile Details
              </button>
              <button
                onClick={() => setActiveTab('applications')}
                className={`py-3 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'applications'
                    ? 'border-navy-600 text-navy-700'
                    : 'border-transparent text-navy-500 hover:text-navy-700 hover:border-navy-300'
                }`}
              >
                <BookOpen className="w-4 h-4 inline mr-2" />
                Applications ({applicationStats.total})
              </button>
              <button
                onClick={() => setActiveTab('documents')}
                className={`py-3 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'documents'
                    ? 'border-navy-600 text-navy-700'
                    : 'border-transparent text-navy-500 hover:text-navy-700 hover:border-navy-300'
                }`}
              >
                <FileText className="w-4 h-4 inline mr-2" />
                Documents ({documents.length})
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="text-sm text-navy-600 mb-1">Total Applications</div>
                  <div className="text-2xl font-bold text-navy-800">{applicationStats.total}</div>
                </div>
                <div className="bg-green-50 border border-green-100 rounded-lg p-4">
                  <div className="text-sm text-green-600 mb-1">Accepted</div>
                  <div className="text-2xl font-bold text-green-800">{applicationStats.accepted}</div>
                </div>
                <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4">
                  <div className="text-sm text-yellow-600 mb-1">Pending</div>
                  <div className="text-2xl font-bold text-yellow-800">{applicationStats.pending}</div>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-lg p-4">
                  <div className="text-sm text-red-600 mb-1">Rejected</div>
                  <div className="text-2xl font-bold text-red-800">{applicationStats.rejected}</div>
                </div>
              </div>

              {/* Personal Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="border border-navy-100 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <User className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Personal Information</h3>
                  </div>
                  <div className="space-y-4">
                    {student.IDNumber && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">ID Number</span>
                        <span className="font-medium text-navy-900">{student.IDNumber}</span>
                      </div>
                    )}
                    {student.DateOfBirth && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Date of Birth</span>
                        <span className="font-medium text-navy-900">{formatDate(student.DateOfBirth)}</span>
                      </div>
                    )}
                    {student.Gender && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Gender</span>
                        <span className="font-medium text-navy-900">{student.Gender}</span>
                      </div>
                    )}
                    {student.Nationality && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Nationality</span>
                        <span className="font-medium text-navy-900">{student.Nationality}</span>
                      </div>
                    )}
                    {student.Race && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Race</span>
                        <span className="font-medium text-navy-900">{student.Race}</span>
                      </div>
                    )}
                    {student.Disability && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Disability</span>
                        <span className="font-medium text-navy-900">{student.Disability}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact Information */}
                <div className="border border-navy-100 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Phone className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Contact Information</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-navy-600">Email Address</span>
                      <span className="font-medium text-navy-900">{student.Email || student.email}</span>
                    </div>
                    {student.ContactInfo && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Phone Number</span>
                        <span className="font-medium text-navy-900">{student.ContactInfo}</span>
                      </div>
                    )}
                    {student.Address && (
                      <div className="flex justify-between items-start">
                        <span className="text-navy-600">Physical Address</span>
                        <span className="font-medium text-navy-900 text-right max-w-xs">{student.Address}</span>
                      </div>
                    )}
                    {student.City && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">City/Town</span>
                        <span className="font-medium text-navy-900">{student.City}</span>
                      </div>
                    )}
                    {student.Province && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Province</span>
                        <span className="font-medium text-navy-900">{student.Province}</span>
                      </div>
                    )}
                    {student.PostalCode && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Postal Code</span>
                        <span className="font-medium text-navy-900">{student.PostalCode}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Academic Information */}
                <div className="border border-navy-100 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <GraduationCap className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Academic Information</h3>
                  </div>
                  <div className="space-y-4">
                    {student.CurrentSchool && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Current School</span>
                        <span className="font-medium text-navy-900">{student.CurrentSchool}</span>
                      </div>
                    )}
                    {student.YearOfCompletion && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Year of Completion</span>
                        <span className="font-medium text-navy-900">{student.YearOfCompletion}</span>
                      </div>
                    )}
                    {student.MatricType && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Matric Type</span>
                        <span className="font-medium text-navy-900">{student.MatricType}</span>
                      </div>
                    )}
                    {student.Subjects && (
                      <div>
                        <span className="text-navy-600 block mb-2">Subjects</span>
                        <div className="bg-navy-50 p-3 rounded-lg">
                          <p className="text-navy-800">{student.Subjects}</p>
                        </div>
                      </div>
                    )}
                    {student.AdditionalQualifications && (
                      <div>
                        <span className="text-navy-600 block mb-2">Additional Qualifications</span>
                        <div className="bg-navy-50 p-3 rounded-lg">
                          <p className="text-navy-800">{student.AdditionalQualifications}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Family & Background */}
                <div className="border border-navy-100 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Family & Background</h3>
                  </div>
                  <div className="space-y-4">
                    {student.ParentName && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Parent/Guardian Name</span>
                        <span className="font-medium text-navy-900">{student.ParentName}</span>
                      </div>
                    )}
                    {student.ParentContact && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Parent Contact</span>
                        <span className="font-medium text-navy-900">{student.ParentContact}</span>
                      </div>
                    )}
                    {student.ParentOccupation && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Parent Occupation</span>
                        <span className="font-medium text-navy-900">{student.ParentOccupation}</span>
                      </div>
                    )}
                    {student.HouseholdIncome && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Household Income</span>
                        <span className="font-medium text-navy-900">R {student.HouseholdIncome}</span>
                      </div>
                    )}
                    {student.FinancialAid && (
                      <div className="flex justify-between items-center">
                        <span className="text-navy-600">Financial Aid Needed</span>
                        <span className="font-medium text-navy-900">{student.FinancialAid ? 'Yes' : 'No'}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Notes Section */}
              {(student.AdminNotes || student.notes) && (
                <div className="border border-navy-100 rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Admin Notes</h3>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-100 rounded p-4">
                    <p className="text-navy-700 whitespace-pre-line">
                      {student.AdminNotes || student.notes}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'applications' && (
            <div className="space-y-6">
              {loadingApplications ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                </div>
              ) : applications.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-12 h-12 text-navy-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-navy-700 mb-2">No Applications Found</h3>
                  <p className="text-navy-600">This student hasn't submitted any applications yet.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-navy-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            University
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            Course
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            Applied Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            Last Updated
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-navy-100">
                        {applications.map((app) => {
                          const appId = app.ApplicationID || app.applicationID || app.id;
                          const status = app.Status || app.status || 'pending';
                          
                          return (
                            <tr key={appId} className="hover:bg-navy-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="font-medium text-navy-900">
                                  {app.UniversityName || app.universityName || 'N/A'}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-navy-900">
                                  {app.CourseName || app.courseName || app.Name || 'N/A'}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(status)}`}>
                                  {status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-navy-700">
                                {formatDate(app.CreatedDate || app.CreatedAt || app.createdAt)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-navy-700">
                                {formatDate(app.UpdatedDate || app.UpdatedAt || app.updatedAt)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <Link
                                  to={`/admin/applications/${appId}`}
                                  className="text-navy-600 hover:text-navy-900"
                                >
                                  View Details
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-6">
              {loadingDocuments ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                </div>
              ) : documents.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-navy-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-navy-700 mb-2">No Documents Found</h3>
                  <p className="text-navy-600">This student hasn't uploaded any documents yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {documents.map((doc, index) => (
                    <div key={index} className="border border-navy-100 rounded-lg p-4 hover:bg-navy-50">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {getFileIcon(doc.url)}
                          <div>
                            <h4 className="font-medium text-navy-900">{doc.name}</h4>
                            <p className="text-xs text-navy-500">{doc.type}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleViewDocument(doc.url)}
                            className="p-1 text-blue-600 hover:text-blue-800"
                            title="View"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDownloadDocument(doc.url, doc.name)}
                            className="p-1 text-navy-600 hover:text-navy-800"
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {doc.uploadedAt && (
                        <div className="text-xs text-navy-400">
                          Uploaded: {formatDateTime(doc.uploadedAt)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}