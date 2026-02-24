import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../context/authContext';
import { universitiesAPI, applicationsAPI, resultsAPI } from '../utils/api';
import { Search, RefreshCw, ChevronDown, ChevronUp, CheckCircle } from 'lucide-react';

export default function Universities() {
  const { user } = useAuth();

  const [universities, setUniversities] = useState([]);
  const [eligibleCourses, setEligibleCourses] = useState([]);
  const [hasResults, setHasResults] = useState(false);
  const [userApplications, setUserApplications] = useState([]);
  const [appliedCourseNames, setAppliedCourseNames] = useState(new Set()); // Track by course name

  const [loading, setLoading] = useState(true);
  const [loadingEligible, setLoadingEligible] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [openUniversityId, setOpenUniversityId] = useState(null);

  const [applyingCourseId, setApplyingCourseId] = useState(null);
  const [applyMessage, setApplyMessage] = useState(null);

  const getUserId = () => {
    if (!user) return null;
    return user.id ?? user.userId ?? user.UserID ?? user._id ?? null;
  };

  const formatDate = (d) => {
    if (!d) return 'N/A';
    const x = new Date(d);
    if (Number.isNaN(x.getTime())) return 'N/A';
    return x.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const isClosed = (deadline) => {
    if (!deadline) return false;
    const d = new Date(deadline);
    if (Number.isNaN(d.getTime())) return false;
    return d.getTime() < new Date().getTime();
  };

  // Normalize course name for comparison
  const normalizeCourseName = (name) => {
    if (!name) return '';
    return name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/[^\w\s]/g, ''); // Remove special characters
  };

  // Fetch user's existing applications
  const fetchUserApplications = async () => {
    const userId = getUserId();
    if (!userId) {
      console.log('No user ID found for fetching applications');
      return;
    }

    try {
      console.log('Fetching applications for user ID:', userId);
      
      const res = await applicationsAPI.getMyApplications(userId);
      console.log('Applications API response:', res);
      
      const apps = res?.data?.applications ?? res?.data ?? [];
      console.log('Parsed applications:', apps);
      
      setUserApplications(Array.isArray(apps) ? apps : []);
      
      // Extract and store applied course NAMES (since CourseID is missing)
      const courseNames = new Set();
      apps.forEach(app => {
        const courseName = app.Name ?? app.CourseName ?? app.courseName;
        if (courseName) {
          const normalized = normalizeCourseName(courseName);
          courseNames.add(normalized);
        }
      });
      setAppliedCourseNames(courseNames);
      console.log('Applied course names:', Array.from(courseNames));
      
    } catch (error) {
      console.error('Failed to fetch applications:', error);
      setUserApplications([]);
      setAppliedCourseNames(new Set());
    }
  };

  // Check if user has already applied for a course
  const hasAppliedForCourse = (courseId, courseName) => {
    // First try by course name (since your API returns course names in applications)
    if (courseName) {
      const normalizedCourseName = normalizeCourseName(courseName);
      const appliedByName = appliedCourseNames.has(normalizedCourseName);
      
      console.log('Checking by name:', normalizedCourseName, 'Result:', appliedByName);
      return appliedByName;
    }
    
    console.log('No course name provided for checking');
    return false;
  };

  // Get application details for a course
  const getApplicationDetails = (courseName) => {
    if (!courseName) return null;
    
    const normalizedCourseName = normalizeCourseName(courseName);
    const app = userApplications.find(app => {
      const appCourseName = app.Name ?? app.CourseName ?? app.courseName;
      return appCourseName && normalizeCourseName(appCourseName) === normalizedCourseName;
    });
    
    return app || null;
  };

  const fetchUniversitiesAndEligibility = async () => {
    try {
      setLoading(true);
      setLoadingEligible(true);
      setApplyMessage(null);

      // universities
      const uniRes = await universitiesAPI.getUniversities();
      const uniData = uniRes?.data?.universities ?? uniRes?.data ?? [];
      setUniversities(Array.isArray(uniData) ? uniData : []);

      // results check
      try {
        const resultsRes = await resultsAPI.getResults();
        const list = resultsRes?.data?.results ?? resultsRes?.data ?? [];
        setHasResults(Array.isArray(list) && list.length > 0);
      } catch {
        setHasResults(false);
      }

      // eligible courses (based on student results)
      try {
        const eligibleRes = await universitiesAPI.getEligibleCourses();
        const courses = eligibleRes?.data?.courses ?? eligibleRes?.data ?? [];
        setEligibleCourses(Array.isArray(courses) ? courses : []);
      } catch {
        setEligibleCourses([]);
      }

      // Fetch user's applications
      await fetchUserApplications();
    } finally {
      setLoading(false);
      setLoadingEligible(false);
    }
  };

  useEffect(() => {
    fetchUniversitiesAndEligibility();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Group eligible courses by university
  const eligibleByUniversity = useMemo(() => {
    const map = new Map();
    for (const c of eligibleCourses) {
      const universityId = c.UniversityID ?? c.universityId ?? c.universityID ?? null;
      if (!universityId) continue;

      const key = String(universityId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(c);
    }
    return map;
  }, [eligibleCourses]);

  const filteredUniversities = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return universities;

    return universities.filter((u) => {
      const name = String(u.Name ?? u.name ?? '').toLowerCase();
      const loc = String(u.Location ?? u.location ?? '').toLowerCase();
      return name.includes(term) || loc.includes(term);
    });
  }, [universities, searchTerm]);

  const handleApply = async ({ universityId, courseId, courseName }) => {
    const userId = getUserId();
    if (!userId) {
      setApplyMessage({ type: 'error', text: 'You are not logged in. Please login again.' });
      return;
    }

    // Prevent applying if already applied
    if (hasAppliedForCourse(courseId, courseName)) {
      const appDetails = getApplicationDetails(courseName);
      const status = appDetails?.Status ?? appDetails?.status;
      
      let statusText = 'Applied';
      if (status === 'pending') statusText = 'Pending review';
      if (status === 'accepted') statusText = 'Accepted';
      if (status === 'rejected') statusText = 'Rejected';
      
      setApplyMessage({ 
        type: 'info', 
        text: `You have already applied for "${courseName}". Status: ${statusText}` 
      });
      return;
    }

    try {
      setApplyingCourseId(courseId);
      setApplyMessage(null);

      console.log('Submitting application for course:', courseName, 'ID:', courseId, 'user:', userId);
      
      const res = await applicationsAPI.submitApplication({
        userId,
        universityId,
        courseId,
      });

      console.log('Application response:', res);

      const requiresPayment = res?.data?.requiresPayment;
      const amount = res?.data?.amount;
      const applicationId = res?.data?.applicationId;

      setApplyMessage({
        type: 'success',
        text: requiresPayment
          ? `Application for "${courseName}" submitted!. Application Fee is required: ${amount ? ` R ${amount}` : ''}.`
          : `Application for "${courseName}" submitted!`,
      });

      // Add to applied courses immediately (optimistic update)
      const normalizedCourseName = normalizeCourseName(courseName);
      setAppliedCourseNames(prev => new Set([...prev, normalizedCourseName]));
      
      // Refresh applications list
      await fetchUserApplications();
      
      // Clear applying state
      setTimeout(() => {
        setApplyingCourseId(null);
      }, 1000);
      
    } catch (e) {
      console.error('Application error:', e);
      
      // Remove from applied courses if error
      const normalizedCourseName = normalizeCourseName(courseName);
      setAppliedCourseNames(prev => {
        const newSet = new Set([...prev]);
        newSet.delete(normalizedCourseName);
        return newSet;
      });
      
      setApplyMessage({
        type: 'error',
        text: e?.response?.data?.message || 'Failed to submit application.',
      });
      setApplyingCourseId(null);
    }
  };

  if (loading) {
    return (
      <Layout userType="student">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout userType="student">
      <div className="space-y-6">
        {/* Top controls */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-start justify-between gap-4">
          <div className="w-full max-w-xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search universities by name or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>
          </div>

          <button
            onClick={fetchUniversitiesAndEligibility}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Message */}
        {applyMessage && (
          <div
            className={`px-4 py-3 rounded-lg border ${
              applyMessage.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : applyMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-blue-50 border-blue-200 text-blue-700'
            }`}
          >
            {applyMessage.text}
          </div>
        )}

        {!hasResults && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-900 px-5 py-4 rounded-xl">
            Add your results first to unlock eligible courses.
          </div>
        )}

        {/* LIST */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="divide-y divide-slate-200">
            {filteredUniversities.map((u) => {
              const universityId = u.UniversityID ?? u.universityId ?? u.id;
              const uniName = u.Name ?? u.name ?? 'University';
              const deadline = u.ApplicationDeadline ?? u.applicationDeadline ?? null;

              const closed = isClosed(deadline);
              const isOpen = openUniversityId === String(universityId);

              const eligibleCoursesForUni = eligibleByUniversity.get(String(universityId)) || [];

              return (
                <div key={String(universityId)}>
                  {/* Row */}
                  <button
                    type="button"
                    onClick={() => setOpenUniversityId(isOpen ? null : String(universityId))}
                    className="w-full text-left px-6 py-4 hover:bg-slate-50 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{uniName}</div>
                      <div className="text-sm text-slate-600">
                        Deadline: {formatDate(deadline)}{' '}
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs border ${
                          closed ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700'
                        }`}>
                          {closed ? 'Closed' : 'Open'}
                        </span>
                      </div>
                    </div>

                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-slate-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    )}
                  </button>

                  {/* Expanded content */}
                  {isOpen && (
                    <div className="px-6 pb-6">
                      <div className="text-sm text-slate-700 mb-3">
                        <div><strong>Location:</strong> {u.Location ?? 'N/A'}</div>
                        <div><strong>Contact:</strong> {u.ContactInfo ?? 'N/A'}</div>
                        <div>
                          <strong>Fee:</strong>{' '}
                          {Number(u.RequiresApplicationFee) === 1
                            ? `Required (R ${u.ApplicationFeeAmount ?? ''})`
                            : 'Not required'}
                        </div>
                      </div>

                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 text-sm font-semibold text-slate-800">
                          Courses you qualify for
                          <span className="text-xs text-slate-600 ml-2">
                            ({eligibleCoursesForUni.length} course{eligibleCoursesForUni.length !== 1 ? 's' : ''})
                          </span>
                        </div>

                        {loadingEligible ? (
                          <div className="px-4 py-4 text-sm text-slate-600">Checking eligibility…</div>
                        ) : eligibleCoursesForUni.length === 0 ? (
                          <div className="px-4 py-4 text-sm text-slate-600">
                            {hasResults
                              ? 'No eligible courses found for your results at this university.'
                              : 'Add results first to see eligible courses.'}
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-200">
                            {eligibleCoursesForUni.map((c) => {
                              const courseId = c.CourseID ?? c.courseId ?? c.id;
                              const courseName = c.CourseName ?? c.Name ?? c.name ?? 'Course';
                              const faculty = c.Faculty ?? c.faculty ?? null;

                              // Check if already applied (using course name)
                              const alreadyApplied = hasAppliedForCourse(courseId, courseName);
                              const applicationDetails = getApplicationDetails(courseName);
                              const applicationStatus = applicationDetails?.Status ?? applicationDetails?.status;

                              return (
                                <div key={String(courseId)} className="px-4 py-4 flex items-center justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="font-medium text-slate-900">{courseName}</div>
                                    {faculty && <div className="text-xs text-slate-600 mt-1">{faculty}</div>}
                                    
                                  </div>

                                  <div className="flex-shrink-0">
                                    {alreadyApplied ? (
                                      <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-50 border border-green-200">
                                        
                                        <span className="text-sm font-medium text-green-700">
                                          {applicationStatus === 'accepted' ? 'Accepted' :
                                           applicationStatus === 'rejected' ? 'Rejected' :
                                           'Applied'}
                                        </span>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleApply({ 
                                          universityId, 
                                          courseId, 
                                          courseName 
                                        })}
                                        disabled={closed || applyingCourseId === courseId}
                                        className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                                        style={{
                                          backgroundColor: closed ? '#e5e7eb' : '#1e3a8a',
                                          color: closed ? '#6b7280' : '#ffffff',
                                        }}
                                      >
                                        {applyingCourseId === courseId ? 'Applying…' : closed ? 'Closed' : 'Apply'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredUniversities.length === 0 && (
              <div className="px-6 py-10 text-center text-slate-600">No universities found.</div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}