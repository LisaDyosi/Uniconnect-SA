import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import { applicationsAPI } from "../utils/api";
import {
  Eye,
  RefreshCw,
  Filter,
  Search,
  FileText,
  Calendar,
  Upload,
  CheckCircle,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { useAuth } from "../context/authContext";

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  // Upload state (inside modal)
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);

      const studentId = user?.id ?? user?.UserID ?? user?.userId;

      if (!studentId) {
        setError("Unable to identify logged-in student.");
        setApplications([]);
        return;
      }

      const response = await applicationsAPI.getMyApplications(studentId);
      const list = response?.data ?? [];
      setApplications(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "Failed to load applications.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((a) => {
      const s = (a.status ?? a.Status ?? "").toLowerCase();
      const matchesStatus = status === "all" || s === status;

      const course = (a.courseName ?? a.CourseName ?? a.Name ?? "").toLowerCase();
      const uni = (a.universityName ?? a.UniversityName ?? "").toLowerCase();

      const matchesSearch = !term || course.includes(term) || uni.includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [applications, search, status]);

  const pill = (statusVal) => {
    const s = (statusVal || "").toLowerCase();
    if (s === "accepted") return "bg-green-100 text-green-800 border-green-200";
    if (s === "rejected") return "bg-red-100 text-red-800 border-red-200";
    if (s === "under_review") return "bg-blue-100 text-blue-800 border-blue-200";
    if (s === "submitted" || s === "pending") return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-navy-100 text-navy-800 border-navy-200";
  };

  const formatDate = (d) => {
    if (!d) return "N/A";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "N/A";
    return dt.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
  };

  const toBool01 = (v) => Number(v) === 1 || v === true || v === "1";

  const getApplicationDetails = (app) => {
    const applicationId = app.applicationID ?? app.ApplicationID ?? app.id ?? app._id;

    const requiresPaymentRaw = app.requiresPayment ?? app.RequiresApplicationFee ?? 0;
    const requiresPayment = toBool01(requiresPaymentRaw);

    const feeRaw = app.applicationFee ?? app.ApplicationFeeAmount ?? 0;
    const applicationFee = Number(feeRaw) || 0;

    const paymentCompleted = toBool01(app.paymentCompleted ?? app.PaymentCompleted ?? 0);

    const proofOfPaymentPath = app.proofOfPaymentPath ?? app.ProofOfPaymentPath ?? null;

    return {
      applicationId,
      courseName: app.courseName ?? app.CourseName ?? app.Name ?? "N/A",
      universityName: app.universityName ?? app.UniversityName ?? "N/A",
      status: app.status ?? app.Status ?? "submitted",
      submittedDate: app.createdAt ?? app.CreatedAt ?? app.createdDate ?? app.CreatedDate,
      updatedDate: app.updatedAt ?? app.UpdatedAt ?? app.updatedDate ?? app.UpdatedDate,
      notes: app.notes ?? app.Notes ?? app.AdminNotes ?? "",
      paymentCompleted,
      applicationFee,
      requiresPayment,
      proofOfPaymentPath,
      faculty: app.faculty ?? app.Faculty ?? null,
      location: app.location ?? app.Location ?? null,
      contactInfo: app.contactInfo ?? app.ContactInfo ?? null,
    };
  };

  const handleViewApplication = (application) => {
    setSelectedApplication(application);
    setShowDetails(true);

    // reset upload UI each time you open
    setUploading(false);
    setUploadError("");
    setUploadSuccess("");
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedApplication(null);

    setUploading(false);
    setUploadError("");
    setUploadSuccess("");
  };

  // Mock banking details (safe)
  const getMockBankingDetails = (applicationId) => ({
    bankName: "Standard Bank",
    accountName: "UniConnect SA Student Applications",
    accountNumber: "0123456789",
    branchCode: "051001",
    accountType: "Current Account",
    reference: `APP-${applicationId}`,
  });

  const handleFileUpload = async (e, applicationId) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File size must be less than 5MB");
      setUploadSuccess("");
      return;
    }

    const allowedTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Only PDF, JPG, and PNG files are allowed");
      setUploadSuccess("");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file); // must match multer key upload.single("file")

      const res = await applicationsAPI.uploadProofOfPayment(applicationId, formData);

      const ok = res?.data?.success === true || res?.success === true;
      if (!ok) {
        setUploadError(res?.data?.message || res?.message || "Upload failed. Please try again.");
        return;
      }

      setUploadSuccess("Proof of payment uploaded successfully!");
      setUploadError("");

      // refresh list so modal values update too
      await fetchApplications();

      // also refresh the selectedApplication object from updated list (so link/payment status reflects)
      setSelectedApplication((prev) => {
        if (!prev) return prev;
        const prevId = prev.applicationID ?? prev.ApplicationID ?? prev.id ?? prev._id;
        const updated = (applications || []).find((x) => {
          const id = x.applicationID ?? x.ApplicationID ?? x.id ?? x._id;
          return String(id) === String(prevId);
        });
        return updated || prev;
      });
    } catch (err) {
      console.error("Upload error:", err);
      setUploadError(err?.response?.data?.message || "Upload failed. Please try again.");
      setUploadSuccess("");
    } finally {
      setUploading(false);
      // reset the input so same file can be selected again
      e.target.value = "";
    }
  };

  if (loading) {
    return (
      <Layout userType="student">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="student">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-navy-800">My Applications</h2>
            <p className="text-navy-600 mt-1">View and track your submitted applications.</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchApplications}
              className="px-4 py-2 border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
            >
              <RefreshCw className="w-4 h-4 mr-2 text-navy-600" />
              Refresh
            </button>
            <Link
              to="/universities"
              className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: "#334e68", color: "white" }}
            >
              New Application
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
        )}

        {/* Filters */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-navy-100">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by course or university..."
                className="w-full pl-10 pr-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
              >
                <option value="all">All statuses</option>
                <option value="under_review">Under Review</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="pending">Pending</option>
              </select>

              <div className="px-3 py-2 border border-navy-200 rounded-lg bg-white flex items-center">
                <Filter className="w-4 h-4 text-navy-500" />
              </div>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-12 text-center">
            <div className="text-6xl mb-4">📨</div>
            <h3 className="text-xl font-semibold text-navy-800 mb-2">No applications found</h3>
            <p className="text-navy-600 mb-6">Try adjusting your filters or apply to a course.</p>
            <Link to="/universities" className="bg-navy-600 text-white px-6 py-3 rounded-lg hover:bg-navy-700 transition-colors">
              Browse Universities
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-navy-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-navy-50">
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">University</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Submitted</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {filtered.map((a) => {
                    const details = getApplicationDetails(a);

                    return (
                      <tr key={String(details.applicationId)} className="hover:bg-navy-50">
                        <td className="px-6 py-4 text-navy-700 font-medium">{details.universityName}</td>
                        <td className="px-6 py-4 text-navy-700">{details.courseName}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${pill(details.status)}`}>
                            {String(details.status).replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-navy-700">{formatDate(details.submittedDate)}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleViewApplication(a)}
                            className="inline-flex items-center px-3 py-2 border border-navy-200 rounded-lg hover:bg-navy-50 text-navy-700"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Application Details Modal */}
        {showDetails && selectedApplication && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold text-navy-800">Application Details</h3>
                  <button onClick={closeDetails} className="text-navy-500 hover:text-navy-700">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {(() => {
                  const app = getApplicationDetails(selectedApplication);
                  const bankingDetails = getMockBankingDetails(app.applicationId);

                  return (
                    <div className="space-y-6">
                      {/* Header with Status */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-navy-50 rounded-lg">
                        <div>
                          <h4 className="text-lg font-semibold text-navy-800">{app.courseName}</h4>
                          <p className="text-navy-600">{app.universityName}</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`px-4 py-2 rounded-full text-sm font-medium border ${pill(app.status)}`}>
                            {String(app.status).replace("_", " ").toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Left */}
                        <div className="space-y-4">
                          <div className="border border-navy-100 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <BookOpen className="w-5 h-5 text-navy-600" />
                              <h5 className="font-medium text-navy-800">Course Information</h5>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-navy-600">Course Name:</span>
                                <span className="font-medium">{app.courseName}</span>
                              </div>

                              {app.faculty && (
                                <div className="flex justify-between">
                                  <span className="text-navy-600">Faculty:</span>
                                  <span>{app.faculty}</span>
                                </div>
                              )}

                              <div className="flex justify-between">
                                <span className="text-navy-600">University:</span>
                                <span className="font-medium">{app.universityName}</span>
                              </div>

                              {app.location && (
                                <div className="flex justify-between">
                                  <span className="text-navy-600">Location:</span>
                                  <span>{app.location}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="border border-navy-100 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <Calendar className="w-5 h-5 text-navy-600" />
                              <h5 className="font-medium text-navy-800">Timeline</h5>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-navy-600">Submitted:</span>
                                <span>{formatDate(app.submittedDate)}</span>
                              </div>
                              {app.updatedDate && (
                                <div className="flex justify-between">
                                  <span className="text-navy-600">Last Updated:</span>
                                  <span>{formatDate(app.updatedDate)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right */}
                        <div className="space-y-4">
                          <div className="border border-navy-100 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-3">
                              {/* R badge instead of DollarSign */}
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-navy-100 text-navy-700 font-bold text-sm">
                                R
                              </span>
                              <h5 className="font-medium text-navy-800">Payment Information</h5>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-navy-600">Payment Required:</span>
                                <span>{app.requiresPayment ? "Yes" : "No"}</span>
                              </div>

                              {app.requiresPayment ? (
                                <div className="flex justify-between">
                                  <span className="text-navy-600">Fee Amount:</span>
                                  <span className="font-medium">R {Number(app.applicationFee || 0).toFixed(2)}</span>
                                </div>
                              ) : null}

                              <div className="flex justify-between">
                                <span className="text-navy-600">Payment Status:</span>
                                <span className={`font-medium ${app.paymentCompleted ? "text-green-600" : "text-yellow-600"}`}>
                                  {app.paymentCompleted ? "Completed" : "Pending"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* SHOW BANKING + UPLOAD ONLY IF PAYMENT REQUIRED */}
                          {app.requiresPayment && (
                            <>
                              {/* Banking details (mock) */}
                              <div className="border border-navy-100 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Bank className="w-5 h-5 text-navy-600" />
                                  <h5 className="font-medium text-navy-800">Banking Details</h5>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                  <div>
                                    <div className="text-navy-600">Bank</div>
                                    <div className="text-navy-800 font-medium">{bankingDetails.bankName}</div>
                                  </div>
                                  <div>
                                    <div className="text-navy-600">Account Name</div>
                                    <div className="text-navy-800 font-medium">{bankingDetails.accountName}</div>
                                  </div>
                                  <div>
                                    <div className="text-navy-600">Account Number</div>
                                    <div className="text-navy-800 font-medium">{bankingDetails.accountNumber}</div>
                                  </div>
                                  <div>
                                    <div className="text-navy-600">Branch Code</div>
                                    <div className="text-navy-800 font-medium">{bankingDetails.branchCode}</div>
                                  </div>
                                  <div className="md:col-span-2">
                                    <div className="text-navy-600">Reference</div>
                                    <div className="text-navy-800 font-medium">{bankingDetails.reference}</div>
                                  </div>
                                </div>

                                <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm">
                                  <div className="flex items-start">
                                    <AlertCircle className="w-5 h-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                                    <div className="text-blue-800">
                                      Use <strong>{bankingDetails.reference}</strong> as your payment reference. Then upload proof of payment below.
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Upload proof of payment */}
                              <div className="border border-navy-100 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Upload className="w-5 h-5 text-navy-600" />
                                  <h5 className="font-medium text-navy-800">
                                    {app.paymentCompleted ? "Proof of Payment Uploaded" : "Upload Proof of Payment"}
                                  </h5>
                                </div>

                                {uploadSuccess ? (
                                  <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3 mb-3">
                                    <div className="flex items-center">
                                      <CheckCircle className="w-5 h-5 mr-2" />
                                      {uploadSuccess}
                                    </div>
                                  </div>
                                ) : null}

                                {uploadError ? (
                                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 mb-3">
                                    <div className="flex items-center">
                                      <AlertCircle className="w-5 h-5 mr-2" />
                                      {uploadError}
                                    </div>
                                  </div>
                                ) : null}

                                {app.paymentCompleted ? (
                                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center">
                                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                                        <span className="text-green-800 font-medium">Payment proof uploaded.</span>
                                      </div>
                                      {app.proofOfPaymentPath ? (
                                        <a
                                          href={app.proofOfPaymentPath}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-green-700 hover:text-green-900 underline"
                                        >
                                          View file
                                        </a>
                                      ) : null}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-navy-200 rounded-lg p-6 hover:border-navy-300 transition-colors">
                                    <p className="text-navy-700 text-center mb-2">Upload your proof of payment (PDF/JPG/PNG)</p>
                                    <p className="text-navy-600 text-sm text-center mb-4">Max 5MB</p>

                                    <label className="cursor-pointer">
                                      <div
                                        className="px-4 py-2 rounded-lg flex items-center justify-center"
                                        style={{ backgroundColor: "#334e68", color: "white" }}
                                      >
                                        <span>{uploading ? "Uploading..." : "Select File"}</span>
                                        {uploading && (
                                          <div className="ml-2 animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        )}
                                      </div>

                                      <input
                                        type="file"
                                        className="hidden"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        disabled={uploading}
                                        onChange={(e) => handleFileUpload(e, app.applicationId)}
                                      />
                                    </label>
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Notes */}
                      {app.notes ? (
                        <div className="border border-navy-100 rounded-lg p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <FileText className="w-5 h-5 text-navy-600" />
                            <h5 className="font-medium text-navy-800">Application Notes</h5>
                          </div>
                          <div className="bg-yellow-50 border border-yellow-100 rounded p-3">
                            <p className="text-navy-700 whitespace-pre-line">{app.notes}</p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Applications;
