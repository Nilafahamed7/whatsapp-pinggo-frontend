import { useState, useEffect } from 'react';
import { Phone, Loader, Search, Upload, FileSpreadsheet, Trash2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import * as XLSX from 'xlsx';

function ContactManager() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneNumbers, setPhoneNumbers] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [bulkResults, setBulkResults] = useState([]);
  const [excelFile, setExcelFile] = useState(null);
  const [excelContacts, setExcelContacts] = useState([]);
  const [mode, setMode] = useState('single'); // 'single', 'bulk', 'excel'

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

  const checkContact = async (e) => {
    e.preventDefault();

    if (!selectedSession || !phoneNumber.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    const loadingToast = toast.loading('Checking contact...');

    try {
      setLoading(true);
      setResult(null);
      const { data } = await api.post('/wa/contact/check', {
        sessionId: selectedSession,
        number: phoneNumber.trim(),
      });
      setResult(data);
      toast.dismiss(loadingToast);
      
      if (data.hasWhatsapp) {
        toast.success('Number is on WhatsApp!');
      } else {
        toast.error('Number is not on WhatsApp');
      }
    } catch (error) {
      console.error('Error checking contact:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to check contact');
    } finally {
      setLoading(false);
    }
  };

  const checkBulkContacts = async (e) => {
    e.preventDefault();

    if (!selectedSession) {
      toast.error('Please select a session');
      return;
    }

    // Parse phone numbers from textarea (comma or newline separated)
    const numbers = phoneNumbers
      .split(/[,\n]/)
      .map(n => n.trim())
      .filter(n => n && n.length >= 10);

    if (numbers.length === 0) {
      toast.error('Please enter at least one valid phone number');
      return;
    }

    const loadingToast = toast.loading(`Checking ${numbers.length} contact(s)...`);

    try {
      setLoading(true);
      setBulkResults([]);

      const results = [];
      for (let i = 0; i < numbers.length; i++) {
        try {
          const { data } = await api.post('/wa/contact/check', {
            sessionId: selectedSession,
            number: numbers[i],
          });
          
          results.push({
            number: numbers[i],
            hasWhatsapp: data.hasWhatsapp,
            waId: data.waId,
            message: data.message
          });

          // Update progress
          toast.loading(`Checking ${i + 1}/${numbers.length}...`, { id: loadingToast });
        } catch (error) {
          results.push({
            number: numbers[i],
            hasWhatsapp: false,
            error: error.response?.data?.error || 'Failed to check'
          });
        }
      }

      setBulkResults(results);
      toast.dismiss(loadingToast);

      const validCount = results.filter(r => r.hasWhatsapp).length;
      const invalidCount = results.filter(r => !r.hasWhatsapp).length;

      toast.success(`Check complete! Valid: ${validCount} | Invalid: ${invalidCount}`, { duration: 6000 });
    } catch (error) {
      console.error('Error checking contacts:', error);
      toast.dismiss(loadingToast);
      toast.error('Failed to check contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setExcelFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const contacts = [];
        const headers = jsonData[0] || [];

        // Find phone and name column indices
        let phoneColIndex = 0;
        let nameColIndex = 1;
        
        if (Array.isArray(headers) && headers.length > 0) {
          const phoneCol = headers.findIndex(h =>
            h && typeof h === 'string' &&
            (h.toLowerCase().includes('phone') || h.toLowerCase().includes('number'))
          );
          const nameCol = headers.findIndex(h =>
            h && typeof h === 'string' && h.toLowerCase().includes('name')
          );
          
          if (phoneCol !== -1) phoneColIndex = phoneCol;
          if (nameCol !== -1) nameColIndex = nameCol;
        }

        // Extract phone numbers and names (skip header row)
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || !Array.isArray(row)) continue;

          const phone = row[phoneColIndex];
          const name = row[nameColIndex];
          
          if (phone) {
            const cleanedPhone = String(phone).replace(/[\s\-\+]/g, '');
            if (cleanedPhone && cleanedPhone.length >= 10) {
              contacts.push({
                phone: cleanedPhone,
                name: name || cleanedPhone
              });
            }
          }
        }

        setExcelContacts(contacts);
        toast.success(`Excel loaded: ${contacts.length} contacts found!`);
      } catch (error) {
        console.error('Error parsing Excel:', error);
        toast.error('Failed to parse Excel file');
        setExcelFile(null);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const checkExcelContacts = async () => {
    if (!selectedSession) {
      toast.error('Please select a session');
      return;
    }

    if (excelContacts.length === 0) {
      toast.error('Please upload an Excel file first');
      return;
    }

    const loadingToast = toast.loading(`Checking ${excelContacts.length} contact(s) from Excel...`);

    try {
      setLoading(true);
      setBulkResults([]);

      const results = [];
      for (let i = 0; i < excelContacts.length; i++) {
        const contact = excelContacts[i];
        try {
          const { data } = await api.post('/wa/contact/check', {
            sessionId: selectedSession,
            number: contact.phone,
          });
          
          results.push({
            number: contact.phone,
            name: contact.name,
            hasWhatsapp: data.hasWhatsapp,
            waId: data.waId,
            message: data.message
          });

          // Update progress every 10 contacts
          if (i % 10 === 0 || i === excelContacts.length - 1) {
            toast.loading(`Checking ${i + 1}/${excelContacts.length}...`, { id: loadingToast });
          }
        } catch (error) {
          results.push({
            number: contact.phone,
            name: contact.name,
            hasWhatsapp: false,
            error: error.response?.data?.error || 'Failed to check'
          });
        }
      }

      setBulkResults(results);
      toast.dismiss(loadingToast);

      const validCount = results.filter(r => r.hasWhatsapp).length;
      const invalidCount = results.filter(r => !r.hasWhatsapp).length;

      toast.success(`Check complete! Valid: ${validCount} | Invalid: ${invalidCount}`, { duration: 8000 });
    } catch (error) {
      console.error('Error checking Excel contacts:', error);
      toast.dismiss(loadingToast);
      toast.error('Failed to check Excel contacts');
    } finally {
      setLoading(false);
    }
  };

  const clearExcelFile = () => {
    setExcelFile(null);
    setExcelContacts([]);
    setBulkResults([]);
  };

  const exportResults = () => {
    if (bulkResults.length === 0) {
      toast.error('No results to export');
      return;
    }

    // Create Excel file from results
    const wsData = [
      ['Name', 'Phone Number', 'WhatsApp Status', 'WhatsApp ID', 'Message']
    ];

    bulkResults.forEach(r => {
      wsData.push([
        r.name || 'N/A',
        r.number,
        r.hasWhatsapp ? 'Valid' : 'Invalid',
        r.waId || 'N/A',
        r.message || r.error || 'N/A'
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `whatsapp_validation_${Date.now()}.xlsx`);

    toast.success('Results exported to Excel!');
  };

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <Phone size={32} className="text-green-600" />
        Contact Verification
      </h2>

      {/* Mode Switcher */}
      <div className="mb-6 flex gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => { setMode('single'); setResult(null); setBulkResults([]); }}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            mode === 'single'
              ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Single Contact
        </button>
        <button
          type="button"
          onClick={() => { setMode('bulk'); setResult(null); setBulkResults([]); }}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            mode === 'bulk'
              ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Bulk Check
        </button>
        <button
          type="button"
          onClick={() => { setMode('excel'); setResult(null); setBulkResults([]); }}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            mode === 'excel'
              ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Excel Upload
        </button>
      </div>

      {/* Session Selection (Common) */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Session *
        </label>
        <select
          value={selectedSession}
          onChange={(e) => setSelectedSession(e.target.value)}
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

      {/* Single Contact Mode */}
      {mode === 'single' && (
        <form onSubmit={checkContact} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number (with country code) *
            </label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g., 919876543210"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
            />
            <p className="text-xs text-gray-500 mt-1">
              💡 Enter without + symbol or @c.us suffix
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || sessions.length === 0}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
          >
            {loading ? (
              <>
                <Loader className="animate-spin" size={24} />
                Checking...
              </>
            ) : (
              <>
                <Search size={24} />
                Check Contact
              </>
            )}
          </button>
        </form>
      )}

      {/* Bulk Check Mode */}
      {mode === 'bulk' && (
        <form onSubmit={checkBulkContacts} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Numbers * (One per line or comma-separated)
            </label>
            <textarea
              value={phoneNumbers}
              onChange={(e) => setPhoneNumbers(e.target.value)}
              placeholder="919876543210&#10;918110924610&#10;919842469533&#10;or comma-separated: 919876543210, 918110924610"
              rows="8"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition resize-none font-mono text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">
              💡 Enter phone numbers with country code, one per line or comma-separated
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || sessions.length === 0}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
          >
            {loading ? (
              <>
                <Loader className="animate-spin" size={24} />
                Checking...
              </>
            ) : (
              <>
                <Search size={24} />
                Check All Contacts
              </>
            )}
          </button>
        </form>
      )}

      {/* Excel Upload Mode */}
      {mode === 'excel' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-200">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <FileSpreadsheet size={24} className="text-green-600" />
              Excel Upload
            </h3>

            {!excelFile ? (
              <label className="block">
                <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                  <Upload size={48} className="mx-auto text-green-600 mb-3" />
                  <p className="text-gray-700 font-medium mb-1">
                    Click to upload Excel file
                  </p>
                  <p className="text-sm text-gray-500">
                    .xlsx or .xls with phone numbers
                  </p>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet size={32} className="text-green-600" />
                    <div>
                      <p className="font-semibold text-gray-800">{excelFile.name}</p>
                      <p className="text-sm text-green-600">
                        ✅ {excelContacts.length} contacts loaded
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearExcelFile}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            )}

            {excelContacts.length > 0 && (
              <button
                type="button"
                onClick={checkExcelContacts}
                disabled={loading || sessions.length === 0}
                className="w-full mt-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg"
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin" size={24} />
                    Checking...
                  </>
                ) : (
                  <>
                    <Search size={24} />
                    Check {excelContacts.length} Contacts
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single Contact Result */}
      {result && mode === 'single' && (
        <div className="mt-8 bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Contact Check Result</h3>
          
          <div className={`p-4 rounded-lg ${result.hasWhatsapp ? 'bg-green-100 border-2 border-green-300' : 'bg-red-100 border-2 border-red-300'}`}>
            <p className="font-semibold text-lg mb-2">
              {result.hasWhatsapp ? '✅ Number is on WhatsApp' : '❌ Number is not on WhatsApp'}
            </p>
            
            <div className="space-y-2 text-sm text-gray-700 mt-3">
              <p>
                <span className="font-medium">Number:</span> {result.number}
              </p>
              <p>
                <span className="font-medium">WhatsApp ID:</span> {result.waId}
              </p>
              <p>
                <span className="font-medium">Status:</span> {result.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Results */}
      {bulkResults.length > 0 && (mode === 'bulk' || mode === 'excel') && (
        <div className="mt-8 bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">
              Verification Results ({bulkResults.length} contacts)
            </h3>
            <button
              onClick={exportResults}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium flex items-center gap-2"
            >
              <Download size={18} />
              Export to Excel
            </button>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200 text-center">
              <p className="text-3xl font-bold text-gray-800">{bulkResults.length}</p>
              <p className="text-sm text-gray-600">Total Checked</p>
            </div>
            <div className="bg-green-100 p-4 rounded-lg border-2 border-green-300 text-center">
              <p className="text-3xl font-bold text-green-600">
                {bulkResults.filter(r => r.hasWhatsapp).length}
              </p>
              <p className="text-sm text-gray-600">On WhatsApp</p>
            </div>
            <div className="bg-red-100 p-4 rounded-lg border-2 border-red-300 text-center">
              <p className="text-3xl font-bold text-red-600">
                {bulkResults.filter(r => !r.hasWhatsapp).length}
              </p>
              <p className="text-sm text-gray-600">Not on WhatsApp</p>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Phone Number</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">WhatsApp ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {bulkResults.map((r, index) => (
                    <tr key={index} className={r.hasWhatsapp ? 'bg-green-50' : 'bg-red-50'}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-800">{r.name || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm font-mono">{r.number}</td>
                      <td className="px-4 py-3 text-sm">
                        {r.hasWhatsapp ? (
                          <span className="px-2 py-1 bg-green-200 text-green-800 rounded-full text-xs font-medium">
                            ✅ Valid
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-red-200 text-red-800 rounded-full text-xs font-medium">
                            ❌ Invalid
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-600">{r.waId || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContactManager;


