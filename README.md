# ChatGPT History Exporter - Edge Extension

A powerful Microsoft Edge browser extension that allows you to download your entire ChatGPT conversation history with complete metadata, images, code blocks, and file attachments.

## Features

✅ **Complete Export** - Download all conversations or just the current one  
📊 **Multiple Formats** - Export as JSON, Markdown, or HTML  
🖼️ **Media Preservation** - Saves images and media content  
📁 **File Downloads** - Captures uploaded documents and attachments  
💻 **Code Blocks** - Extracts code with syntax highlighting info  
⏱️ **Full Metadata** - Preserves timestamps, message authors, and conversation details  
📈 **Progress Tracking** - Real-time progress updates and statistics  
🎨 **Beautiful UI** - Modern, intuitive interface

## Installation

### Method 1: Developer Mode (Recommended)

1. **Download the Extension**
   - Download or clone this repository to your local machine
   - Extract the files to a folder (e.g., `chatgpt-history-exporter`)

2. **Create Icon Files** (Required)
   - Create a folder named `icons` inside the extension folder
   - Create three PNG icon files:
     - `icon16.png` (16x16 pixels)
     - `icon48.png` (48x48 pixels)
     - `icon128.png` (128x128 pixels)
   - You can use any icon design (simple colored square, ChatGPT logo style, etc.)
   - Or download free icons from sites like IconFinder or FlatIcon

3. **Load in Edge**
   - Open Microsoft Edge
   - Navigate to `edge://extensions/`
   - Enable **Developer mode** (toggle in the left sidebar)
   - Click **Load unpacked**
   - Select the `chatgpt-history-exporter` folder
   - The extension should now appear in your extensions list

4. **Pin the Extension** (Optional)
   - Click the Extensions icon (puzzle piece) in Edge toolbar
   - Find "ChatGPT History Exporter"
   - Click the pin icon to keep it visible in your toolbar

## Usage

### Export All Conversations

