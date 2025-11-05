import { useState, useEffect } from 'react';
import { Users, Loader, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function GroupManager() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/wa/session/all');
      const connectedSessions = data.sessions?.filter((s) => s.status === 'connected') || [];
      setSessions(connectedSessions);
      if (connectedSessions.length > 0 && !selectedSession) {
        setSelectedSession(connectedSessions[0].sessionId);
      }
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const fetchGroups = async () => {
    if (!selectedSession) {
      toast.error('Please select a session first');
      return;
    }

    const loadingToast = toast.loading('Loading groups...');

    try {
      setLoading(true);
      const { data } = await api.get(`/wa/group/grouplist?sessionId=${selectedSession}`);
      setGroups(data.groups || []);
      toast.dismiss(loadingToast);
      toast.success(`Loaded ${data.groups?.length || 0} groups`);
    } catch (error) {
      console.error('Error fetching groups:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to fetch groups');
    } finally {
      setLoading(false);
    }
  };

  const exportMembers = async (groupId, groupName) => {
    const loadingToast = toast.loading('Exporting members...');

    try {
      setLoading(true);
      const { data } = await api.get(
        `/wa/utility/export-group-members?sessionId=${selectedSession}&groupId=${groupId}`
      );
      
      // Create CSV and download
      const csv = data.members.map((m) => `${m.id},${m.name || 'N/A'},${m.isAdmin ? 'Admin' : 'Member'}`).join('\n');
      const csvContent = `ID,Name,Role\n${csv}`;
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${groupName.replace(/[^a-z0-9]/gi, '_')}_members.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.dismiss(loadingToast);
      toast.success(`Exported ${data.members.length} members from "${groupName}"`);
    } catch (error) {
      console.error('Error exporting members:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to export members');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Users size={32} className="text-green-600" />
        Group Manager
      </h2>

      {/* Session Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Session *
        </label>
        <div className="flex gap-3">
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
          >
            <option value="">-- Select a session --</option>
            {sessions.map((session) => (
              <option key={session.sessionId} value={session.sessionId}>
                {session.sessionName || session.sessionId} ({session.phoneNumber ? `+${session.phoneNumber}` : session.userId})
              </option>
            ))}
          </select>
          <button
            onClick={fetchGroups}
            disabled={loading || !selectedSession}
            className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <Loader className="animate-spin" size={20} />
            ) : (
              <RefreshCw size={20} />
            )}
            Load Groups
          </button>
        </div>
      </div>

      {/* Groups List */}
      {loading && groups.length === 0 ? (
        <div className="text-center py-12">
          <Loader className="animate-spin mx-auto mb-4 text-green-600" size={48} />
          <p className="text-gray-500">Loading groups...</p>
        </div>
      ) : groups.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Users className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-500 text-lg">No groups found. Click "Load Groups" to fetch.</p>
        </div>
      ) : (
        <div>
          <h3 className="text-xl font-semibold text-gray-700 mb-4">
            Groups ({groups.length})
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
              <div
                key={group.id}
                className="bg-white border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="text-green-600" size={24} />
                    <h4 className="font-bold text-lg text-gray-800">
                      {group.name}
                    </h4>
                  </div>
                </div>

                <div className="space-y-1 text-sm text-gray-600 mb-4">
                  <p>
                    <span className="font-medium">Members:</span> {group.participants?.length || 0}
                  </p>
                  <p className="text-xs text-gray-400 break-all">
                    ID: {group.id}
                  </p>
                </div>

                <button
                  onClick={() => exportMembers(group.id, group.name)}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition font-medium"
                >
                  Export Members
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupManager;


