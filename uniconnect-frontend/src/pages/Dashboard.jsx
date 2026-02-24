import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { applicationsAPI, resultsAPI, studentAPI, universitiesAPI } from '../utils/api';
import { RefreshCw, FileText, BookOpen, Building, Clock } from 'lucide-react';
import { useAuth } from '../context/authContext';

export default function Dashboard() {
  const { user: authUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [hasResults, setHasResults] = useState(false);
  const [eligibleCourses, setEligibleCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getUserId = () => {
    const u = authUser || profile;
    if (!u) return null;
    return u.userId ?? u.UserID ?? u.UserId ?? u.id ?? u.ID ?? u._id ?? null;
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Profile first
      const profileRes = await studentAPI.getProfile();
      setProfile(profileRes?.data || null);

      const studentId = getUserId() || (profileRes?.data?.id ?? profileRes?.data?.UserID);
      if (!studentId) {
        throw new Error('Could not determine student ID.');
      }

      // ✅ Student applications (NOT admin)
      const appsRes = await applicationsAPI.getMyApplications(studentId);
      const apps = appsRes?.data || [];
      setApplications(Array.isArray(apps) ? apps : []);

      // Results check
      try {
        const resultsRes = await resultsAPI.getResults();
        const resultsList = resultsRes?.data?.results ?? resultsRes?.data ?? [];
        setHasResults(Array.isArray(resultsList) && resultsList.length > 0);
      } catch {
        setHasResults(false);
      }

      // Eligible courses (optional)
      try {
        const eligibleRes = await universitiesAPI.getEligibleCourses();
        const list = eligibleRes?.data?.courses ?? eligibleRes?.data ?? [];
        setEligibleCourses(Array.isArray(list) ? list.slice(0, 5) : []);
      } catch {
        setEligibleCourses([]);
      }
    } catch (e) {
      console.error('Dashboard fetch error:', e);
      setError(e?.response?.data?.message || e.message || 'Failed to load dashboard.');
      setProfile(null);
      setApplications([]);
      setHasResults(false);
      setEligibleCourses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recentApplications = useMemo(() => {
    const list = Array.isArray(applications) ? applications : [];
    const sorted = [...list].sort((a, b) => {
      const da = new Date(a.createdAt || a.CreatedAt || a.createdDate || a.CreatedDate || 0).getTime();
      const db = new Date(b.createdAt || b.CreatedAt || b.createdDate || b.CreatedDate || 0).getTime();
      return db - da;
    });
    return sorted.slice(0, 5);
  }, [applications]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const statusPill = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'accepted') return 'bg-green-100 text-green-800';
    if (s === 'rejected') return 'bg-red-100 text-red-800';
    if (s === 'under_review') return 'bg-blue-100 text-blue-800';
    if (s === 'submitted' || s === 'pending') return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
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
        {/* Header */}
       

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
            <span>{error}</span>
            <button onClick={fetchDashboardData} className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
              Retry
            </button>
          </div>
        )}

        {/* Results Required */}
        {!hasResults && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-5 py-4 rounded-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-yellow-900">Add your results to unlock eligible courses</h2>
                <p className="text-sm mt-1">
                  You need to enter your subjects and marks to see courses you qualify for.
                </p>
              </div>
              <Link to="/results" className="px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 whitespace-nowrap">
                Add Results
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/results" className="bg-white border border-navy-200 rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-navy-50 rounded-lg">
                <BookOpen className="w-6 h-6 text-navy-600" />
              </div>
              <div>
                <h3 className="font-semibold text-navy-800">My Results</h3>
                <p className="text-sm text-navy-600">Add or update your subjects and marks</p>
              </div>
            </div>
          </Link>

          <Link to="/universities" className="bg-white border border-navy-200 rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-navy-50 rounded-lg">
                <Building className="w-6 h-6 text-navy-600" />
              </div>
              <div>
                <h3 className="font-semibold text-navy-800">Browse Universities</h3>
                <p className="text-sm text-navy-600">View eligible courses and apply</p>
              </div>
            </div>
          </Link>

          <Link to="/applications" className="bg-white border border-navy-200 rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-navy-50 rounded-lg">
                <FileText className="w-6 h-6 text-navy-600" />
              </div>
              <div>
                <h3 className="font-semibold text-navy-800">My Applications</h3>
                <p className="text-sm text-navy-600">Track your submitted applications</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Recent Applications */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100">
          <div className="px-6 py-4 border-b border-navy-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-navy-800">Recent Applications</h2>
              <p className="text-sm text-navy-600">Your latest submissions</p>
            </div>
            <Link to="/applications" className="text-navy-600 hover:text-navy-800 hover:underline">
              View all →
            </Link>
          </div>

          {recentApplications.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-navy-700 font-medium">No applications yet</p>
              <p className="text-navy-600 text-sm mt-1">Browse universities and apply to eligible courses.</p>
              <Link to="/universities" className="inline-block mt-4 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700">
                Browse Universities
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-navy-50">
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">University</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase tracking-wider">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {recentApplications.map((a) => {
                    const id = a.applicationID ?? a.ApplicationID ?? a.id ?? a._id;
                    const course = a.courseName ?? a.CourseName ?? a.Name ?? 'N/A';
                    const uni = a.universityName ?? a.UniversityName ?? 'N/A';
                    const status = a.status ?? a.Status ?? 'pending';
                    const created = a.createdAt ?? a.CreatedAt ?? a.createdDate ?? a.CreatedDate;

                    return (
                      <tr key={String(id)} className="hover:bg-navy-50">
                        <td className="px-6 py-4 text-navy-900 font-medium">{course}</td>
                        <td className="px-6 py-4 text-navy-700">{uni}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusPill(status)}`}>
                            <Clock className="w-3 h-3 mr-1" />
                            {String(status).replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-navy-700">{formatDate(created)}</td>
                      </tr>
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
