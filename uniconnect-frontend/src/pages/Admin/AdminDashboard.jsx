import React, { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import { adminAPI } from "../../utils/api";
import { RefreshCw } from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminAPI.getStats();
      setStats(res?.data?.data || null);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "Failed to load dashboard stats.");
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <Layout userType="admin">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
        </div>
      </Layout>
    );
  }

  const overall = stats?.overall || {};
  const byUniversity = stats?.byUniversity || [];
  const byCourse = stats?.byCourse || [];

  return (
    <Layout userType="admin">
      <div className="space-y-6">
        {/* <div className="bg-white rounded-xl border border-navy-100 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-navy-800">Admin Dashboard</h2>
            <p className="text-navy-600 mt-1">Overview of applications in the system.</p>
          </div>
          <button
            onClick={fetchStats}
            className="p-2 border border-navy-200 rounded-lg hover:bg-navy-50"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5 text-navy-700" />
          </button>
        </div> */}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="Total Applications" value={overall.totalApplications ?? 0} />
          <StatCard title="Pending" value={overall.pending ?? 0} />
          <StatCard title="Under Review" value={overall.under_review ?? 0} />
          <StatCard title="Accepted" value={overall.accepted ?? 0} />
          <StatCard title="Rejected" value={overall.rejected ?? 0} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-navy-100 p-6">
            <h3 className="text-lg font-semibold text-navy-800 mb-4">Applications by University</h3>
            {byUniversity.length === 0 ? (
              <p className="text-navy-600">No data yet.</p>
            ) : (
              <div className="space-y-2">
                {byUniversity.slice(0, 8).map((u) => (
                  <div key={u.UniversityID} className="flex items-center justify-between border border-navy-100 rounded-lg px-3 py-2">
                    <span className="text-navy-800 font-medium">{u.UniversityName}</span>
                    <span className="text-navy-700">{u.totalApplications}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-navy-100 p-6">
            <h3 className="text-lg font-semibold text-navy-800 mb-4">Top Courses (Applications)</h3>
            {byCourse.length === 0 ? (
              <p className="text-navy-600">No data yet.</p>
            ) : (
              <div className="space-y-2">
                {byCourse.slice(0, 8).map((c) => (
                  <div key={c.CourseID} className="border border-navy-100 rounded-lg px-3 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-navy-800 font-medium">{c.CourseName}</span>
                      <span className="text-navy-700">{c.totalApplications}</span>
                    </div>
                    <div className="text-sm text-navy-600">{c.UniversityName}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="bg-white rounded-xl border border-navy-100 p-5">
      <div className="text-sm text-navy-600">{title}</div>
      <div className="text-3xl font-bold text-navy-800 mt-2">{value}</div>
    </div>
  );
}
