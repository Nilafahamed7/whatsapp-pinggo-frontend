import { useState, useEffect } from 'react';
import { MessageSquare, Loader, Plus, X, Upload, FileSpreadsheet, Image, Trash2, Users, UserPlus, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import * as XLSX from 'xlsx';

function BatchMessage() {
  const [sessions, setSessions] = useState([]);
  const [selectedSessions, setSelectedSessions] = useState([]);
  const [recipients, setRecipients] = useState(['']);
  const [text, setText] = useState('');
  const [delayMin, setDelayMin] = useState(15);
  const [delayMax, setDelayMax] = useState(20);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  
  // Excel upload states
  const [excelFile, setExcelFile] = useState(null);
  const [excelContacts, setExcelContacts] = useState([]);
  const [excelPreview, setExcelPreview] = useState([]);
  
  // Media upload states (for Excel mode)
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  
  // Multiple media files for batch messaging
  const [batchMediaFiles, setBatchMediaFiles] = useState([]);
  const [batchMediaPreviews, setBatchMediaPreviews] = useState([]);
  
  // Group messaging states
  const [groups, setGroups] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]); // Changed to array for multiple selection
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupMembersPreview, setGroupMembersPreview] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupMediaFile, setGroupMediaFile] = useState(null);
  const [groupMediaPreview, setGroupMediaPreview] = useState(null);
  
  // Group creation states
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupParticipants, setNewGroupParticipants] = useState(['']);
  const [creatingGroup, setCreatingGroup] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/wa/session/all');
      const connectedSessions = data.sessions?.filter((s) => s.status === 'connected') || [];
      setSessions(connectedSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  };

  const addRecipient = () => {
    setRecipients([...recipients, '']);
  };

  const removeRecipient = (index) => {
    setRecipients(recipients.filter((_, i) => i !== index));
  };

  const updateRecipient = (index, value) => {
    const newRecipients = [...recipients];
    newRecipients[index] = value;
    setRecipients(newRecipients);
  };

  const toggleSession = (sessionId) => {
    if (selectedSessions.includes(sessionId)) {
      setSelectedSessions(selectedSessions.filter((id) => id !== sessionId));
    } else {
      setSelectedSessions([...selectedSessions, sessionId]);
    }
  };

  // Handle Excel file upload and parsing
  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setExcelFile(file);

    // Parse Excel file client-side for preview
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Extract contacts
        const contacts = [];
        const preview = [];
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

        // Extract data (skip header row)
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || !Array.isArray(row)) continue;

          const phone = row[phoneColIndex];
          const name = row[nameColIndex];

          if (phone) {
            const cleanedPhone = String(phone).replace(/[\s\-]/g, '');
            if (cleanedPhone && cleanedPhone.length >= 10) {
              contacts.push({
                phone: cleanedPhone,
                name: name || cleanedPhone
              });

              // Add to preview (first 5 only)
              if (preview.length < 5) {
                preview.push({ phone: cleanedPhone, name: name || cleanedPhone });
              }
            }
          }
        }

        setExcelContacts(contacts);
        setExcelPreview(preview);
        toast.success(`Excel loaded: ${contacts.length} contacts found!`);
      } catch (error) {
        console.error('Error parsing Excel:', error);
        toast.error('Failed to parse Excel file');
        setExcelFile(null);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Handle media file upload
  const handleMediaUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setMediaFile(file);

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setMediaPreview(event.target.result);
      };
      reader.readAsDataURL(file);
    } else {
      setMediaPreview(null);
    }

    toast.success(`Media file selected: ${file.name}`);
  };

  // Clear Excel file
  const clearExcelFile = () => {
    setExcelFile(null);
    setExcelContacts([]);
    setExcelPreview([]);
  };

  // Clear media file
  const clearMediaFile = () => {
    setMediaFile(null);
    setMediaPreview(null);
  };

  // Fetch groups for messaging
  const fetchGroupsForMessaging = async () => {
    if (selectedSessions.length === 0) {
      toast.error('Please select at least one session first');
      return;
    }

    const loadingToast = toast.loading('Loading groups...');
    
    try {
      setGroupsLoading(true);
      // Use first selected session to fetch groups
      const { data } = await api.get(`/wa/group/grouplist?sessionId=${selectedSessions[0]}`);
      setGroups(data.groups || []);
      toast.dismiss(loadingToast);
      toast.success(`Loaded ${data.groups?.length || 0} groups`);
    } catch (error) {
      console.error('Error fetching groups:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to fetch groups');
    } finally {
      setGroupsLoading(false);
    }
  };

  // Toggle group selection (multiple)
  const toggleGroupSelection = (groupId) => {
    if (selectedGroups.find(g => g.id === groupId)) {
      // Remove group
      setSelectedGroups(selectedGroups.filter(g => g.id !== groupId));
    } else {
      // Add group
      const group = groups.find(g => g.id === groupId);
      if (group) {
        setSelectedGroups([...selectedGroups, group]);
      }
    }
  };

  // Fetch members from all selected groups
  const fetchMembersFromSelectedGroups = async () => {
    if (selectedGroups.length === 0) {
      toast.error('Please select at least one group first');
      return;
    }

    const loadingToast = toast.loading(`Fetching members from ${selectedGroups.length} group(s)...`);

    try {
      setGroupsLoading(true);
      const allMembers = [];
      const uniquePhones = new Set();

      for (const group of selectedGroups) {
        try {
          const { data } = await api.get(
            `/wa/group/${group.id}/participants?sessionId=${selectedSessions[0]}`
          );

          const members = data.participants || [];
          
          // Add unique members only (by phone number)
          members.forEach(member => {
            if (!uniquePhones.has(member.phoneNumber)) {
              uniquePhones.add(member.phoneNumber);
              allMembers.push({
                ...member,
                groupName: group.name // Track which group they're from
              });
            }
          });
        } catch (error) {
          console.error(`Error fetching members from group ${group.name}:`, error);
          toast.error(`Failed to fetch members from "${group.name}"`);
        }
      }

      setGroupMembers(allMembers);

      // Create preview (first 5 members)
      const preview = allMembers.slice(0, 5).map(m => ({
        name: m.name,
        phone: m.phoneNumber,
        groupName: m.groupName
      }));
      setGroupMembersPreview(preview);

      toast.dismiss(loadingToast);
      toast.success(`Found ${allMembers.length} unique members from ${selectedGroups.length} group(s)`);
    } catch (error) {
      console.error('Error fetching group members:', error);
      toast.dismiss(loadingToast);
      toast.error('Failed to fetch group members');
      setGroupMembers([]);
      setGroupMembersPreview([]);
    } finally {
      setGroupsLoading(false);
    }
  };

  // Clear group selection
  const clearGroupSelection = () => {
    setSelectedGroups([]);
    setGroupMembers([]);
    setGroupMembersPreview([]);
    setGroupMediaFile(null);
    setGroupMediaPreview(null);
  };

  // Handle group media upload
  const handleGroupMediaUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setGroupMediaFile(file);

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setGroupMediaPreview(event.target.result);
      };
      reader.readAsDataURL(file);
    } else {
      setGroupMediaPreview(null);
    }

    toast.success(`Media file selected: ${file.name}`);
  };

  // Clear group media file
  const clearGroupMediaFile = () => {
    setGroupMediaFile(null);
    setGroupMediaPreview(null);
  };

  // Handle multiple media files upload for batch messaging
  const handleBatchMediaUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newFiles = [];
    const newPreviews = [];

    files.forEach(file => {
      newFiles.push(file);

      // Create preview for images only
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          newPreviews.push({
            type: 'image',
            url: event.target.result,
            name: file.name
          });
          setBatchMediaPreviews([...batchMediaPreviews, ...newPreviews]);
        };
        reader.readAsDataURL(file);
      } else {
        newPreviews.push({
          type: file.type.split('/')[0] || 'file',
          name: file.name,
          size: (file.size / 1024 / 1024).toFixed(2) // MB
        });
      }
    });

    setBatchMediaFiles([...batchMediaFiles, ...newFiles]);
    if (newPreviews.length > 0 && !newPreviews.some(p => p.type === 'image')) {
      setBatchMediaPreviews([...batchMediaPreviews, ...newPreviews]);
    }

    toast.success(`${files.length} file(s) selected`);
  };

  // Remove a specific media file
  const removeBatchMediaFile = (index) => {
    const newFiles = batchMediaFiles.filter((_, i) => i !== index);
    const newPreviews = batchMediaPreviews.filter((_, i) => i !== index);
    setBatchMediaFiles(newFiles);
    setBatchMediaPreviews(newPreviews);
    toast.success('File removed');
  };

  // Clear all batch media files
  const clearAllBatchMedia = () => {
    setBatchMediaFiles([]);
    setBatchMediaPreviews([]);
    toast.success('All media files cleared');
  };

  // Add participant field for group creation
  const addParticipantField = () => {
    setNewGroupParticipants([...newGroupParticipants, '']);
  };

  // Remove participant field
  const removeParticipantField = (index) => {
    if (newGroupParticipants.length > 1) {
      const newParticipants = newGroupParticipants.filter((_, i) => i !== index);
      setNewGroupParticipants(newParticipants);
    }
  };

  // Update participant value
  const updateParticipant = (index, value) => {
    const newParticipants = [...newGroupParticipants];
    newParticipants[index] = value;
    setNewGroupParticipants(newParticipants);
  };

  // Create new group
  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    // Filter and clean phone numbers (handle comma-separated values)
    const participants = [];
    
    for (const field of newGroupParticipants) {
      // Check if field contains comma-separated values
      if (field.includes(',')) {
        const numbers = field.split(',').map(n => n.trim()).filter(n => n);
        participants.push(...numbers);
      } else {
        const trimmed = field.trim();
        if (trimmed) {
          participants.push(trimmed);
        }
      }
    }

    // Remove duplicates and filter valid numbers
    const uniqueParticipants = [...new Set(participants)]
      .filter(p => p && p.length >= 10)
      .map(p => {
        // Remove @c.us if present, backend will handle it
        return p.replace('@c.us', '').replace('@s.whatsapp.net', '');
      });

    if (uniqueParticipants.length === 0) {
      toast.error('Please add at least one participant with valid phone number (min 10 digits)');
      return;
    }

    if (selectedSessions.length === 0) {
      toast.error('Please select a session first');
      return;
    }

    const loadingToast = toast.loading(`Creating group with ${uniqueParticipants.length} participant(s)...`);

    try {
      setCreatingGroup(true);
      const { data } = await api.post('/wa/group/create', {
        sessionId: selectedSessions[0],
        subject: newGroupName.trim(),
        participants: uniqueParticipants
      });

      toast.dismiss(loadingToast);
      toast.success(`Group "${newGroupName}" created successfully!`);

      // Reset form
      setNewGroupName('');
      setNewGroupParticipants(['']);
      setShowCreateGroup(false);

      // Refresh groups list
      fetchGroupsForMessaging();
    } catch (error) {
      console.error('Error creating group:', error);
      toast.dismiss(loadingToast);
      toast.error(error.response?.data?.error || 'Failed to create group');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedSessions.length === 0) {
      toast.error('Please select at least one session');
      return;
    }
    if (!text.trim() && batchMediaFiles.length === 0 && !mediaFile && !groupMediaFile) {
      toast.error('Please enter a message or upload media files');
      return;
    }

    // Priority 1: Group messaging mode (multiple groups)
    if (selectedGroups.length > 0 && groupMembers.length > 0) {
      const mediaCount = batchMediaFiles.length > 0 ? batchMediaFiles.length : (groupMediaFile ? 1 : 0);
      const loadingToast = toast.loading(
        mediaCount > 0 
          ? `Sending ${mediaCount} media file(s) to ${groupMembers.length} members from ${selectedGroups.length} group(s)...`
          : `Sending to ${groupMembers.length} members from ${selectedGroups.length} group(s)...`
      );

      try {
        setLoading(true);
        setResults(null);

        const formData = new FormData();
        formData.append('sessionId', selectedSessions[0]); // Use first selected session
        formData.append('groupIds', JSON.stringify(selectedGroups.map(g => g.id))); // Send all group IDs
        formData.append('text', text.trim());
        formData.append('delayMin', delayMin * 1000);
        formData.append('delayMax', delayMax * 1000);
        
        // Use batch media files if available, otherwise use group media file
        if (batchMediaFiles.length > 0) {
          batchMediaFiles.forEach((file) => {
            formData.append('files', file);
          });
        } else if (groupMediaFile) {
          formData.append('media', groupMediaFile);
        }

        const { data } = await api.post('/wa/message/send-batch-to-multiple-groups', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const successCount = data.sent || 0;
        const failCount = data.failed || 0;

        toast.dismiss(loadingToast);
        if (failCount > 0) {
          toast.error(`Batch complete! Success: ${successCount} | Failed: ${failCount}`, { duration: 6000 });
        } else {
          toast.success(`All ${successCount} messages sent successfully!`, { duration: 5000 });
        }

        setResults(data);

        // Clear group selection and media after successful send
        clearGroupSelection();
        clearAllBatchMedia();
      } catch (error) {
        console.error('Error sending batch to group members:', error);
        toast.dismiss(loadingToast);
        toast.error(error.response?.data?.error || 'Failed to send batch to group members');
      } finally {
        setLoading(false);
      }
    } 
    // Priority 2: Excel upload mode
    else if (excelFile && excelContacts.length > 0) {
      // Excel upload mode
      const loadingToast = toast.loading(`Sending to ${excelContacts.length} contacts from Excel...`);

      try {
        setLoading(true);
        setResults(null);

        const formData = new FormData();
        formData.append('excel', excelFile);
        if (mediaFile) {
          formData.append('media', mediaFile);
        }
        formData.append('sessionIds', JSON.stringify(selectedSessions));
        formData.append('text', text.trim());
        formData.append('delayMin', delayMin * 1000);
        formData.append('delayMax', delayMax * 1000);

        const { data } = await api.post('/wa/message/send-batch-excel', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const successCount = data.sent || 0;
        const failCount = data.failed || 0;

        toast.dismiss(loadingToast);
        if (failCount > 0) {
          toast.error(`Batch complete! Success: ${successCount} | Failed: ${failCount}`, { duration: 6000 });
        } else {
          toast.success(`All ${successCount} messages sent successfully!`, { duration: 5000 });
        }

        setResults(data);

        // Clear Excel and media after successful send
        clearExcelFile();
        clearMediaFile();
      } catch (error) {
        console.error('Error sending batch from Excel:', error);
        toast.dismiss(loadingToast);
        toast.error(error.response?.data?.error || 'Failed to send batch from Excel');
      } finally {
        setLoading(false);
      }
    } else {
      // Manual entry mode
      // Clean and validate recipients (split comma-separated values)
      let validRecipients = [];
      for (const r of recipients) {
        const trimmed = r.trim();
        if (!trimmed) continue;
        
        // Check if user entered multiple values separated by comma
        if (trimmed.includes(',')) {
          const split = trimmed.split(',').map(s => s.trim()).filter(s => s);
          validRecipients.push(...split);
        } else {
          validRecipients.push(trimmed);
        }
      }
      
      if (validRecipients.length === 0) {
        toast.error('Please add at least one recipient or upload an Excel file');
        return;
      }

      const loadingToast = toast.loading(`Sending to ${validRecipients.length} recipient(s)...`);

      try {
        setLoading(true);
        setResults(null);

        // Check if media files are uploaded
        if (batchMediaFiles.length > 0) {
          // Use FormData for media upload
          const formData = new FormData();
          formData.append('sessionIds', JSON.stringify(selectedSessions));
          formData.append('to', JSON.stringify(validRecipients));
          formData.append('text', text.trim());
          formData.append('delayMin', delayMin * 1000);
          formData.append('delayMax', delayMax * 1000);
          
          // Append all media files
          batchMediaFiles.forEach((file) => {
            formData.append('files', file);
          });

          const { data } = await api.post('/wa/message/send-batch', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });

          setResults(data);
          const successCount = data.results?.filter(r => r.status === 'sent').length || 0;
          const failCount = data.results?.filter(r => r.status === 'failed').length || 0;
          
          toast.dismiss(loadingToast);
          if (failCount > 0) {
            toast.error(`Batch complete with failures! Success: ${successCount} | Failed: ${failCount}`, { duration: 6000 });
          } else {
            toast.success(`All ${successCount} messages sent successfully!`, { duration: 5000 });
          }

          // Clear media files after successful send
          clearAllBatchMedia();
        } else {
          // No media, send text only
          const { data } = await api.post('/wa/message/send-batch', {
            sessionIds: selectedSessions,
            to: validRecipients,
            text: text.trim(),
            delayMin: delayMin * 1000,
            delayMax: delayMax * 1000,
          });
          setResults(data);
          
          // Count actual successes
          const successCount = data.results?.filter(r => r.status === 'sent').length || 0;
          const failCount = data.results?.filter(r => r.status === 'failed').length || 0;
          
          toast.dismiss(loadingToast);
          if (failCount > 0) {
            toast.error(`Batch complete with failures! Success: ${successCount} | Failed: ${failCount}`, { duration: 6000 });
          } else {
            toast.success(`All ${successCount} messages sent successfully!`, { duration: 5000 });
          }
          
          setResults(data);
        }
      } catch (error) {
        console.error('Error sending batch:', error);
        toast.dismiss(loadingToast);
        toast.error(error.response?.data?.error || 'Failed to send batch messages');
      } finally {
        setLoading(false);
      }
    }
  };

  // Calculate actual recipient count (considering group, Excel, or manual)
  const calculateRecipientCount = () => {
    if (groupMembers.length > 0) {
      return groupMembers.length;
    }
    if (excelContacts.length > 0) {
      return excelContacts.length;
    }
    
    let count = 0;
    for (const r of recipients) {
      const trimmed = r.trim();
      if (!trimmed) continue;
      
      if (trimmed.includes(',')) {
        const split = trimmed.split(',').filter(s => s.trim());
        count += split.length;
      } else {
        count += 1;
      }
    }
    return count;
  };

  const actualRecipientCount = calculateRecipientCount();
  const totalMessages = selectedSessions.length * actualRecipientCount;
  const estimatedTime = totalMessages * ((delayMin + delayMax) / 2);

  return (
    <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-3">
        <MessageSquare size={32} className="text-green-600" />
        Batch Messages 
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Session Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Select Sessions * (Multiple)
          </label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sessions.map((session) => (
              <div
                key={session.sessionId}
                onClick={() => toggleSession(session.sessionId)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-300 ${
                  selectedSessions.includes(session.sessionId)
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSessions.includes(session.sessionId)}
                    onChange={() => {}}
                    className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                  />
                  <div>
                    <p className="font-semibold text-gray-800">
                      {session.sessionName || session.sessionId}
                    </p>
                    <p className="text-xs text-gray-500">
                      {session.phoneNumber ? `+${session.phoneNumber}` : session.userId}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {sessions.length === 0 && (
            <p className="text-sm text-red-500 mt-2">
              ⚠️ No connected sessions available
            </p>
          )}
          <p className="text-sm text-gray-600 mt-2">
            Selected: {selectedSessions.length} session(s)
          </p>
        </div>

        {/* Group Messaging Section */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Users size={24} className="text-green-600" />
            Send to Group Members (Optional) - Select Multiple Groups
          </h3>

          {selectedGroups.length === 0 || groupMembers.length === 0 ? (
            <div className="space-y-4">
              <div className="flex gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={fetchGroupsForMessaging}
                  disabled={groupsLoading || selectedSessions.length === 0}
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {groupsLoading ? (
                    <Loader className="animate-spin" size={20} />
                  ) : (
                    <RefreshCw size={20} />
                  )}
                  Load Groups
                </button>
                
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(!showCreateGroup)}
                  disabled={selectedSessions.length === 0}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <UserPlus size={20} />
                  {showCreateGroup ? 'Cancel' : 'Create Group'}
                </button>
              </div>

              {/* Group Creation Form */}
              {showCreateGroup && (
                <div className="bg-white p-6 rounded-xl border-2 border-purple-200">
                  <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <UserPlus size={20} className="text-purple-600" />
                    Create New Group
                  </h4>

                  <div className="space-y-4">
                    {/* Group Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Group Name *
                      </label>
                      <input
                        type="text"
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="Enter group name..."
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                      />
                    </div>

                    {/* Participants */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Participants * (Phone Numbers with Country Code)
                      </label>
                      <div className="space-y-2">
                        {newGroupParticipants.map((participant, index) => (
                          <div key={index} className="flex gap-2">
                            <input
                              type="text"
                              value={participant}
                              onChange={(e) => updateParticipant(index, e.target.value)}
                              placeholder="e.g., 919876543210 or comma-separated: 919876543210, 918110924610"
                              className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                            />
                            {newGroupParticipants.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeParticipantField(index)}
                                className="px-4 py-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                              >
                                <X size={20} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={addParticipantField}
                        className="mt-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition font-medium flex items-center gap-2"
                      >
                        <Plus size={16} />
                        Add Participant
                      </button>
                      <p className="text-xs text-gray-500 mt-2">
                        💡 Include country code (e.g., 91 for India, 1 for USA). Supports comma-separated values!
                      </p>
                    </div>

                    {/* Create Button */}
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={handleCreateGroup}
                        disabled={creatingGroup}
                        className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {creatingGroup ? (
                          <>
                            <Loader className="animate-spin" size={20} />
                            Creating...
                          </>
                        ) : (
                          <>
                            <UserPlus size={20} />
                            Create Group
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Multiple Group Selection with Checkboxes */}
              {groups.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Select Groups (Multiple) - {selectedGroups.length} selected
                  </label>
                  <div className="grid md:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 bg-white rounded-lg border border-gray-200">
                    {groups.map((group) => (
                      <div
                        key={group.id}
                        onClick={() => toggleGroupSelection(group.id)}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-300 ${
                          selectedGroups.find(g => g.id === group.id)
                            ? 'border-green-600 bg-green-50'
                            : 'border-gray-200 hover:border-green-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={!!selectedGroups.find(g => g.id === group.id)}
                            onChange={() => {}}
                            className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 truncate">
                              {group.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {group.participants?.length || 0} members
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {selectedGroups.length > 0 && (
                    <button
                      type="button"
                      onClick={fetchMembersFromSelectedGroups}
                      disabled={groupsLoading}
                      className="mt-3 w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {groupsLoading ? (
                        <>
                          <Loader className="animate-spin" size={20} />
                          Fetching Members...
                        </>
                      ) : (
                        <>
                          <Users size={20} />
                          Fetch Members from {selectedGroups.length} Group(s)
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <p className="text-xs text-gray-600">
                💡 Select multiple groups and click "Fetch Members" to send private messages to all unique members
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Users size={32} className="text-green-600" />
                    <div>
                      <p className="font-semibold text-gray-800">
                        {selectedGroups.length} Group(s) Selected
                      </p>
                      <p className="text-sm text-green-600">
                        ✅ {groupMembers.length} unique members loaded
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearGroupSelection}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>

                {/* Selected Groups List */}
                <div className="mb-3 border-t border-gray-200 pt-3">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Selected Groups:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedGroups.map((group) => (
                      <div
                        key={group.id}
                        className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2"
                      >
                        <span>{group.name}</span>
                        <span className="text-xs text-green-600">
                          ({group.participants?.length || 0})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {groupMembersPreview.length > 0 && (
                  <div className="mt-3 border-t border-gray-200 pt-3">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Preview (first 5 unique members):
                    </p>
                    <div className="space-y-1">
                      {groupMembersPreview.map((member, idx) => (
                        <div
                          key={idx}
                          className="text-sm bg-gray-50 px-3 py-2 rounded"
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-medium">{member.name}</span>
                            <span className="text-gray-600">{member.phone}</span>
                          </div>
                          {member.groupName && (
                            <div className="text-xs text-gray-500 mt-1">
                              From: {member.groupName}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    {groupMembers.length > 5 && (
                      <p className="text-xs text-gray-500 mt-2">
                        ... and {groupMembers.length - 5} more unique members
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Group Media Upload */}
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Image size={20} className="text-green-600" />
                  Attach Media (Optional)
                </h4>

                {!groupMediaFile ? (
                  <label className="block">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                      <Upload size={32} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-600 text-sm">
                        Upload image or video (optional)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleGroupMediaUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="space-y-3">
                    {groupMediaPreview && (
                      <img
                        src={groupMediaPreview}
                        alt="Media preview"
                        className="w-full max-h-48 object-contain rounded-lg border border-gray-200"
                      />
                    )}
                    <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Image size={20} className="text-green-600" />
                        <span className="text-sm font-medium text-gray-800">
                          {groupMediaFile.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={clearGroupMediaFile}
                        className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Excel Upload Section */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FileSpreadsheet size={24} className="text-green-600" />
            Excel Upload (Optional)
          </h3>

          {!excelFile ? (
            <div>
              <label className="block">
                <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                  <Upload size={48} className="mx-auto text-green-600 mb-3" />
                  <p className="text-gray-700 font-medium mb-1">
                    Click to upload Excel file
                  </p>
                  <p className="text-sm text-gray-500">
                    .xlsx or .xls with phone numbers in column A or "Phone" column
                  </p>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-gray-600 mt-3">
                💡 Excel format: Column A = Phone Number, Column B = Name (optional)
              </p>
            </div>
          ) : (
            <div className="space-y-4">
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

                {excelPreview.length > 0 && (
                  <div className="mt-3 border-t border-gray-200 pt-3">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Preview (first 5):
                    </p>
                    <div className="space-y-1">
                      {excelPreview.map((contact, idx) => (
                        <div
                          key={idx}
                          className="text-sm bg-gray-50 px-3 py-2 rounded flex justify-between"
                        >
                          <span className="font-medium">{contact.name}</span>
                          <span className="text-gray-600">{contact.phone}</span>
                        </div>
                      ))}
                    </div>
                    {excelContacts.length > 5 && (
                      <p className="text-xs text-gray-500 mt-2">
                        ... and {excelContacts.length - 5} more contacts
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Media Upload (only shown when Excel is uploaded) */}
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Image size={20} className="text-green-600" />
                  Attach Media (Optional)
                </h4>

                {!mediaFile ? (
                  <label className="block">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                      <Upload size={32} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-600 text-sm">
                        Upload image or video (optional)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleMediaUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="space-y-3">
                    {mediaPreview && (
                      <img
                        src={mediaPreview}
                        alt="Media preview"
                        className="w-full max-h-48 object-contain rounded-lg border border-gray-200"
                      />
                    )}
                    <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Image size={20} className="text-green-600" />
                        <span className="text-sm font-medium text-gray-800">
                          {mediaFile.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={clearMediaFile}
                        className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Recipients */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Manual Recipients {
              selectedGroups.length > 0 ? `(Optional - Using ${selectedGroups.length} Group(s))` : 
              excelFile ? '(Optional - Using Excel)' : 
              '* (Phone Numbers or Group Names/IDs)'
            }
          </label>
          <div className="space-y-2">
            {recipients.map((recipient, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => updateRecipient(index, e.target.value)}
                  placeholder="e.g., Marketing Team, 919876543210, 120363419020267448@g.us"
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition"
                />
                {recipients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRecipient(index)}
                    className="px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            💡 You can enter multiple numbers separated by commas in one field, or click "+ Add Recipient" for more fields
          </p>
          <button
            type="button"
            onClick={addRecipient}
            className="mt-3 flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition"
          >
            <Plus size={20} />
            Add Recipient
          </button>
        </div>

        {/* Message Text */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Message Text {batchMediaFiles.length > 0 ? '(Optional - Becomes Caption)' : '*'}
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={batchMediaFiles.length > 0 ? "Optional: Add caption for media files..." : "Type your message here..."}
            rows="5"
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition resize-none"
          />
        </div>

        {/* Multiple Media Files Upload */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Image size={24} className="text-green-600" />
            Attach Media Files (Optional)
          </h3>

          <div className="space-y-4">
            {/* Upload Button */}
            <label className="block">
              <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center hover:border-green-500 hover:bg-green-50 transition cursor-pointer">
                <Upload size={48} className="mx-auto text-green-600 mb-3" />
                <p className="text-gray-700 font-medium mb-1">
                  Click to upload media files
                </p>
                <p className="text-sm text-gray-500">
                  Images, Videos, Documents, Audio - All formats supported
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Select multiple files at once or add one by one
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                onChange={handleBatchMediaUpload}
                className="hidden"
              />
            </label>

            {/* Uploaded Files Display */}
            {batchMediaFiles.length > 0 && (
              <div className="bg-white p-4 rounded-lg border border-green-300">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-800">
                    {batchMediaFiles.length} file(s) selected
                  </h4>
                  <button
                    type="button"
                    onClick={clearAllBatchMedia}
                    className="px-3 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition text-sm font-medium"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {batchMediaFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {file.type.startsWith('image/') && (
                          <Image size={20} className="text-green-600 flex-shrink-0" />
                        )}
                        {file.type.startsWith('video/') && (
                          <FileSpreadsheet size={20} className="text-green-600 flex-shrink-0" />
                        )}
                        {file.type.startsWith('audio/') && (
                          <FileSpreadsheet size={20} className="text-green-600 flex-shrink-0" />
                        )}
                        {!file.type.startsWith('image/') && !file.type.startsWith('video/') && !file.type.startsWith('audio/') && (
                          <FileSpreadsheet size={20} className="text-green-600 flex-shrink-0" />
                        )}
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
                        onClick={() => removeBatchMediaFile(index)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition flex-shrink-0"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-gray-500 mt-3">
                  💡 All files will be sent to each recipient
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Delay Settings */}
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-3">Delay Settings</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Delay (seconds)
              </label>
              <input
                type="number"
                value={delayMin}
                onChange={(e) => setDelayMin(Number(e.target.value))}
                min="5"
                max="60"
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Delay (seconds)
              </label>
              <input
                type="number"
                value={delayMax}
                onChange={(e) => setDelayMax(Number(e.target.value))}
                min="5"
                max="60"
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-3">
            ⏱️ Estimated time: ~{Math.floor(estimatedTime / 60)} minutes {Math.floor(estimatedTime % 60)} seconds for {totalMessages} message(s)
            <br />
            <span className="text-xs">
              ({selectedSessions.length} session(s) × {actualRecipientCount} recipient(s) with {delayMin}-{delayMax}s delay each)
            </span>
          </p>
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
              Sending Batch...
            </>
          ) : (
            <>
              <MessageSquare size={24} />
              Send Batch Messages
            </>
          )}
        </button>
      </form>

      {/* Results */}
      {results && (
        <div className="mt-8 bg-gray-50 p-6 rounded-xl">
          <h3 className="text-xl font-bold text-gray-800 mb-4">
            Batch Results ({results.total} total)
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {results.results.map((result, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg ${
                  result.status === 'sent'
                    ? 'bg-green-100 border border-green-300'
                    : 'bg-red-100 border border-red-300'
                }`}
              >
                <p className="font-medium">
                  {result.status === 'sent' ? '✅' : '❌'}{' '}
                  {result.groupName || result.originalRecipient || result.to}
                </p>
                <p className="text-sm text-gray-600">
                  Session: {result.sessionId}
                  {result.messageId && ` | Message ID: ${result.messageId}`}
                  {result.error && ` | Error: ${result.error}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BatchMessage;


