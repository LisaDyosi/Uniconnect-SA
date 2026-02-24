import React, { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import { adminAPI } from "../../utils/api";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  FileText,
  Mail,
  Building,
  BookOpen,
  Calendar,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  User,
  Eye,
  RefreshCw,
  File
} from "lucide-react";

export default function AdminApplicationsDetails() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docError, setDocError] = useState(null);

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await adminAPI.getApplicationById(id);

      const appData =
        res?.data?.data ||
        res?.data?.application ||
        res?.data ||
        null;

      if (!appData) throw new Error("No application data found");
      setApplication(appData);

      // fetch documents after we have the app
      await fetchDocuments();
    } catch (e) {
      console.error("fetchApplication error:", e);
      setError(e?.response?.data?.message || e.message || "Failed to load application");
      setApplication(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      setLoadingDocs(true);
      setDocError(null);

      const res = await adminAPI.getApplicationDocuments(id);
      const list = res?.data?.documents ?? [];

      setDocuments(Array.isArray(list) ? list : []);

      if (!list || list.length === 0) {
        setDocError("No documents found for this application/student.");
      }
    } catch (e) {
      console.error("fetchDocuments error:", e);
      setDocuments([]);
      setDocError(e?.response?.data?.message || "Failed to fetch documents");
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchApplication();
    // eslint-disable-next-line
  }, [id]);

  const handleStatusUpdate = async (newStatus) => {
    if (!application || updatingStatus) return;

    try {
      setUpdatingStatus(true);
      await adminAPI.updateApplicationStatus(id, { status: newStatus });

      setApplication((prev) => ({
        ...prev,
        Status: newStatus,
        status: newStatus
      }));

      alert(`Application status updated to: ${newStatus}`);
    } catch (e) {
      console.error("status update error:", e);
      alert("Failed to update status. Please try again.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (d) => {
    if (!d) return "N/A";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "N/A";
    return dt.toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || amount === 0) return "R 0.00";
    return new Intl.NumberFormat("en-ZA", {
      style: "currency",
      currency: "ZAR",
      minimumFractionDigits: 2
    }).format(Number(amount));
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "accepted":
        return "bg-green-100 text-green-800 border-green-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      case "under_review":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "pending":
      case "submitted":
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "accepted":
        return <CheckCircle className="w-5 h-5" />;
      case "rejected":
        return <XCircle className="w-5 h-5" />;
      case "under_review":
        return <Clock className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  const getFileIcon = (filePath) => {
    if (!filePath) return <File className="w-4 h-4 text-gray-500" />;
    const ext = String(filePath).split(".").pop().toLowerCase();
    let color = "text-gray-500";
    if (ext === "pdf") color = "text-red-500";
    else if (["doc", "docx"].includes(ext)) color = "text-blue-500";
    else if (["jpg", "jpeg", "png"].includes(ext)) color = "text-green-500";
    return <File className={`w-4 h-4 ${color}`} />;
  };

  const openUploadUrl = (filePath) => {
    if (!filePath) return null;
    // filePath is saved as filename in DB (e.g. 12345.pdf)
    return `http://localhost:5000/uploads/${filePath}`;
  };

  const handleViewDocument = (filePath) => {
    const url = openUploadUrl(filePath);
    if (!url) return alert("No file path found for this document");
    window.open(url, "_blank");
  };

  const handleDownloadDocument = (filePath, name) => {
    const url = openUploadUrl(filePath);
    if (!url) return alert("No file path found for this document");

    const link = document.createElement("a");
    link.href = url;
    link.download = name || "document";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const extractAppData = (app) => {
    if (!app) return null;

    return {
      id: app.ApplicationID || app.applicationID || app.ApplicationId || app.id || app._id || "N/A",
      studentName: app.StudentName || app.studentName || app.student?.name || app.user?.name || "N/A",
      studentEmail: app.StudentEmail || app.studentEmail || app.student?.email || app.user?.email || app.email || "N/A",
      universityName: app.UniversityName || app.universityName || app.university?.name || app.Name || "N/A",
      universityLocation: app.Location || app.universityLocation || app.university?.location || "N/A",
      courseName: app.CourseName || app.courseName || app.course?.name || "N/A",
      faculty: app.Faculty || app.faculty || "N/A",
      status: app.Status || app.status || "pending",
      createdDate: app.CreatedDate || app.CreatedAt || app.createdAt || app.createdDate || null,
      updatedDate: app.UpdatedDate || app.UpdatedAt || app.updatedAt || app.updatedDate || null,
      paymentCompleted: !!(app.PaymentCompleted || app.paymentCompleted),
      requiresPayment: !!(app.RequiresApplicationFee || app.requiresPayment),
      applicationFee: app.ApplicationFeeAmount || app.ApplicationFee || app.applicationFee || 0,
      proofOfPaymentPath: app.ProofOfPaymentPath || null,
      userId: app.UserID || app.userId || null
    };
  };

  const app = extractAppData(application);

  if (loading) {
    return (
      <Layout userType="admin">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="admin">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <Link
            to="/admin/applications"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Applications
          </Link>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl">
            <h3 className="font-bold text-lg mb-2">Error Loading Application</h3>
            <p>{error}</p>
            <button
              onClick={fetchApplication}
              className="mt-4 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : !application ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl">
            <h3 className="font-bold text-lg mb-2">Application Not Found</h3>
            <button
              onClick={fetchApplication}
              className="mt-4 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-navy-800">Application Details</h1>
                  <p className="text-navy-600 mt-1">Application ID: {app.id}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(app.status)}
                    <span className={`px-4 py-2 rounded-full text-sm font-medium border ${getStatusColor(app.status)}`}>
                      {app.status.replace("_", " ").toUpperCase()}
                    </span>
                  </div>

                  <div className="relative">
                    <select
                      value={app.status}
                      onChange={(e) => handleStatusUpdate(e.target.value)}
                      disabled={updatingStatus}
                      className="appearance-none px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="pending">Pending</option>
                      <option value="under_review">Under Review</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-navy-700">
                      <ArrowLeft className="w-4 h-4 rotate-90" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Details grid shortened here for clarity — keep your existing blocks */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <User className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Student Information</h3>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-navy-600">Name</p>
                      <p className="font-medium text-navy-900">{app.studentName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-navy-600">Email</p>
                      <p className="font-medium text-navy-900 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {app.studentEmail}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Building className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">University</h3>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-navy-600">University Name</p>
                      <p className="font-medium text-navy-900">{app.universityName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-navy-600">Location</p>
                      <p className="text-navy-900">{app.universityLocation}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Course Details</h3>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-navy-600">Course Name</p>
                      <p className="font-medium text-navy-900">{app.courseName}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Timeline</h3>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-navy-600">Applied Date</p>
                      <p className="font-medium text-navy-900">{formatDate(app.createdDate)}</p>
                    </div>
                    {app.updatedDate && (
                      <div>
                        <p className="text-sm text-navy-600">Last Updated</p>
                        <p className="text-navy-900">{formatDate(app.updatedDate)}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <DollarSign className="w-5 h-5 text-navy-600" />
                    <h3 className="font-semibold text-navy-800">Payment Information</h3>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-navy-600">Fee</p>
                      <p className="font-medium text-navy-900">{formatCurrency(app.applicationFee)}</p>
                    </div>
                  </div>
                </div>

                {/* ✅ DOCUMENTS */}
                <div className="bg-navy-50 border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-navy-600" />
                      <h3 className="font-semibold text-navy-800">Uploaded Documents</h3>
                    </div>
                    <button
                      onClick={fetchDocuments}
                      disabled={loadingDocs}
                      className="text-sm text-navy-600 hover:text-navy-800 flex items-center gap-1"
                      title="Refresh Documents"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingDocs ? "animate-spin" : ""}`} />
                    </button>
                  </div>

                  {loadingDocs ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-navy-600"></div>
                    </div>
                  ) : docError ? (
                    <div className="text-center py-4">
                      <p className="text-red-500 text-sm">{docError}</p>
                      <button onClick={fetchDocuments} className="mt-2 text-sm text-navy-600 hover:text-navy-800">
                        Try Again
                      </button>
                    </div>
                  ) : documents.length > 0 ? (
                    <div className="space-y-2">
                      {documents.map((doc, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-white rounded border border-navy-100"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {getFileIcon(doc.filePath)}
                            <span className="text-sm text-navy-700 truncate">
                              {doc.documentName || `Document ${index + 1}`}
                            </span>

                            {doc.documentType && (
                              <span className="text-xs text-navy-500 bg-navy-100 px-1.5 py-0.5 rounded">
                                {String(doc.documentType).replaceAll("_", " ")}
                              </span>
                            )}

                            {doc.source && (
                              <span className="text-xs text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                                {doc.source}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleViewDocument(doc.filePath)}
                              className="p-1 text-blue-600 hover:text-blue-800"
                              title="View"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDownloadDocument(doc.filePath, doc.documentName)}
                              className="p-1 text-navy-600 hover:text-navy-800"
                              title="Download"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-navy-500 italic">No documents found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
