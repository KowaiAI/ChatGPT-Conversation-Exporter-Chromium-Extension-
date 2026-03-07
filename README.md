# ChatGPT Conversation Exporter

Export your ChatGPT conversations locally in **Markdown**, **HTML**, or **JSON**.

Fast. Private. Open source.  
No accounts. No servers. No tracking.

---

## Why This Exists

ChatGPT conversations often contain valuable work:
- Code and debugging sessions
- Research and analysis
- Writing drafts and ideas
- Study notes and explanations

This extension lets you **own your conversation history** by exporting it directly from your browser.

---

## Features

### Core
- Export entire ChatGPT conversation history
- Export the current conversation only
- Supported formats: JSON, Markdown, HTML
- Date range filtering for faster exports
- Live progress updates during export
- Smart rate limiting to avoid request blocks

### Privacy
- 100% local processing
- No external servers
- No analytics or tracking
- No API keys required
- Uses your existing ChatGPT session
- Fully open source

---

## Installation

### Chromium Browsers (Edge, Chrome, Brave, Opera, Vivaldi)

1. Download or clone this repository  
   ```bash
   git clone https://github.com/yourus

2. Open your browser’s extensions page:
- Edge: `edge://extensions/`
- Chrome: `chrome://extensions/`

3. Enable **Developer mode**

4. Click **Load unpacked**

5. Select the project folder

The extension will now appear in your toolbar.

### Firefox

See [RELEASE.md](RELEASE.md) for full instructions. In brief:

```bash
npm run build:firefox
```

Then open `about:debugging#/runtime/this-firefox` in Firefox and click **Load Temporary Add-on…**, selecting any file inside `dist/firefox/`.

---

## How to Use

### Export All Conversations

1. Go to https://chatgpt.com and log in  
2. Click the extension icon  
3. Choose an export format:
- **JSON** – full data backup  
- **Markdown** – readable notes  
- **HTML** – formatted browser view  
4. (Optional) Enable date range filtering  
5. Click **Start Export**

Files download automatically to your Downloads folder.

---

### Export Current Conversation

1. Open a ChatGPT conversation  
2. Click the extension icon  
3. Choose a format  
4. Click **Export Current Chat**

---

## Export Formats

- **JSON**  
Best for backups, data analysis, and scripting  

- **Markdown**  
Best for reading, notes, and documentation  

- **HTML**  
Best for viewing, printing, and sharing  

---

## Browser Support

- Microsoft Edge (Chromium)  
- Google Chrome  
- Brave  
- Opera  
- Vivaldi  
- Mozilla Firefox (via the separate Firefox build — see [RELEASE.md](RELEASE.md))  

Safari is not currently supported.

---

## Permissions

This extension requires:

- Access to `chatgpt.com` to read conversations  
- `downloads` to save exported files  
- `storage` to save user preferences  
- `activeTab` to access the current chat  

It does **not** access browsing history, passwords, or other websites.

---

## Privacy & Security

- All data stays on your device  
- No third-party services  
- No telemetry or tracking  
- No data collection of any kind  

See `privacy-policy.md` for full details.

---

## Contributing

Contributions are welcome.

1. Fork the repository  
2. Create a feature branch  
3. Make and test your changes  
4. Submit a pull request  

Suggested areas:

- Firefox support  
- UI improvements  
- Conversation statistics  
- Search across exported data  

---

## License

MIT License.  
Free to use, modify, and distribute.

---

## Disclaimer

This is a third-party open-source project and is not affiliated with or endorsed by OpenAI.  
ChatGPT’s internal APIs may change without notice.

