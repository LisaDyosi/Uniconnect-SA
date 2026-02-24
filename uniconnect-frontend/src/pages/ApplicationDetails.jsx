import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { applicationsAPI } from '../utils/api';
import { ArrowLeft, RefreshCw, Upload, CheckCircle, AlertCircle, DollarSign, Bank, FileText } from 'lucide-react';

const ApplicationDetails = () => {
  const { applicationId } = useParams();

  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  const fetchOne = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await applicationsAPI.getApplication(applicationId);
      setApp(res?.data || null);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || 'Failed to load application details.');
      setApp(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOne();
  }, [applicationId]);

  const formatDate = (d) => {
    if (!d) return 'N/A';
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return 'N/A';
    return dt.toLocaleString('en-ZA');
  };
const getPaymentDetails = () => {
  if (!app) return null;

  const requiresPaymentRaw =
    app.RequiresApplicationFee ??
    app.requiresPayment ??
    0;

  const feeRaw =
    app.ApplicationFeeAmount ??
    app.applicationFee ??
    0;

  return {
    requiresPayment: Number(requiresPaymentRaw) === 1,
    applicationFee: Number(feeRaw) || 0,
    paymentCompleted: Number(app.PaymentCompleted ?? app.paymentCompleted ?? 0) === 1,
    proofOfPaymentPath: app.ProofOfPaymentPath ?? app.proofOfPaymentPath ?? null,
    universityName: app.UniversityName ?? app.universityName ?? "the University",
    courseName: app.CourseName ?? app.courseName ?? "your course",
    proofUploadedAt: app.ProofOfPaymentUploadedAt ?? app.proofOfPaymentUploadedAt ?? null,
  };
};


  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !app) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size must be less than 5MB');
      return;
    }

    // Check file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Only PDF, JPG, and PNG files are allowed');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('applicationId', applicationId);

      // Call your upload API endpoint
      const response = await applicationsAPI.uploadProofOfPayment(applicationId, formData);
      
      if (response?.success || response?.data?.success) {
        setUploadSuccess('Proof of payment uploaded successfully!');
        // Refresh application details
        fetchOne();
      } else {
        setUploadError(response?.message || 'Upload failed. Please try again.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError(err?.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  // Banking details - you can customize these
  const bankingDetails = {
    bankName: "Standard Bank",
    accountName: "UniConnect SA Student Applications",
    accountNumber: "0123456789",
    branchCode: "051001",
    accountType: "Current Account",
    reference: `APP-${applicationId}`
  };

  if (loading) {
    return (
      <Layout userType="student">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="student">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/applications" className="inline-flex items-center text-navy-600 hover:text-navy-800">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Applications
          </Link>

          <button
            onClick={fetchOne}
            className="px-4 py-2 border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2 text-navy-600" />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {!app ? (
          <div className="bg-white border border-navy-100 rounded-xl p-8 text-center">
            <p className="text-navy-700 font-medium">Application not found</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Main Application Details */}
            <div className="bg-white border border-navy-100 rounded-xl p-6 space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-navy-800">
                  {app.courseName || app.CourseName || 'Application'}
                </h1>
                <p className="text-navy-600">
                  {app.universityName || app.UniversityName || 'University'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-navy-600">Application ID</div>
                  <div className="text-navy-800 font-medium">
                    #{app.applicationID || app.ApplicationID || app.id || app._id}
                  </div>
                </div>
                <div>
                  <div className="text-navy-600">Status</div>
                  <div className="text-navy-800 font-medium">
                    {String(app.status || app.Status || 'submitted').replace('_', ' ')}
                  </div>
                </div>
                <div>
                  <div className="text-navy-600">Submitted</div>
                  <div className="text-navy-800 font-medium">
                    {formatDate(app.createdAt || app.CreatedAt || app.createdDate || app.CreatedDate)}
                  </div>
                </div>
                <div>
                  <div className="text-navy-600">Last Updated</div>
                  <div className="text-navy-800 font-medium">
                    {formatDate(app.updatedAt || app.UpdatedAt || app.updatedDate || app.UpdatedDate)}
                  </div>
                </div>
              </div>

            </div>

            {/* Payment Section - ALWAYS SHOW FOR UNIVERSITIES THAT REQUIRE PAYMENT */}
            {(() => {
              const payment = getPaymentDetails();
              
              if (!payment || !payment.requiresPayment) {
                return null; // Don't show payment section if no payment required
              }

              return (
                <div className="bg-white border border-navy-100 rounded-xl p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-navy-800 flex items-center">
                     
                      Payment Information
                    </h2>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${payment.paymentCompleted ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-yellow-100 text-yellow-800 border border-yellow-200'}`}>
                      {payment.paymentCompleted ? 'Payment Completed' : 'Payment Pending'}
                    </div>
                  </div>

                  {/* Banking Details */}
                  <div className="border border-navy-100 rounded-lg p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <h3 className="text-lg font-semibold text-navy-800">Banking Details</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-navy-600 text-sm">Bank Name</div>
                        <div className="text-navy-800 font-medium">{bankingDetails.bankName}</div>
                      </div>
                      <div>
                        <div className="text-navy-600 text-sm">Account Name</div>
                        <div className="text-navy-800 font-medium">{bankingDetails.accountName}</div>
                      </div>
                      <div>
                        <div className="text-navy-600 text-sm">Account Number</div>
                        <div className="text-navy-800 font-medium">{bankingDetails.accountNumber}</div>
                      </div>
                      <div>
                        <div className="text-navy-600 text-sm">Branch Code</div>
                        <div className="text-navy-800 font-medium">{bankingDetails.branchCode}</div>
                      </div>
                      <div className="md:col-span-2">
                        <div className="text-navy-600 text-sm">Account Type</div>
                        <div className="text-navy-800 font-medium">{bankingDetails.accountType}</div>
                      </div>
                    </div>

                    {/* Important Note */}
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                      <div className="flex items-start">
                        <AlertCircle className="w-5 h-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-blue-800 mb-1">Important Payment Instructions:</p>
                          <ul className="text-blue-700 text-sm space-y-1">
                            <li>• Use <strong>Application ID: {bankingDetails.reference}</strong> as your payment reference</li>
                            <li>• Payment amount: <strong>R {payment.applicationFee.toFixed(2)}</strong></li>
                            <li>• Make payment to the account details above</li>
                            <li>• Upload proof of payment after completing the transaction</li>
                            <li>• Applications without proof of payment may be delayed</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Upload Proof of Payment Section - SHOW EVEN IF PAYMENT IS COMPLETED */}
                  <div className="border border-navy-100 rounded-lg p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Upload className="w-5 h-5 text-navy-600" />
                      <h3 className="text-lg font-semibold text-navy-800">
                        {payment.paymentCompleted ? 'Proof of Payment Uploaded' : 'Upload Proof of Payment'}
                      </h3>
                    </div>

                    {/* Show success message if payment is completed */}
                    {payment.paymentCompleted ? (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                            <div>
                              <p className="font-medium text-green-800">Proof of payment has been uploaded</p>
                              <p className="text-green-700 text-sm">Your payment has been verified and received</p>
                            </div>
                          </div>
                          {payment.proofOfPaymentPath && (
                            <a
                              href={payment.proofOfPaymentPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-green-700 hover:text-green-900 underline"
                            >
                              View Uploaded File
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Upload section for pending payments */
                      <>
                        {uploadSuccess ? (
                          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3 mb-4">
                            <div className="flex items-center">
                              <CheckCircle className="w-5 h-5 mr-2" />
                              {uploadSuccess}
                            </div>
                          </div>
                        ) : uploadError ? (
                          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 mb-4">
                            <div className="flex items-center">
                              <AlertCircle className="w-5 h-5 mr-2" />
                              {uploadError}
                            </div>
                          </div>
                        ) : null}

                        <div className="space-y-4">
                          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                            <p className="text-blue-800 text-sm">
                              <strong>How to upload proof of payment:</strong>
                            </p>
                            <ol className="text-blue-700 text-sm mt-2 space-y-1 pl-5 list-decimal">
                              <li>Make payment using the banking details above</li>
                              <li>Take a screenshot or photo of your payment confirmation</li>
                              <li>Upload the file here (PDF, JPG, or PNG format)</li>
                              <li>File size must be less than 5MB</li>
                              <li>Ensure your payment reference is clearly visible</li>
                            </ol>
                          </div>

                          <div className="flex flex-col items-center justify-center border-2 border-dashed border-navy-200 rounded-lg p-8 hover:border-navy-300 transition-colors">
                            <Upload className="w-10 h-10 text-navy-500 mb-3" />
                            <p className="text-navy-700 text-center mb-2">
                              Upload your proof of payment here
                            </p>
                            <p className="text-navy-600 text-sm text-center mb-4">
                              Accepted formats: PDF, JPG, PNG (Max 5MB)
                            </p>
                            
                            <label className="cursor-pointer">
                              <div className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                                style={{ backgroundColor: '#334e68', color: 'white' }}>
                                <span>{uploading ? 'Uploading...' : 'Select File'}</span>
                                {uploading && (
                                  <div className="ml-2 animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                )}
                              </div>
                              <input
                                type="file"
                                className="hidden"
                                onChange={handleFileUpload}
                                accept=".pdf,.jpg,.jpeg,.png"
                                disabled={uploading || payment.paymentCompleted}
                              />
                            </label>
                          </div>
                        </div>
                      </>
                    )}

                  </div>
                </div>
              );
            })()}

          </div>
        )}
      </div>
    </Layout>
  );
};

export default ApplicationDetails;