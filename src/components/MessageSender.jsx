import { useState, useEffect } from 'react';
import { Send, Loader, Upload, Image, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function MessageSender() {
  const [sessions, setSessions] = useState([]);
  const [formData, setFormData] = useState({
    sessionId: '',
    to: '',
    text: '',
  });
  const [loading, setLoading] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/wa/session/all');
      const connectedSessions = data.sessions?.filter((s) => s.status === 'connected') || [];
      setSessions(connectedSessions);
      if (connectedSessions.length > 0 && !formData.sessionId) {
        setFormData((prev) => ({ ...prev, sessionId: connectedSessions[0].sessionId }));
      }
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setMediaFiles([...mediaFiles, ...files]);
    toast.success(`${files.length} file(s) selected`);
  };

  const removeMediaFile = (index) => {
    const newFiles = mediaFiles.filter((_, i) => i !== index);
    setMediaFiles(newFiles);
    toast.success('File removed');
  };

  const clearAllMedia = () => {
    setMediaFiles([]);
    toast.success('All media files cleared');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.sessionId || !formData.to) {
      toast.error('Please select session and recipient');
      return;
    }
    
    if (!formData.text && mediaFiles.length === 0) {
      toast.error('Please enter a message or upload media files');
      return;
    }

    const loadingToast = toast.loading('Sending message...');

    try {
      setLoading(true);
      
      // Check if user entered multiple recipients (comma-separated)
      const recipients = formData.to.includes(',')
        ? formData.to.split(',').map(r => r.trim()).filter(r => r)
        : [formData.to.trim()];
      
      if (recipients.length > 1 || mediaFiles.length > 0) {
        // Use batch endpoint for multiple recipients or when media is present
        const formDataToSend = new FormData();
        formDataToSend.append('sessionIds', JSON.stringify([formData.sessionId]));
        formDataToSend.append('to', JSON.stringify(recipients));
        formDataToSend.append('text', formData.text || '');
        formDataToSend.append('delayMin', 1000);
        formDataToSend.append('delayMax', 2000);
        
        // Append all media files
        mediaFiles.forEach((file) => {
          formDataToSend.append('files', file);
        });

        const { data } = await api.post('/wa/message/send-batch', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const successCount = data.results?.filter(r => r.status === 'sent').length || 0;
        const failCount = data.results?.filter(r => r.status === 'failed').length || 0;
        
        toast.dismiss(loadingToast);
        if (failCount > 0) {
          toast.error(`Messages sent with failures!\n\nSuccess: ${successCount} | Failed: ${failCount}`, {
            duration: 5000,
          });
        } else {
          const mediaInfo = mediaFiles.length > 0 ? ` with ${mediaFiles.length} file(s)` : '';
          toast.success(`All ${successCount} messages${mediaInfo} sent successfully!`, {
            duration: 5000,
          });
        }
        
        setMediaFiles([]);
      } else {
        // Use single message endpoint for one recipient (text only)
        const { data } = await api.post('/wa/message/send', formData);
        toast.dismiss(loadingToast);
        toast.success(`Message sent successfully to ${data.groupName || data.originalRecipient || data.to}!`);
      }
      
      setFormData((prev) => ({ ...prev, to: '', text: '' }));
    } catch (error) {
      console.error('Error sending message:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Send size={32} className="text-green-600" />
        Send Message
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Session Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Session *
          </label>
          <select
            value={formData.sessionId}
            onChange={(e) => setFormData({ ...formData, sessionId: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
          >
            <option value="">-- Select a session --</option>
            {sessions.map((session) => (
              <option key={session.sessionId} value={session.sessionId}>
                {session.sessionName || session.sessionId} ({session.phoneNumber ? `+${session.phoneNumber}` : session.userId})
              </option>
            ))}
          </select>
          {sessions.length === 0 && (
            <p className="text-sm text-red-500 mt-2">
              ⚠️ No connected sessions. Please connect a session first.
            </p>
          )}
        </div>

        {/* Recipient */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Recipient(s) (Phone Number or Group Name) *
          </label>
          <input
            type="text"
            value={formData.to}
            onChange={(e) => setFormData({ ...formData, to: e.target.value })}
            placeholder="e.g., Marketing Team, 919876543210, Sales Team"
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
          />
          <p className="text-xs text-gray-500 mt-1">
            💡 Enter one recipient or multiple separated by commas (e.g., "Group 1, 919876543210, Group 2")
          </p>
        </div>

        {/* Message Text */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Message Text {mediaFiles.length > 0 ? '(Optional - Becomes Caption)' : '*'}
          </label>
          <textarea
            value={formData.text}
            onChange={(e) => setFormData({ ...formData, text: e.target.value })}
            placeholder="Type your message here..."
            rows="6"
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition resize-none"
          />
          <p className="text-xs text-gray-500 mt-1">
            Characters: {formData.text.length}
          </p>
        </div>

        {/* Media Upload Section */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Image size={24} className="text-green-600" />
            Attach Media Files (Optional)
          </h3>

          <div className="space-y-4">
            <label className="block">
              <div className="border-2 border-dashed border-green-300 rounded-lg p-6 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                <Upload size={40} className="mx-auto text-green-600 mb-2" />
                <p className="text-gray-700 font-medium mb-1">
                  Click to upload media files
                </p>
                <p className="text-sm text-gray-500">
                  Images, Videos, Documents, Audio
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                onChange={handleMediaUpload}
                className="hidden"
              />
            </label>

            {mediaFiles.length > 0 && (
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-800">
                    {mediaFiles.length} file(s) selected
                  </h4>
                  <button
                    type="button"
                    onClick={clearAllMedia}
                    className="px-3 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition text-sm font-medium"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {mediaFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-gray-50 p-2 rounded-lg"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Image size={18} className="text-green-600 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMediaFile(index)}
                        className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition flex-shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || sessions.length === 0}
          className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
        >
          {loading ? (
            <>
              <Loader className="animate-spin" size={24} />
              Sending...
            </>
          ) : (
            <>
              <Send size={24} />
              Send Message
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default MessageSender;


