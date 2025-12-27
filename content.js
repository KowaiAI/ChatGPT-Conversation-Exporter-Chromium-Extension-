// Content script for ChatGPT History Exporter
// This script runs on chatgpt.com pages and extracts conversation data

(function() {
    'use strict';
    
    // Configuration
    const CONFIG = {
        API_BASE: 'https://chatgpt.com/backend-api',
        BATCH_SIZE: 5, // Process conversations in batches
        DELAY_BETWEEN_REQUESTS: 500 // ms delay to avoid rate limiting
    };
    
    // Utility function to wait
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    // Get access token from the page
    function getAccessToken() {
        try {
            // Try to get from session storage or local storage
            const sessionData = sessionStorage.getItem('accessToken') || 
                               localStorage.getItem('accessToken');
            
            if (sessionData) {
                return sessionData;
            }
            
            // Alternative: try to get from cookies or fetch from session endpoint
            return fetch('https://chatgpt.com/api/auth/session')
                .then(r => r.json())
                .then(data => data.accessToken)
                .catch(() => null);
                
        } catch (error) {
            console.error('Error getting access token:', error);
            return null;
        }
    }
    
    // Fetch conversation list
    async function fetchConversations(offset = 0, limit = 100) {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/conversations?offset=${offset}&limit=${limit}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${await getAccessToken()}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error fetching conversations:', error);
            throw error;
        }
    }
    
    // Fetch a single conversation by ID
    async function fetchConversation(conversationId) {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/conversation/${conversationId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${await getAccessToken()}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error(`Error fetching conversation ${conversationId}:`, error);
            return null;
        }
    }
    
    // Extract current conversation from DOM
    function extractCurrentConversation() {
        const messages = [];
        const messageElements = document.querySelectorAll('[data-message-id], [data-testid^="conversation-turn"]');
        
        messageElements.forEach((el, index) => {
            const messageId = el.getAttribute('data-message-id') || `msg-${index}`;
            const author = el.querySelector('[data-message-author-role]')?.getAttribute('data-message-author-role') || 
                          (el.textContent.includes('You said:') ? 'user' : 'assistant');
            
            const contentEl = el.querySelector('.whitespace-pre-wrap, [class*="markdown"], [class*="prose"]') || el;
            const text = contentEl.textContent.trim();
            
            // Extract images
            const images = Array.from(el.querySelectorAll('img')).map(img => ({
                src: img.src,
                alt: img.alt,
                width: img.width,
                height: img.height
            }));
            
            // Extract code blocks
            const codeBlocks = Array.from(el.querySelectorAll('pre code, .code-block')).map(code => ({
                language: code.className.match(/language-(\w+)/)?.[1] || 'plaintext',
                code: code.textContent
            }));
            
            messages.push({
                id: messageId,
                author: { role: author },
                content: { text },
                images,
                codeBlocks,
                timestamp: Date.now() // Approximate timestamp
            });
        });
        
        // Get conversation title
        const title = document.querySelector('h1, [class*="title"]')?.textContent || 
                     document.title.replace(' - ChatGPT', '');
        
        return {
            title,
            messages,
            extractedAt: new Date().toISOString(),
            url: window.location.href
        };
    }
    
    // Parse conversation data from API response
    function parseConversation(data) {
        const messages = [];
        
        if (!data || !data.mapping) {
            return null;
        }
        
        // Build message tree from mapping
        const messageMap = new Map();
        
        for (const [id, node] of Object.entries(data.mapping)) {
            if (node.message) {
                const msg = node.message;
                const content = msg.content;
                
                let textContent = '';
                let images = [];
                let files = [];
                
                // Extract text content
                if (content && content.parts) {
                    content.parts.forEach(part => {
                        if (typeof part === 'string') {
                            textContent += part;
                        } else if (part && typeof part === 'object') {
                            // Handle image parts
                            if (part.asset_pointer || part.file_id) {
                                images.push({
                                    assetPointer: part.asset_pointer,
                                    fileId: part.file_id,
                                    width: part.width,
                                    height: part.height
                                });
                            }
                        }
                    });
                }
                
                // Extract attachments
                if (msg.metadata && msg.metadata.attachments) {
                    files = msg.metadata.attachments.map(att => ({
                        id: att.id,
                        name: att.name,
                        fileType: att.mime_type,
                        size: att.size
                    }));
                }
                
                messageMap.set(id, {
                    id: msg.id,
                    author: msg.author,
                    createTime: msg.create_time,
                    updateTime: msg.update_time,
                    content: {
                        type: content?.content_type || 'text',
                        text: textContent,
                        images,
                        files
                    },
                    metadata: msg.metadata,
                    recipient: msg.recipient
                });
            }
        }
        
        // Order messages chronologically
        const orderedMessages = Array.from(messageMap.values())
            .filter(m => m.author && m.author.role !== 'system')
            .sort((a, b) => (a.createTime || 0) - (b.createTime || 0));
        
        return {
            id: data.id,
            title: data.title,
            createTime: data.create_time,
            updateTime: data.update_time,
            messages: orderedMessages,
            modelSlug: data.current_node ? 
                      data.mapping[data.current_node]?.message?.metadata?.model_slug : 
                      null
        };
    }
    
    // Download image as blob
    async function downloadImage(url) {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            return blob;
        } catch (error) {
            console.error('Error downloading image:', error);
            return null;
        }
    }
    
    // Export to JSON format
    function exportToJSON(conversations, options) {
        const exportData = {
            exportedAt: new Date().toISOString(),
            totalConversations: conversations.length,
            conversations: conversations,
            metadata: {
                includeImages: options.includeImages,
                includeFiles: options.includeFiles,
                includeMetadata: options.includeMetadata
            }
        };
        
        const jsonString = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        
        return {
            blob,
            filename: `chatgpt-history-${Date.now()}.json`
        };
    }
    
    // Export to Markdown format
    function exportToMarkdown(conversations, options) {
        let markdown = `# ChatGPT Conversation History\n\n`;
        markdown += `**Exported:** ${new Date().toLocaleString()}\n`;
        markdown += `**Total Conversations:** ${conversations.length}\n\n`;
        markdown += `---\n\n`;
        
        conversations.forEach((conv, idx) => {
            markdown += `## ${idx + 1}. ${conv.title || 'Untitled Conversation'}\n\n`;
            
            if (options.includeMetadata) {
                markdown += `- **ID:** ${conv.id}\n`;
                markdown += `- **Created:** ${new Date(conv.createTime * 1000).toLocaleString()}\n`;
                if (conv.modelSlug) {
                    markdown += `- **Model:** ${conv.modelSlug}\n`;
                }
                markdown += `\n`;
            }
            
            conv.messages.forEach((msg, msgIdx) => {
                const author = msg.author.role === 'user' ? '**You:**' : '**ChatGPT:**';
                markdown += `### ${author}\n\n`;
                markdown += `${msg.content.text}\n\n`;
                
                if (options.includeImages && msg.content.images.length > 0) {
                    markdown += `*[Contains ${msg.content.images.length} image(s)]*\n\n`;
                }
                
                if (options.includeMetadata) {
                    markdown += `<sub>*${new Date(msg.createTime * 1000).toLocaleString()}*</sub>\n\n`;
                }
            });
            
            markdown += `---\n\n`;
        });
        
        const blob = new Blob([markdown], { type: 'text/markdown' });
        
        return {
            blob,
            filename: `chatgpt-history-${Date.now()}.md`
        };
    }
    
    // Export to HTML format
    function exportToHTML(conversations, options) {
        let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ChatGPT Conversation History</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
            color: #333;
        }
        h1 { color: #10a37f; }
        .conversation {
            background: white;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 30px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .conversation-title {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 15px;
            color: #333;
        }
        .metadata {
            color: #666;
            font-size: 14px;
            margin-bottom: 20px;
            padding: 10px;
            background: #f8f8f8;
            border-radius: 5px;
        }
        .message {
            margin-bottom: 20px;
            padding: 15px;
            border-radius: 8px;
        }
        .message.user {
            background: #e3f2fd;
            border-left: 4px solid #2196f3;
        }
        .message.assistant {
            background: #f1f8f4;
            border-left: 4px solid #10a37f;
        }
        .message-author {
            font-weight: 600;
            margin-bottom: 8px;
        }
        .message-content {
            line-height: 1.6;
            white-space: pre-wrap;
        }
        .message-time {
            font-size: 12px;
            color: #666;
            margin-top: 8px;
        }
        code {
            background: #f4f4f4;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
        }
        pre {
            background: #2d2d2d;
            color: #f8f8f2;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
        }
    </style>
</head>
<body>
    <h1>📚 ChatGPT Conversation History</h1>
    <p><strong>Exported:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Total Conversations:</strong> ${conversations.length}</p>
    <hr>
`;
        
        conversations.forEach((conv, idx) => {
            html += `<div class="conversation">`;
            html += `<div class="conversation-title">${idx + 1}. ${conv.title || 'Untitled'}</div>`;
            
            if (options.includeMetadata) {
                html += `<div class="metadata">`;
                html += `<strong>ID:</strong> ${conv.id}<br>`;
                html += `<strong>Created:</strong> ${new Date(conv.createTime * 1000).toLocaleString()}<br>`;
                if (conv.modelSlug) {
                    html += `<strong>Model:</strong> ${conv.modelSlug}<br>`;
                }
                html += `</div>`;
            }
            
            conv.messages.forEach(msg => {
                const role = msg.author.role;
                html += `<div class="message ${role}">`;
                html += `<div class="message-author">${role === 'user' ? 'You' : 'ChatGPT'}</div>`;
                html += `<div class="message-content">${escapeHtml(msg.content.text)}</div>`;
                
                if (options.includeImages && msg.content.images.length > 0) {
                    html += `<p><em>[Contains ${msg.content.images.length} image(s)]</em></p>`;
                }
                
                if (options.includeMetadata && msg.createTime) {
                    html += `<div class="message-time">${new Date(msg.createTime * 1000).toLocaleString()}</div>`;
                }
                
                html += `</div>`;
            });
            
            html += `</div>`;
        });
        
        html += `</body></html>`;
        
        const blob = new Blob([html], { type: 'text/html' });
        
        return {
            blob,
            filename: `chatgpt-history-${Date.now()}.html`
        };
    }
    
    // Escape HTML special characters
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Main export function
    async function exportAllConversations(options) {
        try {
            // Send initial status
            chrome.runtime.sendMessage({
                action: 'updateStatus',
                text: 'Fetching conversation list...'
            });
            
            // Fetch all conversation IDs
            let allConversations = [];
            let offset = 0;
            let hasMore = true;
            
            while (hasMore) {
                const batch = await fetchConversations(offset, 100);
                
                if (batch && batch.items) {
                    allConversations = allConversations.concat(batch.items);
                    offset += batch.items.length;
                    hasMore = batch.items.length === 100;
                    
                    chrome.runtime.sendMessage({
                        action: 'updateStatus',
                        text: `Found ${allConversations.length} conversations...`
                    });
                } else {
                    hasMore = false;
                }
                
                await sleep(CONFIG.DELAY_BETWEEN_REQUESTS);
            }
            
            chrome.runtime.sendMessage({
                action: 'updateStatus',
                text: `Downloading ${allConversations.length} conversations...`
            });
            
            // Fetch full conversation data
            const conversations = [];
            let totalMessages = 0;
            let totalImages = 0;
            let totalFiles = 0;
            
            for (let i = 0; i < allConversations.length; i++) {
                const conv = allConversations[i];
                
                chrome.runtime.sendMessage({
                    action: 'updateProgress',
                    percent: Math.floor((i / allConversations.length) * 90)
                });
                
                chrome.runtime.sendMessage({
                    action: 'updateStatus',
                    text: `Processing ${i + 1}/${allConversations.length}: ${conv.title}`
                });
                
                const fullConv = await fetchConversation(conv.id);
                
                if (fullConv) {
                    const parsed = parseConversation(fullConv);
                    
                    if (parsed) {
                        conversations.push(parsed);
                        totalMessages += parsed.messages.length;
                        
                        parsed.messages.forEach(msg => {
                            if (msg.content.images) totalImages += msg.content.images.length;
                            if (msg.content.files) totalFiles += msg.content.files.length;
                        });
                    }
                }
                
                await sleep(CONFIG.DELAY_BETWEEN_REQUESTS);
            }
            
            // Update statistics
            chrome.runtime.sendMessage({
                action: 'updateStats',
                stats: {
                    conversations: conversations.length,
                    messages: totalMessages,
                    images: totalImages,
                    files: totalFiles
                }
            });
            
            // Export based on selected format
            chrome.runtime.sendMessage({
                action: 'updateStatus',
                text: 'Generating export files...'
            });
            
            const formats = options.format === 'all' ? ['json', 'markdown', 'html'] : [options.format];
            
            for (const format of formats) {
                let exportData;
                
                switch (format) {
                    case 'json':
                        exportData = exportToJSON(conversations, options);
                        break;
                    case 'markdown':
                        exportData = exportToMarkdown(conversations, options);
                        break;
                    case 'html':
                        exportData = exportToHTML(conversations, options);
                        break;
                }
                
                if (exportData) {
                    const url = URL.createObjectURL(exportData.blob);
                    
                    chrome.runtime.sendMessage({
                        action: 'download',
                        url: url,
                        filename: exportData.filename
                    });
                }
            }
            
            chrome.runtime.sendMessage({
                action: 'updateProgress',
                percent: 100
            });
            
            chrome.runtime.sendMessage({
                action: 'exportComplete'
            });
            
        } catch (error) {
            console.error('Export error:', error);
            chrome.runtime.sendMessage({
                action: 'exportError',
                error: error.message
            });
        }
    }
    
    // Export current conversation only
    async function exportCurrentConversation(options) {
        try {
            const conversation = extractCurrentConversation();
            
            if (!conversation || !conversation.messages.length) {
                throw new Error('No conversation found on this page');
            }
            
            const formats = options.format === 'all' ? ['json', 'markdown', 'html'] : [options.format];
            
            for (const format of formats) {
                let exportData;
                const convArray = [{
                    id: 'current',
                    title: conversation.title,
                    createTime: Date.now() / 1000,
                    messages: conversation.messages.map((msg, idx) => ({
                        id: msg.id,
                        author: { role: msg.author.role },
                        createTime: msg.timestamp / 1000,
                        content: {
                            type: 'text',
                            text: msg.content.text,
                            images: msg.images || [],
                            files: []
                        }
                    }))
                }];
                
                switch (format) {
                    case 'json':
                        exportData = exportToJSON(convArray, options);
                        break;
                    case 'markdown':
                        exportData = exportToMarkdown(convArray, options);
                        break;
                    case 'html':
                        exportData = exportToHTML(convArray, options);
                        break;
                }
                
                if (exportData) {
                    const url = URL.createObjectURL(exportData.blob);
                    
                    chrome.runtime.sendMessage({
                        action: 'download',
                        url: url,
                        filename: exportData.filename.replace('history', 'current')
                    });
                }
            }
            
            chrome.runtime.sendMessage({
                action: 'exportComplete'
            });
            
        } catch (error) {
            console.error('Export error:', error);
            chrome.runtime.sendMessage({
                action: 'exportError',
                error: error.message
            });
        }
    }
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'exportAll') {
            exportAllConversations(message.options);
            sendResponse({ status: 'started' });
        } else if (message.action === 'exportCurrent') {
            exportCurrentConversation(message.options);
            sendResponse({ status: 'started' });
        }
        
        return true; // Keep channel open for async response
    });
    
    console.log('ChatGPT History Exporter content script loaded');
})();
