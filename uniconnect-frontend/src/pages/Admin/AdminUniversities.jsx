import React, { useEffect, useMemo, useState } from "react";
import Layout from "../../components/layout/Layout";
import { adminAPI } from "../../utils/api";
import { RefreshCw, Plus, Trash2, Pencil, X, BookOpen, ChevronDown, ChevronUp } from "lucide-react";

export default function AdminUniversities() {
  const [universities, setUniversities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");

  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);

  // Add courses state as requested
  const [courses, setCourses] = useState([
    { Name: "", Faculty: "", MinRequirements: "" }
  ]);

  const [form, setForm] = useState({
    Name: "",
    Location: "",
    ContactInfo: "",
    ApplicationDeadline: "",
    RequiresApplicationFee: 0,
    ApplicationFeeAmount: 0,
  });

  const fetchUniversities = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (search.trim()) params.search = search.trim();

      const res = await adminAPI.getUniversities(params);
      const list = res?.data?.data ?? res?.data ?? [];
      setUniversities(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "Failed to load universities.");
      setUniversities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUniversities();
    // eslint-disable-next-line
  }, []);

  const filtered = useMemo(() => universities, [universities]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      Name: "",
      Location: "",
      ContactInfo: "",
      ApplicationDeadline: "",
      RequiresApplicationFee: 0,
      ApplicationFeeAmount: 0,
    });
    // Reset courses when opening create form
    setCourses([{ Name: "", Faculty: "", MinRequirements: "" }]);
    setOpenForm(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      Name: u.Name || "",
      Location: u.Location || "",
      ContactInfo: u.ContactInfo || "",
      ApplicationDeadline: u.ApplicationDeadline ? String(u.ApplicationDeadline).slice(0, 10) : "",
      RequiresApplicationFee: u.RequiresApplicationFee ? 1 : 0,
      ApplicationFeeAmount: u.ApplicationFeeAmount || 0,
    });
    // You would need to fetch courses for this university here
    setCourses([{ Name: "", Faculty: "", MinRequirements: "" }]);
    setOpenForm(true);
  };

  // Course management functions
  const addCourse = () => {
    setCourses([...courses, { Name: "", Faculty: "", MinRequirements: "" }]);
  };

  const removeCourse = (index) => {
    if (courses.length > 1) {
      const newCourses = courses.filter((_, i) => i !== index);
      setCourses(newCourses);
    }
  };

  const updateCourse = (index, field, value) => {
    const newCourses = [...courses];
    newCourses[index][field] = value;
    setCourses(newCourses);
  };

  const saveUniversity = async () => {
    try {
      setError(null);
      if (!form.Name.trim() || !form.Location.trim()) {
        setError("Name and Location are required.");
        return;
      }

      const payload = {
        ...form,
        RequiresApplicationFee: form.RequiresApplicationFee ? 1 : 0,
        ApplicationFeeAmount: Number(form.ApplicationFeeAmount) || 0,
        ApplicationDeadline: form.ApplicationDeadline || null,
        Courses: courses.filter(course => course.Name.trim() !== "") // Only include courses with names
      };

      if (editing?.UniversityID) {
        await adminAPI.updateUniversity(editing.UniversityID, payload);
      } else {
        await adminAPI.createUniversity(payload);
      }

      setOpenForm(false);
      await fetchUniversities();
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "Failed to save university.");
    }
  };

  const deleteUniversity = async (id) => {
    if (!window.confirm("Delete this university?")) return;
    try {
      await adminAPI.deleteUniversity(id);
      await fetchUniversities();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "Failed to delete university.");
    }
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

  return (
    <Layout userType="admin">
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-navy-100 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-navy-800">Universities</h2>
            <p className="text-navy-600 mt-1">Create, update and manage universities.</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchUniversities}
              className="p-2 border border-navy-200 rounded-lg hover:bg-navy-50"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5 text-navy-700" />
            </button>

            <button
              onClick={openCreate}
            className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-navy-100 p-6">
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or location..."
              className="w-full md:w-96 px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
            <button
              onClick={fetchUniversities}
            className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}
            >
              Search
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-navy-100 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-navy-600">No universities found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Deadline</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Fee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-navy-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {filtered.map((u) => (
                    <tr key={u.UniversityID} className="hover:bg-navy-50">
                      <td className="px-6 py-4 text-navy-900 font-medium">{u.Name}</td>
                      <td className="px-6 py-4 text-navy-700">{u.Location}</td>
                      <td className="px-6 py-4 text-navy-700">
                        {u.ApplicationDeadline ? new Date(u.ApplicationDeadline).toLocaleDateString("en-ZA") : "N/A"}
                      </td>
                      <td className="px-6 py-4 text-navy-700">
                        {u.RequiresApplicationFee ? `R ${u.ApplicationFeeAmount || 0}` : "No"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEdit(u)}
                            className="inline-flex items-center px-3 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700"
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit
                          </button>
                          <button
                            onClick={() => deleteUniversity(u.UniversityID)}
                            className="inline-flex items-center px-3 py-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-700"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal */}
        {openForm && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
            <div className="bg-white w-full max-w-2xl rounded-xl border border-navy-100 shadow-lg">
              <div className="flex items-center justify-between p-5 border-b border-navy-100">
                <h3 className="text-lg font-semibold text-navy-800">
                  {editing ? "Edit University" : "Add University"}
                </h3>
                <button onClick={() => setOpenForm(false)} className="p-2 rounded-lg hover:bg-navy-50">
                  <X className="w-5 h-5 text-navy-700" />
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                <Field label="Name">
                  <input
                    value={form.Name}
                    onChange={(e) => setForm({ ...form, Name: e.target.value })}
                    className="w-full px-4 py-2 border border-navy-200 rounded-lg"
                  />
                </Field>

                <Field label="Location">
                  <input
                    value={form.Location}
                    onChange={(e) => setForm({ ...form, Location: e.target.value })}
                    className="w-full px-4 py-2 border border-navy-200 rounded-lg"
                  />
                </Field>

                <Field label="Contact Info">
                  <input
                    value={form.ContactInfo}
                    onChange={(e) => setForm({ ...form, ContactInfo: e.target.value })}
                    className="w-full px-4 py-2 border border-navy-200 rounded-lg"
                  />
                </Field>

                <Field label="Application Deadline">
                  <input
                    type="date"
                    value={form.ApplicationDeadline}
                    onChange={(e) => setForm({ ...form, ApplicationDeadline: e.target.value })}
                    className="w-full px-4 py-2 border border-navy-200 rounded-lg"
                  />
                </Field>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!form.RequiresApplicationFee}
                    onChange={(e) => setForm({ ...form, RequiresApplicationFee: e.target.checked ? 1 : 0 })}
                  />
                  <span className="text-navy-700">Requires Application Fee</span>
                </div>

                {form.RequiresApplicationFee ? (
                  <Field label="Fee Amount (R)">
                    <input
                      type="number"
                      value={form.ApplicationFeeAmount}
                      onChange={(e) => setForm({ ...form, ApplicationFeeAmount: e.target.value })}
                      className="w-full px-4 py-2 border border-navy-200 rounded-lg"
                    />
                  </Field>
                ) : null}

                {/* Courses Section - ADDED */}
                <div className="border-t border-navy-100 pt-4 mt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-lg font-semibold text-navy-800 flex items-center">
                      <BookOpen className="w-5 h-5 mr-2" />
                      Courses
                    </h4>
                    <button
                      type="button"
                      onClick={addCourse}
                      className="text-sm px-3 py-1 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700 flex items-center"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Course
                    </button>
                  </div>

                  <div className="space-y-3">
                    {courses.map((course, index) => (
                      <div key={index} className="border border-navy-100 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h5 className="font-medium text-navy-700">Course #{index + 1}</h5>
                          {courses.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCourse(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                          <Field label="Course Name">
                            <input
                              value={course.Name}
                              onChange={(e) => updateCourse(index, "Name", e.target.value)}
                              className="w-full px-3 py-2 border border-navy-200 rounded-lg"
                              placeholder="e.g., Bachelor of Science in Computer Science"
                            />
                          </Field>

                          <Field label="Faculty">
                            <input
                              value={course.Faculty}
                              onChange={(e) => updateCourse(index, "Faculty", e.target.value)}
                              className="w-full px-3 py-2 border border-navy-200 rounded-lg"
                              placeholder="e.g., Faculty of Science"
                            />
                          </Field>

                          <Field label="Minimum Requirements">
                            <textarea
                              value={course.MinRequirements}
                              onChange={(e) => updateCourse(index, "MinRequirements", e.target.value)}
                              className="w-full px-3 py-2 border border-navy-200 rounded-lg"
                              rows="2"
                              placeholder="e.g., National Senior Certificate with bachelor pass, Mathematics ≥ 60%"
                            />
                          </Field>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-navy-100 flex justify-end gap-2">
                <button
                  onClick={() => setOpenForm(false)}
                  className="px-4 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700"
                >
                  Cancel
                </button>
                <button
                  onClick={saveUniversity}
                  className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-navy-700 mb-1">{label}</label>
      {children}
    </div>
  );
}