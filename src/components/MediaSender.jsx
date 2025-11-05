import { useState, useEffect } from 'react';
import { Image, Video, FileText, Loader, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function MediaSender() {
  const [sessions, setSessions] = useState([]);
  const [formData, setFormData] = useState({
    sessionId: '',
    to: '',
    caption: '',
    type: 'image',
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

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

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length > 0) {
      setFiles((prev) => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.sessionId || !formData.to || files.length === 0) {
      toast.error('Please fill in all required fields and select at least one file');
      return;
    }

    // Parse recipients (comma-separated support)
    const recipients = formData.to.split(',').map(r => r.trim()).filter(Boolean);
    const loadingToast = toast.loading(
      recipients.length > 1 
        ? `Sending ${files.length} file(s) to ${recipients.length} recipient(s)...`
        : `Uploading ${files.length} file(s)...`
    );

    try {
      setLoading(true);

      if (recipients.length > 1) {
        // Multiple recipients: Send to each recipient
        let successCount = 0;
        let failCount = 0;
        const errors = [];

        for (const recipient of recipients) {
          try {
            if (files.length === 1) {
              // Single file per recipient
              const data = new FormData();
              data.append('sessionId', formData.sessionId);
              data.append('to', recipient);
              data.append('caption', formData.caption);
              data.append('file', files[0]);

              let endpoint;
              if (formData.type === 'video') {
                endpoint = '/wa/media/send-video';
              } else {
                endpoint = '/wa/media/send';
              }

              await api.post(endpoint, data, {
                headers: { 'Content-Type': 'multipart/form-data' },
              });
            } else {
              // Multiple files per recipient
              const data = new FormData();
              data.append('sessionId', formData.sessionId);
              data.append('to', recipient);
              data.append('caption', formData.caption);
              
              files.forEach((file) => {
                data.append('files', file);
              });

              await api.post('/wa/media/send-multiple', data, {
                headers: { 'Content-Type': 'multipart/form-data' },
              });
            }
            successCount++;
          } catch (err) {
            failCount++;
            errors.push({ recipient, error: err.response?.data?.error || err.message });
          }
        }

        toast.dismiss(loadingToast);
        if (failCount > 0) {
          toast.error(
            `Media sent with failures!\n\nSuccess: ${successCount} | Failed: ${failCount}`,
            { duration: 5000 }
          );
        } else {
          toast.success(`Media sent successfully to all ${successCount} recipient(s)!`, {
            duration: 5000,
          });
        }
      } else {
        // Single recipient
        if (files.length === 1) {
          // Single file: Use specific endpoint
          const data = new FormData();
          data.append('sessionId', formData.sessionId);
          data.append('to', formData.to);
          data.append('caption', formData.caption);
          data.append('file', files[0]);

          let endpoint;
          if (formData.type === 'video') {
            endpoint = '/wa/media/send-video';
          } else {
            endpoint = '/wa/media/send';
          }

          await api.post(endpoint, data, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

          toast.dismiss(loadingToast);
          toast.success(`${formData.type.charAt(0).toUpperCase() + formData.type.slice(1)} sent successfully!`);
        } else {
          // Multiple files: Use multiple media endpoint
          const data = new FormData();
          data.append('sessionId', formData.sessionId);
          data.append('to', formData.to);
          data.append('caption', formData.caption);
          
          files.forEach((file) => {
            data.append('files', file);
          });

          await api.post('/wa/media/send-multiple', data, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

          toast.dismiss(loadingToast);
          toast.success(`${files.length} media files sent successfully!`);
        }
      }

      setFormData((prev) => ({ ...prev, to: '', caption: '' }));
      setFiles([]);
      e.target.reset();
    } catch (error) {
      console.error('Error sending media:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to send media');
    } finally {
      setLoading(false);
    }
  };

  const getIcon = () => {
    switch (formData.type) {
      case 'image':
        return <Image size={32} className="text-green-600" />;
      case 'video':
        return <Video size={32} className="text-green-600" />;
      case 'document':
        return <FileText size={32} className="text-green-600" />;
      default:
        return <Image size={32} className="text-green-600" />;
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        {getIcon()}
        Send Media
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Media Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Media Type *
          </label>
          <div className="grid grid-cols-3 gap-3">
            {['image', 'video', 'document'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFormData({ ...formData, type })}
                className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                  formData.type === type
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  {type === 'image' && <Image size={32} />}
                  {type === 'video' && <Video size={32} />}
                  {type === 'document' && <FileText size={32} />}
                  <span className="font-medium capitalize">{type}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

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
        </div>

        {/* Recipient */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Recipient(s) - Phone Number or Group Name/ID *
          </label>
          <input
            type="text"
            value={formData.to}
            onChange={(e) => setFormData({ ...formData, to: e.target.value })}
            placeholder="e.g., Marketing Team, Sales Team, 919876543210"
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
          />
          <p className="text-xs text-gray-500 mt-1">
            💡 Separate multiple recipients with commas
          </p>
        </div>

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select File(s) *
          </label>
          <input
            type="file"
            onChange={handleFileChange}
            multiple
            accept={
              formData.type === 'image'
                ? 'image/*'
                : formData.type === 'video'
                ? 'video/*'
                : '*'
            }
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
          />
          <p className="text-xs text-gray-500 mt-1">
            💡 You can select multiple files at once
          </p>
          
          {/* Display selected files */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-gray-700">
                Selected Files ({files.length}):
              </p>
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="ml-3 p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                  >
                    <X size={20} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Caption */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Caption (Optional)
          </label>
          <textarea
            value={formData.caption}
            onChange={(e) => setFormData({ ...formData, caption: e.target.value })}
            placeholder="Add a caption for your media..."
            rows="3"
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition resize-none"
          />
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
              Sending {formData.type}...
            </>
          ) : (
            <>
              {getIcon()}
              Send {formData.type}
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default MediaSender;


