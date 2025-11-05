# WhatsApp API Frontend Dashboard

A beautiful, modern React dashboard for managing WhatsApp Business API operations.

## 🎨 Features

### ✅ Session Management
- Create and connect multiple WhatsApp sessions
- View session status in real-time
- Disconnect sessions
- Custom session names for easy identification

### 📤 Messaging
- **Single Messages**: Send text messages to individuals or groups
- **Batch Messages**: Send to multiple recipients across multiple sessions
  - Round-robin distribution
  - Customizable delays (15-20 seconds)
  - Progress tracking
- **Group Name Support**: Use group names instead of IDs

### 📸 Media Sharing
- Send images
- Send videos
- Send documents
- Optional captions

### 👥 Group Management
- List all groups
- View group members
- Export member lists to CSV

### 📞 Contact Management
- Check if a number is on WhatsApp
- Get contact information

### 🔔 Webhook Management
- Register webhooks for events:
  - message.received
  - message.delivered
  - message.ack
  - session.update
  - group.member.added
  - group.member.removed
- Test webhooks
- Manage registered webhooks

## 🚀 Quick Start

\`\`\`bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
\`\`\`

## 🌐 Configuration

The frontend runs on port **5174** and connects to the backend at **http://localhost:3000**.

To change the backend URL, edit `src/api/axios.js`.

## 🎯 Usage

1. **Start Backend**: Make sure your backend is running on port 3000
2. **Start Frontend**: Run `npm run dev`
3. **Open Browser**: Navigate to `http://localhost:5174`
4. **Connect Session**: Go to "Sessions" tab and create a new session
5. **Scan QR Code**: Check your backend console for the QR code
6. **Start Messaging**: Once connected, use any feature!

## 🛠️ Tech Stack

- **React 18** - UI Framework
- **Vite** - Build Tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP Client
- **Lucide React** - Icons

## 📦 Project Structure

\`\`\`
frontend/
├── src/
│   ├── api/
│   │   └── axios.js          # API configuration
│   ├── components/
│   │   ├── SessionManager.jsx
│   │   ├── MessageSender.jsx
│   │   ├── BatchMessage.jsx
│   │   ├── MediaSender.jsx
│   │   ├── GroupManager.jsx
│   │   ├── ContactManager.jsx
│   │   └── WebhookManager.jsx
│   ├── App.jsx               # Main app component
│   ├── main.jsx              # Entry point
│   └── index.css             # Global styles
├── package.json
└── vite.config.js
\`\`\`

## 🎨 Features Showcase

### Beautiful UI
- Gradient backgrounds
- Smooth animations
- Responsive design
- Modern glassmorphism effects

### User Experience
- Real-time status updates
- Loading states
- Error handling
- Success notifications
- Progress tracking

## 📝 License

MIT

## 💖 Built With Love

Created using React + Vite + Tailwind CSS
