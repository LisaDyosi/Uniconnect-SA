import React, { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import { studentAPI } from "../utils/api";
import { RefreshCw, Upload, Save, Edit, X, User, File } from "lucide-react";

export default function Profile() {
  const [basicProfile, setBasicProfile] = useState(null);
  const [extraProfile, setExtraProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(null);

  // Editing states
  const [isEditingRegistration, setIsEditingRegistration] = useState(false);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [isEditingEmergency, setIsEditingEmergency] = useState(false);
  const [isEditingExtra, setIsEditingExtra] = useState(false);

  // Editable fields for Registration Details
  const [editRegistration, setEditRegistration] = useState({
    name: "",
    idNumber: "",
    dateOfBirth: "",
    gender: "",
  });

  // Editable fields for Contact Information
  const [editContact, setEditContact] = useState({
    email: "",
    contactInfo: "",
    address: "",
    race: "",
    disabilityStatus: false,
    bursaryRequired: false,
  });

  const [editEmergency, setEditEmergency] = useState({
    name: "",
    relationship: "",
    contactInfo: "",
    email: "",
  });

  const [editExtra, setEditExtra] = useState({
    citizenship: "",
    homeLanguage: "",
    otherLanguages: "",
    schoolName: "",
    highestGradePassed: "",
    yearCompleted: "",
    residentialStatus: "",
    residentialAddress: "",
  });

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      // Fetch all data in parallel
      const [profileRes, extraRes, docsRes] = await Promise.all([
        studentAPI.getProfile(),
        studentAPI.getExtraProfile(),
        studentAPI.getProfileDocuments(),
      ]);

      const profileData = profileRes.data?.profile;
      const extraData = extraRes.data?.extra;
      const docsData = docsRes.data?.documents || [];

      if (!profileData) {
        throw new Error("No profile data received");
      }

      setBasicProfile(profileData);
      setExtraProfile(extraData);
      setDocuments(docsData);

      // Set editable fields from loaded data
      setEditRegistration({
        name: profileData.name || "",
        idNumber: profileData.idNumber || "",
        dateOfBirth: profileData.dateOfBirth ? profileData.dateOfBirth.split('T')[0] : "",
        gender: profileData.gender || "",
      });

      setEditContact({
        email: profileData.email || "",
        contactInfo: profileData.contactInfo || "",
        address: profileData.address || "",
        race: profileData.race || "",
        disabilityStatus: Boolean(profileData.disabilityStatus),
        bursaryRequired: Boolean(profileData.bursaryRequired),
      });

      setEditEmergency({
        name: profileData.nextOfKin?.name || "",
        relationship: profileData.nextOfKin?.relationship || "",
        contactInfo: profileData.nextOfKin?.contactInfo || "",
        email: profileData.nextOfKin?.email || "",
      });

      setEditExtra({
        citizenship: extraData?.citizenship || "",
        homeLanguage: extraData?.homeLanguage || "",
        otherLanguages: extraData?.otherLanguages || "",
        schoolName: extraData?.schoolName || "",
        highestGradePassed: extraData?.highestGradePassed || "",
        yearCompleted: extraData?.yearCompleted || "",
        residentialStatus: extraData?.residentialStatus || "",
        residentialAddress: extraData?.residentialAddress || "",
      });

      // Reset editing states
      setIsEditingRegistration(false);
      setIsEditingContact(false);
      setIsEditingEmergency(false);
      setIsEditingExtra(false);

    } catch (e) {
      console.error("Error fetching profile:", e);
      setError(e?.response?.data?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return "N/A";
    return d.toLocaleDateString("en-ZA", { 
      day: "2-digit", 
      month: "short", 
      year: "numeric" 
    });
  };

  const saveRegistrationDetails = async () => {
    try {
      setError(null);
      setSuccess(null);

      const payload = {
        name: editRegistration.name,
        idNumber: editRegistration.idNumber,
        dateOfBirth: editRegistration.dateOfBirth,
        gender: editRegistration.gender,
      };

      await studentAPI.updateProfile(payload);
      setSuccess("Registration details updated successfully!");
      setIsEditingRegistration(false);
      await fetchAllData();

    } catch (e) {
      console.error("Error saving registration details:", e);
      setError(e?.response?.data?.message || "Failed to save registration details.");
    }
  };

  const saveContactInfo = async () => {
    try {
      setError(null);
      setSuccess(null);

      const payload = {
        email: editContact.email,
        contactInfo: editContact.contactInfo,
        address: editContact.address,
        race: editContact.race,
        disabilityStatus: editContact.disabilityStatus,
        bursaryRequired: editContact.bursaryRequired,
      };

      await studentAPI.updateProfile(payload);
      setSuccess("Contact information updated successfully!");
      setIsEditingContact(false);
      await fetchAllData();

    } catch (e) {
      console.error("Error saving contact info:", e);
      setError(e?.response?.data?.message || "Failed to save contact information.");
    }
  };

  const saveEmergencyContact = async () => {
    try {
      setError(null);
      setSuccess(null);

      const payload = {
        email: basicProfile.email, // Keep existing email
        nextOfKin: {
          name: editEmergency.name,
          relationship: editEmergency.relationship,
          contactInfo: editEmergency.contactInfo,
          email: editEmergency.email,
        },
      };

      await studentAPI.updateProfile(payload);
      setSuccess("Next of kin details updated successfully!");
      setIsEditingEmergency(false);
      await fetchAllData();

    } catch (e) {
      console.error("Error saving next of kin:", e);
      setError(e?.response?.data?.message || "Failed to save next of king details.");
    }
  };

  const saveExtraInfo = async () => {
    try {
      setError(null);
      setSuccess(null);

      const payload = {
        citizenship: editExtra.citizenship,
        homeLanguage: editExtra.homeLanguage,
        otherLanguages: editExtra.otherLanguages,
        schoolName: editExtra.schoolName,
        highestGradePassed: editExtra.highestGradePassed,
        yearCompleted: editExtra.yearCompleted,
        residentialStatus: editExtra.residentialStatus,
        residentialAddress: editExtra.residentialAddress,
      };

      await studentAPI.updateExtraProfile(payload);
      setSuccess("Additional information saved successfully!");
      setIsEditingExtra(false);
      await fetchAllData();

    } catch (e) {
      console.error("Error saving extra info:", e);
      setError(e?.response?.data?.message || "Failed to save additional information.");
    }
  };

  const handleUpload = async (docType, file) => {
    try {
      if (!file) return;
      
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setError(`File is too large. Maximum size is 5MB. Your file is ${(file.size / (1024 * 1024)).toFixed(2)}MB.`);
        return;
      }
      
      setUploadingDoc(docType);
      setError(null);
      setSuccess(null);

      await studentAPI.uploadProfileDocument(docType, file);
      setSuccess("Document uploaded successfully!");
      await fetchAllData();
      
    } catch (e) {
      console.error("Error uploading document:", e);
      // Check if error is about file size
      if (e.message && e.message.includes("File too large")) {
        setError("File is too large. Maximum size is 5MB.");
      } else {
        setError(e?.response?.data?.message || "Failed to upload document.");
      }
    } finally {
      setUploadingDoc(null);
    }
  };

  const getDocument = (docType) => {
    const dbDocType = docType === 'id_document' ? 'ID_DOCUMENT' : 'PROOF_OF_ADDRESS';
    return documents.find(doc => doc.type === dbDocType);
  };

  const handleInputChange = (section, field, value) => {
    if (section === 'registration') {
      setEditRegistration(prev => ({ ...prev, [field]: value }));
    } else if (section === 'contact') {
      setEditContact(prev => ({ ...prev, [field]: value }));
    } else if (section === 'emergency') {
      setEditEmergency(prev => ({ ...prev, [field]: value }));
    } else if (section === 'extra') {
      setEditExtra(prev => ({ ...prev, [field]: value }));
    }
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

  if (!basicProfile) {
    return (
      <Layout userType="student">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-navy-800">Profile Not Found</h2>
          <p className="text-navy-600 mt-2">Unable to load your profile information.</p>
          <button
            onClick={fetchAllData}
            className="mt-4 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700"
          >
            Try Again
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="student">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-navy-800">My Profile</h1>
              <p className="text-navy-600 mt-1">
                Complete your profile with more information before proceeding with applications.
              </p>
            </div>
            <button
              onClick={fetchAllData}
              className="p-2 border border-navy-200 rounded-lg hover:bg-navy-50"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5 text-navy-600" />
            </button>
          </div>
        </div>

        {/* Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Registration Details Card (Now Editable) */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100">
          <div className="px-6 py-4 border-b border-navy-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-navy-800">Registration Details</h2>
            <div className="flex items-center gap-2">
              {isEditingRegistration ? (
                <>
                  <button
                    onClick={() => {
                      setIsEditingRegistration(false);
                      setEditRegistration({
                        name: basicProfile.name || "",
                        idNumber: basicProfile.idNumber || "",
                        dateOfBirth: basicProfile.dateOfBirth ? basicProfile.dateOfBirth.split('T')[0] : "",
                        gender: basicProfile.gender || "",
                      });
                    }}
                    className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingRegistration(true)}
                  className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </button>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {isEditingRegistration ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-navy-700">Full Name</label>
                    <input
                      value={editRegistration.name}
                      onChange={(e) => handleInputChange('registration', 'name', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">ID Number</label>
                    <input
                      value={editRegistration.idNumber}
                      onChange={(e) => handleInputChange('registration', 'idNumber', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Date of Birth</label>
                    <input
                      type="date"
                      value={editRegistration.dateOfBirth}
                      onChange={(e) => handleInputChange('registration', 'dateOfBirth', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Gender</label>
                    <select
                      value={editRegistration.gender}
                      onChange={(e) => handleInputChange('registration', 'gender', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                
                {/* Bottom Save Button - Visible and Navy */}
                <div className="mt-6 pt-4 border-t border-navy-100 flex justify-end">
                  <button
                    onClick={saveRegistrationDetails}
                  className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-navy-600">Full Name</div>
                    <div className="font-medium text-navy-900">{basicProfile.name || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">ID Number</div>
                    <div className="font-medium text-navy-900">{basicProfile.idNumber || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Date of Birth</div>
                    <div className="font-medium text-navy-900">{formatDate(basicProfile.dateOfBirth)}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Gender</div>
                    <div className="font-medium text-navy-900">{basicProfile.gender || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Account Created</div>
                    <div className="font-medium text-navy-900">{formatDate(basicProfile.createdDate)}</div>
                  </div>
                  <div>
                    
                  </div>
                </div>
                
              </>
            )}
          </div>
        </div>

        {/* Contact Information Card */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100">
          <div className="px-6 py-4 border-b border-navy-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-navy-800">Contact Information</h2>
            <div className="flex items-center gap-2">
              {isEditingContact ? (
                <>
                  <button
                    onClick={() => {
                      setIsEditingContact(false);
                      setEditContact({
                        email: basicProfile.email || "",
                        contactInfo: basicProfile.contactInfo || "",
                        address: basicProfile.address || "",
                        race: basicProfile.race || "",
                        disabilityStatus: Boolean(basicProfile.disabilityStatus),
                        bursaryRequired: Boolean(basicProfile.bursaryRequired),
                      });
                    }}
                    className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingContact(true)}
                  className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </button>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {isEditingContact ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-navy-700">Email Address</label>
                    <input
                      value={editContact.email}
                      onChange={(e) => handleInputChange('contact', 'email', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Contact Number</label>
                    <input
                      value={editContact.contactInfo}
                      onChange={(e) => handleInputChange('contact', 'contactInfo', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-navy-700">Address</label>
                    <textarea
                      value={editContact.address}
                      onChange={(e) => handleInputChange('contact', 'address', e.target.value)}
                      rows={2}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Race</label>
                    <input
                      value={editContact.race}
                      onChange={(e) => handleInputChange('contact', 'race', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editContact.disabilityStatus}
                        onChange={(e) => handleInputChange('contact', 'disabilityStatus', e.target.checked)}
                        className="rounded border-navy-300 text-navy-600 focus:ring-navy-500"
                      />
                      <span className="text-sm text-navy-700">Disability</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editContact.bursaryRequired}
                        onChange={(e) => handleInputChange('contact', 'bursaryRequired', e.target.checked)}
                        className="rounded border-navy-300 text-navy-600 focus:ring-navy-500"
                      />
                      <span className="text-sm text-navy-700">Bursary Required</span>
                    </label>
                  </div>
                </div>
                
                {/* Bottom Save Button - Visible and Navy */}
                <div className="mt-6 pt-4 border-t border-navy-100 flex justify-end">
                  <button
                    onClick={saveContactInfo}
                 className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-navy-600">Email Address</div>
                    <div className="font-medium text-navy-900">{basicProfile.email || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Contact Number</div>
                    <div className="font-medium text-navy-900">{basicProfile.contactInfo || "N/A"}</div>
                  </div>
                  <div className="md:col-span-2">
                    <div className="text-navy-600">Address</div>
                    <div className="font-medium text-navy-900">{basicProfile.address || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Race</div>
                    <div className="font-medium text-navy-900">{basicProfile.race || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Disability Status</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.disabilityStatus ? "Yes" : "No"}
                    </div>
                  </div>
                  <div>
                    <div className="text-navy-600">Bursary Required</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.bursaryRequired ? "Yes" : "No"}
                    </div>
                  </div>
                </div>
                
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-navy-100">
          <div className="px-6 py-4 border-b border-navy-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-navy-800">Next of Kin</h2>
            <div className="flex items-center gap-2">
              {isEditingEmergency ? (
                <>
                  <button
                    onClick={() => {
                      setIsEditingEmergency(false);
                      setEditEmergency({
                        name: basicProfile.nextOfKin?.name || "",
                        relationship: basicProfile.nextOfKin?.relationship || "",
                        contactInfo: basicProfile.nextOfKin?.contactInfo || "",
                        email: basicProfile.nextOfKin?.email || "",
                      });
                    }}
                    className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingEmergency(true)}
                  className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </button>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {isEditingEmergency ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-navy-700">Full Name</label>
                    <input
                      value={editEmergency.name}
                      onChange={(e) => handleInputChange('emergency', 'name', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Relationship</label>
                    <input
                      value={editEmergency.relationship}
                      onChange={(e) => handleInputChange('emergency', 'relationship', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                      placeholder="e.g., Parent, Guardian, Sibling"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Contact Number</label>
                    <input
                      value={editEmergency.contactInfo}
                      onChange={(e) => handleInputChange('emergency', 'contactInfo', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Email Address</label>
                    <input
                      value={editEmergency.email}
                      onChange={(e) => handleInputChange('emergency', 'email', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                      type="email"
                    />
                  </div>
                </div>
                
                {/* Bottom Save Button - Visible and Navy */}
                <div className="mt-6 pt-4 border-t border-navy-100 flex justify-end">
                  <button
                    onClick={saveEmergencyContact}
                  className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-navy-600">Full Name</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.nextOfKin?.name || "Not provided"}
                    </div>
                  </div>
                  <div>
                    <div className="text-navy-600">Relationship</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.nextOfKin?.relationship || "Not provided"}
                    </div>
                  </div>
                  <div>
                    <div className="text-navy-600">Contact Number</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.nextOfKin?.contactInfo || "Not provided"}
                    </div>
                  </div>
                  <div>
                    <div className="text-navy-600">Email Address</div>
                    <div className="font-medium text-navy-900">
                      {basicProfile.nextOfKin?.email || "Not provided"}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Additional Information Card */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100">
          <div className="px-6 py-4 border-b border-navy-100 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-navy-800">Additional Information</h2>
            <div className="flex items-center gap-2">
              {isEditingExtra ? (
                <>
                  <button
                    onClick={() => {
                      setIsEditingExtra(false);
                      setEditExtra({
                        citizenship: extraProfile?.citizenship || "",
                        homeLanguage: extraProfile?.homeLanguage || "",
                        otherLanguages: extraProfile?.otherLanguages || "",
                        schoolName: extraProfile?.schoolName || "",
                        highestGradePassed: extraProfile?.highestGradePassed || "",
                        yearCompleted: extraProfile?.yearCompleted || "",
                        residentialStatus: extraProfile?.residentialStatus || "",
                        residentialAddress: extraProfile?.residentialAddress || "",
                      });
                    }}
                    className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingExtra(true)}
                  className="px-3 py-1 text-sm border border-navy-200 rounded-lg hover:bg-navy-50 flex items-center"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </button>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {isEditingExtra ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-navy-700">Citizenship</label>
                    <select
                      value={editExtra.citizenship}
                      onChange={(e) => handleInputChange('extra', 'citizenship', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="">Select citizenship</option>
                      <option value="South African">South African</option>
                      <option value="SADC Country">SADC Country</option>
                      <option value="Other African">Other African</option>
                      <option value="International">International</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Home Language</label>
                    <select
                      value={editExtra.homeLanguage}
                      onChange={(e) => handleInputChange('extra', 'homeLanguage', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="">Select language</option>
                      <option value="Afrikaans">Afrikaans</option>
                      <option value="English">English</option>
                      <option value="isiNdebele">isiNdebele</option>
                      <option value="isiXhosa">isiXhosa</option>
                      <option value="isiZulu">isiZulu</option>
                      <option value="Sepedi">Sepedi</option>
                      <option value="Sesotho">Sesotho</option>
                      <option value="Setswana">Setswana</option>
                      <option value="siSwati">siSwati</option>
                      <option value="Tshivenda">Tshivenda</option>
                      <option value="Xitsonga">Xitsonga</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-navy-700">Other Languages</label>
                    <input
                      value={editExtra.otherLanguages}
                      onChange={(e) => handleInputChange('extra', 'otherLanguages', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                      placeholder="e.g., isiXhosa, Afrikaans"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">School Name</label>
                    <input
                      value={editExtra.schoolName}
                      onChange={(e) => handleInputChange('extra', 'schoolName', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Highest Grade Passed</label>
                    <select
                      value={editExtra.highestGradePassed}
                      onChange={(e) => handleInputChange('extra', 'highestGradePassed', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="">Select grade</option>
                      <option value="Grade 12">Grade 12</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Other">Other qualification</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Year Completed</label>
                    <input
                      type="number"
                      value={editExtra.yearCompleted}
                      onChange={(e) => handleInputChange('extra', 'yearCompleted', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                      min="1990"
                      max={new Date().getFullYear()}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-navy-700">Residential Status</label>
                    <select
                      value={editExtra.residentialStatus}
                      onChange={(e) => handleInputChange('extra', 'residentialStatus', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    >
                      <option value="">Select status</option>
                      <option value="Living with parents">Living with parents</option>
                      <option value="Renting">Renting</option>
                      <option value="University residence">University residence</option>
                      <option value="Own home">Own home</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-navy-700">Current Residential Address</label>
                    <textarea
                      rows={3}
                      value={editExtra.residentialAddress}
                      onChange={(e) => handleInputChange('extra', 'residentialAddress', e.target.value)}
                      className="w-full mt-1 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                </div>
                
                {/* Bottom Save Button - Visible and Navy */}
                <div className="mt-6 pt-4 border-t border-navy-100 flex justify-end">
                  <button
                    onClick={saveExtraInfo}
                  className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-navy-600">Citizenship</div>
                    <div className="font-medium text-navy-900">{extraProfile?.citizenship || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Home Language</div>
                    <div className="font-medium text-navy-900">{extraProfile?.homeLanguage || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Other Languages</div>
                    <div className="font-medium text-navy-900">{extraProfile?.otherLanguages || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">School Name</div>
                    <div className="font-medium text-navy-900">{extraProfile?.schoolName || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Highest Grade Passed</div>
                    <div className="font-medium text-navy-900">{extraProfile?.highestGradePassed || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Year Completed</div>
                    <div className="font-medium text-navy-900">{extraProfile?.yearCompleted || "Not provided"}</div>
                  </div>
                  <div>
                    <div className="text-navy-600">Residential Status</div>
                    <div className="font-medium text-navy-900">{extraProfile?.residentialStatus || "Not provided"}</div>
                  </div>
                  <div className="md:col-span-2">
                    <div className="text-navy-600">Current Residential Address</div>
                    <div className="font-medium text-navy-900">{extraProfile?.residentialAddress || "Not provided"}</div>
                  </div>
                </div>

              </>
            )}
          </div>
        </div>

        {/* Documents Card */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
          <h2 className="text-lg font-semibold text-navy-800 mb-6">Required Documents</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {['id_document', 'proof_of_address'].map((docType) => {
              const doc = getDocument(docType);
              const label = docType === 'id_document' ? 'ID Document' : 'Proof of Address';
              const description = docType === 'id_document' 
                ? 'Clear copy of your ID document or passport' 
                : 'Proof of your current residential address';
              
              return (
                <div key={docType} className="border border-navy-100 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="font-medium text-navy-800">{label}</div>
                      <div className="text-sm text-navy-600">{description}</div>
                    </div>
                    {doc ? (
                      <div className="flex items-center">
                        <File className="w-4 h-4 text-green-600 mr-1" />
                        <span className="text-xs text-green-700">Uploaded</span>
                      </div>
                    ) : (
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Required</span>
                    )}
                  </div>
                  
                  {doc && (
                    <div className="text-xs text-navy-500 mb-3">
                      Uploaded: {formatDate(doc.uploadedAt)}
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <input
                        type="file"
                        id={`file-upload-${docType}`}
                        className="hidden"
                        onChange={(e) => handleUpload(docType, e.target.files?.[0])}
                        accept=".pdf,.jpg,.jpeg,.png,.docx"
                      />
                      {/* Visible Upload Button - Not Navy, but visible */}
                      <label
                        htmlFor={`file-upload-${docType}`}
                        className="inline-flex items-center justify-center w-full px-4 py-3 bg-gray-100 border border-navy-200 text-navy-700 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {uploadingDoc === docType ? "Uploading..." : "Choose File to Upload"}
                      </label>
                    </div>
                    
                    {doc && (
                      <button
                        onClick={() => document.getElementById(`file-upload-${docType}`).click()}
                        className="w-full px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 text-sm"
                      >
                        Replace File
                      </button>
                    )}
                  </div>
                  
                  <p className="text-xs text-navy-500 mt-3">
                    Accepted: PDF, JPG, PNG, DOCX (Max 5MB)
                  </p>
                </div>
              );
            })}
          </div>
          
          <div className="mt-6 p-3 bg-blue-50 border border-blue-100 rounded-lg">
            <p className="text-sm text-blue-700">
              <span className="font-medium">Note:</span> These documents are required for university applications. 
              Please ensure they are clear and up-to-date. Files larger than 5MB will be rejected.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}