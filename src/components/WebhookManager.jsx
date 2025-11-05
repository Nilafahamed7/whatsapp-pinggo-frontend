import { useState, useEffect } from 'react';
import { Webhook, Loader, Plus, Trash2, TestTube } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function WebhookManager() {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    eventType: 'message',
    url: '',
  });

  const events = [
    { value: 'message', label: 'Message Received' },
    { value: 'delivery', label: 'Message Delivered/Read' },
    { value: 'group', label: 'Group Member Changes' },
    { value: 'session', label: 'Session Updates' },
  ];

  useEffect(() => {
    fetchWebhooks();
  }, []);

  const fetchWebhooks = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/wa/webhook/list');
      
      console.log('📡 Webhook API Response:', data);
      console.log('📦 Webhooks data:', data.webhooks);
      console.log('🔍 Webhooks type:', typeof data.webhooks);
      
      // Backend returns webhooks as object { eventType: url }
      // Convert to array format for frontend display
      if (data.webhooks && typeof data.webhooks === 'object' && !Array.isArray(data.webhooks)) {
        const webhooksArray = Object.entries(data.webhooks).map(([eventType, url]) => ({
          eventType,
          url,
        }));
        console.log('✅ Converted to array:', webhooksArray);
        setWebhooks(webhooksArray);
      } else if (Array.isArray(data.webhooks)) {
        console.log('✅ Already array:', data.webhooks);
        setWebhooks(data.webhooks);
      } else {
        console.warn('⚠️ Webhooks response format unexpected:', data);
        setWebhooks([]);
      }
    } catch (error) {
      console.error('❌ Error fetching webhooks:', error);
      setWebhooks([]); // Set to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const registerWebhook = async (e) => {
    e.preventDefault();

    if (!formData.eventType || !formData.url.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    const loadingToast = toast.loading('Registering webhook...');

    try {
      setLoading(true);
      await api.post('/wa/webhook/register', formData);
      toast.dismiss(loadingToast);
      toast.success('Webhook registered successfully!');
      setFormData({ eventType: 'message', url: '' });
      fetchWebhooks();
    } catch (error) {
      console.error('Error registering webhook:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to register webhook');
    } finally {
      setLoading(false);
    }
  };

  const unregisterWebhook = async (eventType) => {
    if (!confirm('Are you sure you want to delete this webhook?')) return;

    const loadingToast = toast.loading('Deleting webhook...');

    try {
      setLoading(true);
      await api.post('/wa/webhook/unregister', { eventType });
      toast.dismiss(loadingToast);
      toast.success('Webhook deleted successfully!');
      fetchWebhooks();
    } catch (error) {
      console.error('Error deleting webhook:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to delete webhook');
    } finally {
      setLoading(false);
    }
  };

  const testWebhook = async (eventType, url) => {
    const loadingToast = toast.loading('Sending test webhook...');

    try {
      setLoading(true);
      await api.post('/wa/webhook/test', { eventType, url });
      toast.dismiss(loadingToast);
      toast.success('Test webhook sent! Check your endpoint.');
    } catch (error) {
      console.error('Error testing webhook:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to test webhook');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Webhook size={32} className="text-green-600" />
        Webhook Manager
      </h2>

      {/* Register Form */}
      <form onSubmit={registerWebhook} className="mb-8 bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Register New Webhook</h3>
        
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Event Type *
            </label>
            <select
              value={formData.eventType}
              onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
            >
              {events.map((event) => (
                <option key={event.value} value={event.value}>
                  {event.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Webhook URL *
            </label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="https://your-server.com/webhook"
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
              Register Webhook
            </>
          )}
        </button>
      </form>

      {/* Webhooks List */}
      <h3 className="text-xl font-semibold text-gray-700 mb-4">
        Registered Webhooks ({Array.isArray(webhooks) ? webhooks.length : 0})
      </h3>

      {!Array.isArray(webhooks) || webhooks.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Webhook className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-500 text-lg">No webhooks registered yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {webhooks.map((webhook, index) => (
            <div
              key={index}
              className="bg-white border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                      {webhook.eventType}
                    </span>
                  </div>
                  <p className="text-gray-700 break-all">{webhook.url}</p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => testWebhook(webhook.eventType, webhook.url)}
                    disabled={loading}
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition"
                    title="Test Webhook"
                  >
                    <TestTube size={18} />
                  </button>
                  <button
                    onClick={() => unregisterWebhook(webhook.eventType)}
                    disabled={loading}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                    title="Delete Webhook"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WebhookManager;


