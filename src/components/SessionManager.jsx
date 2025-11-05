
import { useState, useEffect } from 'react';
import { Plus, Trash2, RefreshCw, CheckCircle, XCircle, Clock, Loader, RotateCw, Power } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import ConfirmDialog from './ConfirmDialog';

function SessionManager() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');
  const [sessionName, setSessionName] = useState('');
  
  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'Confirm',
    onConfirm: () => {},
  });

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/wa/session/all');
      setSessions(data.sessions || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast.error('Failed to fetch sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Auto-refresh when sessions are in transitional states (qr, authenticated)
  useEffect(() => {
    const hasTransitionalSessions = sessions.some(
      s => s.status === 'qr' || s.status === 'authenticated' || s.status === 'pending'
    );

    if (hasTransitionalSessions) {
      const interval = setInterval(() => {
        fetchSessions();
      }, 3000); // Check every 3 seconds

      return () => clearInterval(interval);
    }
  }, [sessions]);

  const connectSession = async (e) => {
    e.preventDefault();
    if (!userId.trim()) {
      toast.error('Please enter a user ID');
      return;
    }

    const loadingToast = toast.loading('Creating session...');

    try {
      setLoading(true);
      await api.post('/wa/session/connect', {
        userId: userId.trim(),
        sessionName: sessionName.trim() || userId.trim(),
      });
      toast.dismiss(loadingToast);
      toast.success('Session created! Scan the QR code below with WhatsApp.', { duration: 5000 });
      setUserId('');
      setSessionName('');
      fetchSessions(); // Immediate refresh
    } catch (error) {
      console.error('Error connecting session:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to connect session');
    } finally {
      setLoading(false);
    }
  };

  const disconnectSession = (sessionId) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Disconnect Session',
      message: 'This will log out the WhatsApp session but keep the session data.\n\nYou can reconnect later by scanning a new QR code.',
      type: 'warning',
      confirmText: 'Disconnect',
      onConfirm: async () => {
        const loadingToast = toast.loading('Disconnecting session...');
        try {
          setLoading(true);
          await api.post(`/wa/session/${sessionId}/disconnect`);
          toast.dismiss(loadingToast);
          toast.success('Session disconnected successfully');
          fetchSessions();
        } catch (error) {
          console.error('Error disconnecting session:', error);
          toast.dismiss(loadingToast);
          toast.error(error.response?.data?.error || 'Failed to disconnect session');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const reconnectSession = (sessionId, userId, sessionName) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Reconnect Session',
      message: 'A new QR code will be generated in this card.\n\nYou\'ll need to scan it with WhatsApp to reconnect.',
      type: 'reconnect',
      confirmText: 'Reconnect',
      onConfirm: async () => {
        const loadingToast = toast.loading('Reconnecting session...');
        try {
          setLoading(true);
          // Use restore endpoint to reconnect existing session (not create new one)
          await api.post(`/wa/session/${sessionId}/restore`);
          toast.dismiss(loadingToast);
          toast.success('Reconnecting! QR code will appear in this card.', { duration: 5000 });
          fetchSessions();
        } catch (error) {
          console.error('Error reconnecting session:', error);
          toast.dismiss(loadingToast);
          toast.error(error.response?.data?.error || 'Failed to reconnect session');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const deleteSession = (sessionId) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Session',
      message: 'Are you sure you want to DELETE this session?\n\nThis will permanently remove the session from both backend and database.\n\n⚠️ This action cannot be undone.',
      type: 'delete',
      confirmText: 'Delete Permanently',
      onConfirm: async () => {
        const loadingToast = toast.loading('Deleting session...');
        try {
          setLoading(true);
          await api.delete(`/wa/session/${sessionId}`);
          toast.dismiss(loadingToast);
          toast.success('Session deleted successfully!');
          fetchSessions();
        } catch (error) {
          console.error('Error deleting session:', error);
          toast.dismiss(loadingToast);
          toast.error(error.response?.data?.error || 'Failed to delete session');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'qr':
      case 'authenticated':
        return <Clock className="text-yellow-500" size={20} />;
      case 'disconnected':
      case 'auth_failed':
      case 'network_error':
      case 'failed':
        return <XCircle className="text-red-500" size={20} />;
      default:
        return <Loader className="text-gray-500 animate-spin" size={20} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected':
        return 'bg-green-100 text-green-800';
      case 'qr':
      case 'authenticated':
        return 'bg-yellow-100 text-yellow-800';
      case 'disconnected':
      case 'auth_failed':
        return 'bg-red-100 text-red-800';
      case 'network_error':
        return 'bg-orange-100 text-orange-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusMessage = (status) => {
    switch (status) {
      case 'network_error':
        return '🌐 Network error. Check your internet connection and click Reconnect.';
      case 'failed':
        return '❌ Connection failed. Click Reconnect to try again.';
      case 'disconnected':
        return '🔌 Disconnected. Click Reconnect to restore connection.';
      case 'auth_failed':
        return '🔐 Authentication failed. Click Reconnect to generate new QR.';
      default:
        return null;
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Plus size={32} className="text-green-600" />
        Session Management
      </h2>

      {/* Connect Form */}
      <form onSubmit={connectSession} className="mb-8 bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl">
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              User ID *
            </label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="e.g., user1, business_account"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Session Name (Optional)
            </label>
            <input
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="e.g., My Business, Personal"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="animate-spin" size={20} />
              Processing...
            </>
          ) : (
            <>
              <Plus size={20} />
              Create New Session
            </>
          )}
        </button>
        <p className="text-sm text-gray-600 mt-3 text-center">
          📱 QR code will appear below once session is created
        </p>
      </form>

      {/* Sessions List */}
      <div className="mb-4 flex justify-between items-center">
        <h3 className="text-xl font-semibold text-gray-700">
          Active Sessions ({sessions.length})
        </h3>
        <button
          onClick={fetchSessions}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading && sessions.length === 0 ? (
        <div className="text-center py-12">
          <Loader className="animate-spin mx-auto mb-4 text-green-600" size={48} />
          <p className="text-gray-500">Loading sessions...</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <p className="text-gray-500 text-lg">No sessions found. Create one above!</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((session) => (
            <div
              key={session.sessionId}
              className="bg-white border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {getStatusIcon(session.status)}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                      session.status
                    )}`}
                  >
                    {session.status}
                  </span>
                </div>
                <div className="flex gap-2">
                  {/* Disconnect button for connected sessions */}
                  {session.status === 'connected' && (
                    <button
                      onClick={() => disconnectSession(session.sessionId)}
                      className="text-orange-500 hover:bg-orange-50 p-2 rounded-lg transition"
                      title="Disconnect Session"
                    >
                      <Power size={18} />
                    </button>
                  )}
                  {/* Reconnect button for disconnected sessions */}
                  {(session.status === 'disconnected' || session.status === 'auth_failed' || session.status === 'network_error' || session.status === 'failed') && (
                    <button
                      onClick={() => reconnectSession(session.sessionId, session.userId, session.sessionName)}
                      className="text-green-600 hover:bg-green-50 p-2 rounded-lg transition"
                      title="Reconnect Session"
                    >
                      <RotateCw size={18} />
                    </button>
                  )}
                  {/* Delete button always visible */}
                  <button
                    onClick={() => deleteSession(session.sessionId)}
                    className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition"
                    title="Delete Session (Permanent)"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <h4 className="font-bold text-lg text-gray-800 mb-2">
                {session.sessionName || session.sessionId}
              </h4>

              {/* Status Message */}
              {getStatusMessage(session.status) && (
                <div className="mb-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-sm text-orange-800">
                    {getStatusMessage(session.status)}
                  </p>
                </div>
              )}

              {/* QR Code Display */}
              {session.qr && session.status === 'qr' && (
                <div className="my-4 p-4 bg-white border-2 border-green-300 rounded-lg">
                  <p className="text-center text-sm font-semibold text-green-700 mb-3">
                    📱 Scan with WhatsApp
                  </p>
                  <div className="flex justify-center">
                    <QRCodeSVG 
                      value={session.qr} 
                      size={200}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <p className="text-xs text-center text-gray-500 mt-3">
                    Open WhatsApp → Settings → Linked Devices → Link a Device
                  </p>
                </div>
              )}

              <div className="space-y-1 text-sm text-gray-600">
                <p>
                  <span className="font-medium">User:</span> {session.userId}
                </p>
                {session.phoneNumber && (
                  <p>
                    <span className="font-medium">Phone:</span> +{session.phoneNumber}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(session.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        type={confirmDialog.type}
        confirmText={confirmDialog.confirmText}
      />
    </div>
  );
}

export default SessionManager;

