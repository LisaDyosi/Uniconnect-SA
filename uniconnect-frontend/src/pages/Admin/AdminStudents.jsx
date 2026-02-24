import React, { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import { adminAPI } from "../../utils/api";
import { RefreshCw, Search, ChevronDown, ChevronUp, User, MapPin, Phone, Mail } from "lucide-react";

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");

  // Expanded row state
  const [expandedId, setExpandedId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [detailsById, setDetailsById] = useState({}); // cache fetched details

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (search.trim()) params.search = search.trim();

      const res = await adminAPI.getStudents(params);
      const list = res?.data?.data ?? res?.data ?? [];
      setStudents(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "Failed to load students.");
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line
  }, []);

  const fetchStudentDetails = async (userId) => {
    try {
      setDetailLoading(true);
      setDetailError(null);

      const res = await adminAPI.getStudentById(userId);

      // expected: { success: true, data: { student, extra, nextOfKin } }
      const payload = res?.data?.data ?? null;
      if (!payload) throw new Error("No student details returned");

      setDetailsById((prev) => ({
        ...prev,
        [userId]: payload,
      }));
    } catch (e) {
      console.error("fetchStudentDetails error:", e);
      setDetailError(e?.response?.data?.message || e.message || "Failed to load student details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleExpand = async (userId) => {
    // close if already open
    if (expandedId === userId) {
      setExpandedId(null);
      setDetailError(null);
      return;
    }

    setExpandedId(userId);
    setDetailError(null);

    // fetch only if not cached
    if (!detailsById[userId]) {
      await fetchStudentDetails(userId);
    }
  };

  const formatYesNo = (v) => (v ? "Yes" : "No");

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
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-navy-100 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-navy-800">Students</h2>
            <p className="text-navy-600 mt-1">Manage and view registered students.</p>
          </div>
          <button
            onClick={fetchStudents}
            className="p-2 border border-navy-200 rounded-lg hover:bg-navy-50"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5 text-navy-700" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-navy-100 p-6">
          <div className="flex flex-col md:flex-row gap-3 md:items-end">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, ID number..."
                className="w-full pl-10 pr-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>

            <button
              onClick={fetchStudents}
             className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}
            >
              Search
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-navy-100 overflow-hidden">
          {students.length === 0 ? (
            <div className="p-10 text-center text-navy-600">No students found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">ID Number</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Details</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-navy-100">
                  {students.map((s) => {
                    const isOpen = expandedId === s.UserID;
                    const details = detailsById[s.UserID];

                    return (
                      <React.Fragment key={s.UserID}>
                        <tr
                          className="hover:bg-navy-50 cursor-pointer"
                          onClick={() => toggleExpand(s.UserID)}
                          title="Click to view details"
                        >
                          <td className="px-6 py-4 text-navy-900 font-medium">{s.Name}</td>
                          <td className="px-6 py-4 text-navy-700">{s.Email}</td>
                          <td className="px-6 py-4 text-navy-700">{s.IDNumber || "N/A"}</td>
                          <td className="px-6 py-4 text-navy-700">{s.ContactInfo || "N/A"}</td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-2 text-navy-700">
                              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              <span className="text-sm">{isOpen ? "Hide" : "View"}</span>
                            </span>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr>
                            <td colSpan={6} className="px-6 py-4 bg-navy-50/40">
                              {detailLoading && !details ? (
                                <div className="flex items-center gap-2 text-navy-700">
                                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-navy-600"></div>
                                  Loading student details...
                                </div>
                              ) : detailError && !details ? (
                                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                  {detailError}
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                  {/* Personal Details */}
                                  <div className="bg-white border border-navy-100 rounded-xl p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                      <User className="w-4 h-4 text-navy-700" />
                                      <h4 className="font-semibold text-navy-800">Personal Details</h4>
                                    </div>

                                    <div className="space-y-2 text-sm">
                                      <div className="flex items-start gap-2">
                                        <Mail className="w-4 h-4 text-navy-500 mt-0.5" />
                                        <div>
                                          <div className="text-navy-600">Email</div>
                                          <div className="text-navy-900 font-medium">
                                            {details?.student?.Email || s.Email}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-start gap-2">
                                        <Phone className="w-4 h-4 text-navy-500 mt-0.5" />
                                        <div>
                                          <div className="text-navy-600">Phone</div>
                                          <div className="text-navy-900 font-medium">
                                            {details?.student?.ContactInfo || s.ContactInfo || "N/A"}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-start gap-2">
                                        <MapPin className="w-4 h-4 text-navy-500 mt-0.5" />
                                        <div>
                                          <div className="text-navy-600">Address</div>
                                          <div className="text-navy-900 font-medium">
                                            {details?.student?.Address || "N/A"}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Extra Details (Optional) */}
                                  <div className="bg-white border border-navy-100 rounded-xl p-4">

                                    {details?.extra ? (
                                      <div className="space-y-2 text-sm">
                                        <div>
                                          <div className="text-navy-600">Citizenship</div>
                                          <div className="text-navy-900 font-medium">{details.extra.Citizenship || "N/A"}</div>
                                        </div>
                                        <div>
                                          <div className="text-navy-600">Home Language</div>
                                          <div className="text-navy-900 font-medium">{details.extra.HomeLanguage || "N/A"}</div>
                                        </div>
                                        <div>
                                          <div className="text-navy-600">School Name</div>
                                          <div className="text-navy-900 font-medium">{details.extra.SchoolName || "N/A"}</div>
                                        </div>
                                        <div>
                                          {/* <div className="text-navy-600">Residential Address</div>
                                          <div className="text-navy-900 font-medium">
                                            {details.extra.ResidentialAddress || "N/A"}
                                          </div> */}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-sm text-navy-600 italic">No extra details saved.</div>
                                    )}
                                  </div>

                                  {/* Emergency Contact (Next of Kin) */}
                                  <div className="bg-white border border-navy-100 rounded-xl p-4">
                                    <h4 className="font-semibold text-navy-800 mb-3">Next of Kin</h4>

                                    {Array.isArray(details?.nextOfKin) && details.nextOfKin.length > 0 ? (
                                      <div className="space-y-3">
                                        {details.nextOfKin.slice(0, 1).map((k) => (
                                          <div key={k.KinID} className="text-sm space-y-2">
                                            <div>
                                              <div className="text-navy-600">Name</div>
                                              <div className="text-navy-900 font-medium">{k.Name || "N/A"}</div>
                                            </div>
                                            <div>
                                              <div className="text-navy-600">Phone Number</div>
                                              <div className="text-navy-900 font-medium">{k.ContactInfo || "N/A"}</div>
                                            </div>
                                            <div>
                                              <div className="text-navy-600">Email Address</div>
                                              <div className="text-navy-900 font-medium">{k.Email || "N/A"}</div>
                                            </div>
                                            <div>
                                              <div className="text-navy-600">Relationship</div>
                                              <div className="text-navy-900 font-medium">{k.Relationship || "N/A"}</div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-sm text-navy-600 italic">No emergency contact saved.</div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
