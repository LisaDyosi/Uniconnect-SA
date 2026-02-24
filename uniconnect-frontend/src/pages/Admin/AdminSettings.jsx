import React, { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import { RefreshCw, Save } from 'lucide-react';
import { adminAPI } from '../../utils/api';

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await adminAPI.getSettings();
      setSettings(res?.data ?? null);
    } catch (e) {
      console.error(e);
      setSettings(null);
      setError(e?.response?.data?.message || 'Settings endpoint not available (check /admin/settings).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const saveSettings = async () => {
    try {
      setSaving(true);
      await adminAPI.updateSettings(settings || {});
      alert('Settings saved.');
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout userType="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy-800">Settings</h1>
            <p className="text-navy-600 mt-1">Configure system settings (if your backend supports it).</p>
          </div>

          <button
            onClick={fetchSettings}
            className="px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-navy-100">
          {loading ? (
            <div className="flex items-center gap-3 text-navy-600">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-navy-600"></div>
              Loading...
            </div>
          ) : error ? (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
              {error}
            </div>
          ) : (
            <>
              <p className="text-navy-700 mb-4">
                This page saves and loads settings from your backend. If you haven’t built the endpoint yet,
                you can implement it later — the UI is ready.
              </p>

              <label className="block text-sm font-medium text-navy-700 mb-2">Raw Settings (JSON)</label>
              <textarea
                value={settings ? JSON.stringify(settings, null, 2) : ''}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setSettings(parsed);
                  } catch {
                    // ignore invalid json while typing
                  }
                }}
                className="w-full min-h-[220px] px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500 font-mono text-sm"
              />

              <div className="mt-4 flex justify-end">
                <button
                  onClick={saveSettings}
                  disabled={saving}
                  className="px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 disabled:opacity-50 flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default AdminSettings;
