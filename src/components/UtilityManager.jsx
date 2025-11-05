import { useState, useEffect } from 'react';
import { Zap, Loader, Vote, Radio, MapPin, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function UtilityManager() {
  const [sessions, setSessions] = useState([]);
  const [activeFeature, setActiveFeature] = useState('poll');
  const [loading, setLoading] = useState(false);
  
  // Poll state
  const [pollData, setPollData] = useState({
    sessionId: '',
    to: '',
    question: '',
    options: ['', ''],
  });
  
  // Channel state
  const [channelSession, setChannelSession] = useState('');
  const [channels, setChannels] = useState([]);
  
  // Location state
  const [locationData, setLocationData] = useState({
    sessionId: '',
    to: '',
    latitude: '',
    longitude: '',
    name: '',
    address: ''
  });

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/wa/session/all');
      const connectedSessions = data.sessions?.filter((s) => s.status === 'connected') || [];
      setSessions(connectedSessions);
      if (connectedSessions.length > 0 && !pollData.sessionId) {
        setPollData((prev) => ({ ...prev, sessionId: connectedSessions[0].sessionId }));
        setChannelSession(connectedSessions[0].sessionId);
        setLocationData((prev) => ({ ...prev, sessionId: connectedSessions[0].sessionId }));
      }
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const addPollOption = () => {
    setPollData({ ...pollData, options: [...pollData.options, ''] });
  };

  const removePollOption = (index) => {
    const newOptions = pollData.options.filter((_, i) => i !== index);
    setPollData({ ...pollData, options: newOptions });
  };

  const updatePollOption = (index, value) => {
    const newOptions = [...pollData.options];
    newOptions[index] = value;
    setPollData({ ...pollData, options: newOptions });
  };

  const createPoll = async (e) => {
    e.preventDefault();
    
    const validOptions = pollData.options.filter((o) => o.trim());
    if (!pollData.sessionId || !pollData.to || !pollData.question || validOptions.length < 2) {
      toast.error('Please fill in all fields with at least 2 options');
      return;
    }

    const loadingToast = toast.loading('Creating poll...');

    try {
      setLoading(true);
      await api.post('/wa/utility/poll/create', {
        sessionId: pollData.sessionId,
        group: pollData.to, // Backend expects 'group' not 'to'
        question: pollData.question.trim(),
        options: validOptions,
      });
      toast.dismiss(loadingToast);
      toast.success('Poll created successfully!');
      setPollData((prev) => ({ ...prev, to: '', question: '', options: ['', ''] }));
    } catch (error) {
      console.error('Error creating poll:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to create poll');
    } finally {
      setLoading(false);
    }
  };

  const fetchChannels = async () => {
    if (!channelSession) {
      toast.error('Please select a session first');
      return;
    }

    const loadingToast = toast.loading('Fetching channels...');

    try {
      setLoading(true);
      const { data } = await api.get(`/wa/utility/channels/list?sessionId=${channelSession}`);
      setChannels(data.channels || []);
      toast.dismiss(loadingToast);
      
      if (data.channels?.length === 0) {
        toast('No channels found for this session', { icon: 'ℹ️' });
      } else {
        toast.success(`Found ${data.channels.length} channel(s)`);
      }
    } catch (error) {
      console.error('Error fetching channels:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to fetch channels');
    } finally {
      setLoading(false);
    }
  };

  const sendLocation = async (e) => {
    e.preventDefault();

    if (!locationData.sessionId || !locationData.to || !locationData.latitude || !locationData.longitude) {
      toast.error('Please fill in session, recipient, latitude, and longitude');
      return;
    }

    const loadingToast = toast.loading('Sending location...');

    try {
      setLoading(true);
      await api.post('/wa/utility/location/send', {
        sessionId: locationData.sessionId,
        to: locationData.to.trim(),
        latitude: parseFloat(locationData.latitude),
        longitude: parseFloat(locationData.longitude),
        name: locationData.name.trim() || undefined,
        address: locationData.address.trim() || undefined
      });
      
      toast.dismiss(loadingToast);
      toast.success('Location sent successfully!');
      setLocationData((prev) => ({ 
        ...prev, 
        to: '', 
        latitude: '', 
        longitude: '', 
        name: '', 
        address: '' 
      }));
    } catch (error) {
      console.error('Error sending location:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to send location');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    const loadingToast = toast.loading('Getting your location...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationData((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6)
        }));
        toast.dismiss(loadingToast);
        toast.success('Location captured!');
      },
      (error) => {
        toast.dismiss(loadingToast);
        toast.error('Failed to get your location. Please enter manually.');
        console.error('Geolocation error:', error);
      }
    );
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Zap size={32} className="text-green-600" />
        Utility Features
      </h2>

      {/* Feature Tabs */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <button
          onClick={() => setActiveFeature('poll')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
            activeFeature === 'poll'
              ? 'bg-green-600 text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Vote size={20} />
          Create Poll
        </button>
        <button
          onClick={() => setActiveFeature('channels')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
            activeFeature === 'channels'
              ? 'bg-green-600 text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Radio size={20} />
          List Channels
        </button>
        <button
          onClick={() => setActiveFeature('location')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
            activeFeature === 'location'
              ? 'bg-green-600 text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <MapPin size={20} />
          Send Location
        </button>
      </div>

      {/* Poll Creation */}
      {activeFeature === 'poll' && (
        <form onSubmit={createPoll} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Session *
              </label>
              <select
                value={pollData.sessionId}
                onChange={(e) => setPollData({ ...pollData, sessionId: e.target.value })}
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recipient (Group Name/ID) *
              </label>
              <input
                type="text"
                value={pollData.to}
                onChange={(e) => setPollData({ ...pollData, to: e.target.value })}
                placeholder="e.g., Marketing Team, 120363419020267448@g.us"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Poll Question *
            </label>
            <input
              type="text"
              value={pollData.question}
              onChange={(e) => setPollData({ ...pollData, question: e.target.value })}
              placeholder="What's your favorite feature?"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Poll Options (Min 2) *
            </label>
            <div className="space-y-2">
              {pollData.options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => updatePollOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
                  />
                  {pollData.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removePollOption(index)}
                      className="px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addPollOption}
              className="mt-3 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition font-medium"
            >
              + Add Option
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || sessions.length === 0}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
          >
            {loading ? (
              <>
                <Loader className="animate-spin" size={24} />
                Creating Poll...
              </>
            ) : (
              <>
                <Vote size={24} />
                Create Poll
              </>
            )}
          </button>
        </form>
      )}

      {/* Channel Listing */}
      {activeFeature === 'channels' && (
        <div className="space-y-6">
          <div className="flex gap-3">
            <select
              value={channelSession}
              onChange={(e) => setChannelSession(e.target.value)}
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
              onClick={fetchChannels}
              disabled={loading || !channelSession}
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <Loader className="animate-spin" size={20} />
              ) : (
                <RefreshCw size={20} />
              )}
              Load Channels
            </button>
          </div>

          {loading && channels.length === 0 ? (
            <div className="text-center py-12">
              <Loader className="animate-spin mx-auto mb-4 text-green-600" size={48} />
              <p className="text-gray-500">Loading channels...</p>
            </div>
          ) : channels.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <Radio className="mx-auto mb-4 text-gray-400" size={48} />
              <p className="text-gray-500 text-lg">No channels found. Click "Load Channels" to fetch.</p>
            </div>
          ) : (
            <div>
              <h3 className="text-xl font-semibold text-gray-700 mb-4">
                Channels ({channels.length})
              </h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {channels.map((channel, index) => (
                  <div
                    key={index}
                    className="bg-white border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-start gap-3">
                      <Radio className="text-green-600 flex-shrink-0" size={24} />
                      <div className="flex-1">
                        <h4 className="font-bold text-lg text-gray-800 mb-1">
                          {channel.name || 'Unnamed Channel'}
                        </h4>
                        <p className="text-xs text-gray-400 break-all">
                          ID: {channel.id}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Send Location */}
      {activeFeature === 'location' && (
        <form onSubmit={sendLocation} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Session *
              </label>
              <select
                value={locationData.sessionId}
                onChange={(e) => setLocationData({ ...locationData, sessionId: e.target.value })}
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recipient (Phone Number or Group Name) *
              </label>
              <input
                type="text"
                value={locationData.to}
                onChange={(e) => setLocationData({ ...locationData, to: e.target.value })}
                placeholder="e.g., 919876543210 or Group Name"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
            </div>
          </div>

          {/* Get Current Location Button */}
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-xl border-2 border-blue-200">
            <button
              type="button"
              onClick={getCurrentLocation}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <MapPin size={20} />
              Use My Current Location
            </button>
            <p className="text-xs text-gray-600 mt-2 text-center">
              📍 Click to automatically fill coordinates with your current location
            </p>
          </div>

          {/* Coordinates */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Latitude *
              </label>
              <input
                type="text"
                value={locationData.latitude}
                onChange={(e) => setLocationData({ ...locationData, latitude: e.target.value })}
                placeholder="e.g., 28.6139"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-1">
                💡 Decimal degrees (e.g., 28.6139)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Longitude *
              </label>
              <input
                type="text"
                value={locationData.longitude}
                onChange={(e) => setLocationData({ ...locationData, longitude: e.target.value })}
                placeholder="e.g., 77.2090"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-1">
                💡 Decimal degrees (e.g., 77.2090)
              </p>
            </div>
          </div>

          {/* Location Details (Optional) */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Name (Optional)
              </label>
              <input
                type="text"
                value={locationData.name}
                onChange={(e) => setLocationData({ ...locationData, name: e.target.value })}
                placeholder="e.g., Office, Home, Restaurant"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address (Optional)
              </label>
              <input
                type="text"
                value={locationData.address}
                onChange={(e) => setLocationData({ ...locationData, address: e.target.value })}
                placeholder="e.g., 123 Main St, New Delhi"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
              />
            </div>
          </div>

          {/* Map Preview Helper */}
          {locationData.latitude && locationData.longitude && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border-2 border-green-200">
              <p className="text-sm text-gray-700 mb-2">
                📍 Preview on Google Maps:
              </p>
              <a
                href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-600 hover:text-green-700 underline text-sm font-medium"
              >
                Open in Google Maps →
              </a>
            </div>
          )}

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
                <MapPin size={24} />
                Send Location
              </>
            )}
          </button>

          {/* Help Text */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <p className="text-sm text-gray-700 mb-2 font-medium">
              💡 How to get coordinates:
            </p>
            <ul className="text-xs text-gray-600 space-y-1 ml-4">
              <li>• Click "Use My Current Location" button above</li>
              <li>• Or right-click on Google Maps → "What's here?" → Copy coordinates</li>
              <li>• Or use GPS coordinates from any location service</li>
              <li>• Format: Latitude (28.6139), Longitude (77.2090)</li>
            </ul>
          </div>
        </form>
      )}
    </div>
  );
}

export default UtilityManager;