1. Navigate to [ChatGPT](https://chatgpt.com) and log in
2. Click the ChatGPT History Exporter extension icon
3. Select your export options:
   - **Format**: Choose JSON, Markdown, HTML, or All Formats
   - **Include images and media**: Download embedded images
   - **Download attached files**: Save uploaded documents
   - **Extract code blocks**: Capture code with syntax info
   - **Include full metadata**: Save timestamps and details
4. Click **🚀 Start Export**
5. Wait for the export to complete (progress bar will show status)
6. Files will automatically download to your Downloads folder

### Export Current Conversation Only

1. Open any ChatGPT conversation
2. Click the extension icon
3. Select your export options
4. Click **📄 Export Current Chat Only**
5. The current conversation will download immediately

## Export Formats

### JSON Format
- Complete data structure with all metadata
- Machine-readable format
- Ideal for: Data analysis, backups, programmatic access
- File: `chatgpt-history-[timestamp].json`

### Markdown Format
- Clean, readable text format
- Preserves conversation structure
- Ideal for: Documentation, note-taking, publishing
- File: `chatgpt-history-[timestamp].md`

### HTML Format
- Beautifully formatted web page
- Color-coded messages (user vs assistant)
- Ideal for: Viewing in browser, printing, sharing
- File: `chatgpt-history-[timestamp].html`

## Data Structure

### JSON Export Structure

```json
{
  "exportedAt": "2025-12-27T10:30:00.000Z",
  "totalConversations": 150,
  "conversations": [
    {
      "id": "conv-abc123",
      "title": "Python Programming Help",
      "createTime": 1703001234.567,
      "updateTime": 1703005678.901,
      "modelSlug": "gpt-4",
      "messages": [
        {
          "id": "msg-xyz789",
          "author": { "role": "user" },
          "createTime": 1703001234.567,
          "content": {
            "type": "text",
            "text": "How do I create a list in Python?",
            "images": [],
            "files": []
          }
        },
        {
          "id": "msg-def456",
          "author": { "role": "assistant" },
          "createTime": 1703001240.123,
          "content": {
            "type": "text",
            "text": "Here's how to create a list...",
            "images": [],
            "files": []
          }
        }
      ]
    }
  ],
  "metadata": {
    "includeImages": true,
    "includeFiles": true,
    "includeMetadata": true
  }
}
```

## API Details

The extension uses ChatGPT's backend API endpoints:

- **Conversation List**: `GET /backend-api/conversations`
- **Conversation Details**: `GET /backend-api/conversation/{id}`

Authentication is handled automatically using your existing ChatGPT session.

## Troubleshooting

### "Please navigate to chatgpt.com first"
- Make sure you're on a ChatGPT page before clicking export
- Valid URLs: `chatgpt.com/*` or `chat.openai.com/*`

### "Error: Cannot read access token"
- Make sure you're logged into ChatGPT
- Try refreshing the ChatGPT page
- Clear browser cache and log in again

### Export takes a long time
- This is normal for large conversation histories (100+ chats)
- The extension adds delays between requests to avoid rate limiting
- Leave the tab open until export completes

### Downloaded files are empty
- Check that you're logged into ChatGPT
- Verify the extension has proper permissions
- Try exporting current conversation first as a test

### Images not downloading
- Some images may be temporary or expired
- Check "Include images and media" option is enabled
- Images from old conversations may no longer be available

## Privacy & Security

- **Local Processing**: All data processing happens locally in your browser
- **No External Servers**: Your data is never sent to third-party servers
- **Direct Download**: Files go directly to your Downloads folder
- **Secure**: Uses your existing ChatGPT authentication
- **Open Source**: All code is visible and auditable

## Permissions Explained

The extension requires these permissions:

- `storage` - Save your export preferences
- `downloads` - Download exported files
- `activeTab` - Access the current ChatGPT tab
- `scripting` - Inject content script into ChatGPT pages
- `host_permissions` (chatgpt.com) - Access ChatGPT API endpoints

## Technical Details

### Architecture

- **Manifest V3** - Latest Chrome extension standard
- **Service Worker** - Background processing
- **Content Script** - Page interaction and data extraction
- **Popup UI** - User interface and controls

### Browser Compatibility

- ✅ Microsoft Edge (Chromium)
- ✅ Google Chrome
- ✅ Brave
- ✅ Opera
- ✅ Vivaldi
- ⚠️ Firefox (requires manifest modifications)

### File Structure

```
chatgpt-history-exporter/
├── manifest.json         # Extension configuration
├── popup.html           # Extension popup interface
├── popup.js            # Popup logic
├── content.js          # ChatGPT page interaction
├── background.js       # Background service worker
├── icons/              # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md           # This file
```

## Development

### Building from Source

1. Clone the repository
2. No build process required - this is vanilla JavaScript
3. Load as unpacked extension in Edge

### Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Reporting Issues

If you encounter bugs or have feature requests:

1. Check existing issues first
2. Provide detailed reproduction steps
3. Include browser version and extension version
4. Attach error logs from the console if applicable

## Limitations

- **Rate Limiting**: ChatGPT may rate-limit requests for very large exports
- **Session Required**: Must be logged into ChatGPT
- **API Changes**: ChatGPT's internal API may change without notice
- **File Availability**: Old attachments may no longer be accessible
- **Image Expiry**: Some image links may expire over time

## FAQ

**Q: Is this official OpenAI software?**  
A: No, this is a third-party open-source extension.

**Q: Will this affect my ChatGPT account?**  
A: No, it only reads data using standard API calls.

**Q: Can I schedule automatic backups?**  
A: Not currently - exports must be initiated manually.

**Q: What happens if the export fails midway?**  
A: You can restart the export. Already downloaded conversations won't be lost.

**Q: Can I import conversations back into ChatGPT?**  
A: No, ChatGPT doesn't support importing conversations.

**Q: Does this work with ChatGPT Plus/Teams/Enterprise?**  
A: Yes, it works with all ChatGPT account types.

## Version History

### v1.0.0 (Current)
- Initial release
- Full conversation export
- Multiple format support (JSON, Markdown, HTML)
- Image and file handling
- Progress tracking
- Metadata preservation

## License

MIT License - Feel free to use, modify, and distribute.

## Support

For help and support:
- Check the Troubleshooting section above
- Review closed issues on GitHub
- Open a new issue with details

## Disclaimer

This extension is provided "as is" without warranty. Use at your own risk. Always verify critical data after export. This is not an official OpenAI product.

---

**Made for ChatGPT users who value their conversation history** 💬
