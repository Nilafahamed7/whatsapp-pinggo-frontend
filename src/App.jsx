import { useState } from 'react';
import { MessageSquare, Send, Users, Settings, Webhook, Image, Video, FileText, Phone, Zap } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import SessionManager from './components/SessionManager';
import MessageSender from './components/MessageSender';
import BatchMessage from './components/BatchMessage';
import GroupManager from './components/GroupManager';
import WebhookManager from './components/WebhookManager';
import ContactManager from './components/ContactManager';
import UtilityManager from './components/UtilityManager';

function App() {
  const [activeTab, setActiveTab] = useState('sessions');

  const tabs = [
    { id: 'sessions', name: 'Sessions', icon: Settings },
    { id: 'message', name: 'Send Message', icon: Send },
    { id: 'batch', name: 'Batch Messages', icon: MessageSquare },
    { id: 'groups', name: 'Groups', icon: Users },
    { id: 'contacts', name: 'Contacts', icon: Phone },
    { id: 'utility', name: 'Utility', icon: Zap },
    { id: 'webhooks', name: 'Webhooks', icon: Webhook },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700 py-8 px-4">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#333',
            padding: '16px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 animate-fadeIn">
          <h1 className="text-5xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <MessageSquare size={48} />
            WhatsApp API Dashboard
          </h1>
          <p className="text-green-100 text-lg">
            Complete WhatsApp Business API Management
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-4 mb-6 shadow-2xl">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-white text-green-600 shadow-lg scale-105'
                      : 'text-white hover:bg-white/20'
                  }`}
                >
                  <Icon size={20} />
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="animate-fadeIn">
          {activeTab === 'sessions' && <SessionManager />}
          {activeTab === 'message' && <MessageSender />}
          {activeTab === 'batch' && <BatchMessage />}
          {activeTab === 'groups' && <GroupManager />}
          {activeTab === 'contacts' && <ContactManager />}
          {activeTab === 'utility' && <UtilityManager />}
          {activeTab === 'webhooks' && <WebhookManager />}
        </div>

        {/* Footer */}
        <footer className="mt-12 bg-white/10 backdrop-blur-lg rounded-2xl shadow-xl p-8">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-white/90">
              {/* About Section */}
              <div>
                <h3 className="text-lg font-semibold mb-3 text-white">WhatsApp API Dashboard</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  Professional WhatsApp Business API management platform with advanced messaging, media sharing, and automation capabilities.
                </p>
              </div>

              {/* Quick Links */}
              <div>
                <h3 className="text-lg font-semibold mb-3 text-white">Features</h3>
                <ul className="space-y-2 text-sm text-white/70">
                  <li>• Multi-Session Management</li>
                  <li>• Bulk Message Broadcasting</li>
                  <li>• Media & Document Sharing</li>
                  <li>• Group Administration</li>
                  <li>• Webhook Integration</li>
                  <li>• Poll Creation & Analytics</li>
                </ul>
              </div>

              {/* Tech Stack */}
              <div>
                <h3 className="text-lg font-semibold mb-3 text-white">Technology</h3>
                <ul className="space-y-2 text-sm text-white/70">
                  <li>• React.js Frontend</li>
                  <li>• Node.js + Express Backend</li>
                  <li>• WhatsApp Web.js Library</li>
                  <li>• MongoDB Database</li>
                  <li>• Tailwind CSS Styling</li>
                  <li>• Real-time QR Authentication</li>
                </ul>
              </div>
            </div>

            {/* Bottom Bar */}
            <div className="mt-8 pt-6 border-t border-white/20 text-center text-white/60 text-sm">
              <p>
                © {new Date().getFullYear()} WhatsApp API Dashboard. All rights reserved.
              </p>
              <p className="mt-2 text-xs">
                Powered by WhatsApp Web.js • Built for Professional Communication
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
