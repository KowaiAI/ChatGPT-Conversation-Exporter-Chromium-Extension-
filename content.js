// Content Script with Date Range Filter - ChatGPT History Exporter

(function() {
    'use strict';
    
    const CONFIG = {
        API_BASE: 'https://chatgpt.com/backend-api',
        DELAY: 500
    };
    
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    // Safe message sending
    function sendMessage(message) {
        try {
            chrome.runtime.sendMessage(message).catch(() => {});
        } catch (e) {}
    }
    
    async function getAccessToken() {
        try {
            const response = await fetch('https://chatgpt.com/api/auth/session');
            const data = await response.json();
            return data.accessToken;
        } catch (error) {
            console.error('Error getting access token:', error);
            return null;
        }
    }
    
    async function fetchConversations(offset = 0, limit = 100) {
        const token = await getAccessToken();
        if (!token) throw new Error('Not logged in');
        
        const response = await fetch(
            `${CONFIG.API_BASE}/conversations?offset=${offset}&limit=${limit}`,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    }
    
    async function fetchConversation(conversationId) {
        const token = await getAccessToken();
        if (!token) return null;
        
        try {
            const response = await fetch(
                `${CONFIG.API_BASE}/conversation/${conversationId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            console.error(`Error fetching conversation ${conversationId}:`, error);
            return null;
        }
    }
    
    // NEW: Filter conversations by date range
    function filterByDateRange(conversations, dateFilter) {
        if (!dateFilter || !dateFilter.enabled) {
            return conversations;
        }
        
        const startDate = dateFilter.startDate ? new Date(dateFilter.startDate) : null;
        const endDate = dateFilter.endDate ? new Date(dateFilter.endDate + 'T23:59:59') : null;
        
        return conversations.filter(conv => {
            const createTime = conv.createTime || conv.create_time;
            if (!createTime) return true; // Include if no timestamp
            
            const convDate = new Date(createTime * 1000);
            
            // Check if within range
            if (startDate && convDate < startDate) return false;
            if (endDate && convDate > endDate) return false;
            
            return true;
        });
    }
    
    function parseConversation(data) {
        if (!data || !data.mapping) return null;
        
        const messages = [];
        
        for (const [id, node] of Object.entries(data.mapping)) {
            if (node.message && node.message.author && 
                node.message.author.role !== 'system') {
                
                const msg = node.message;
                const content = msg.content;
                let textContent = '';
                
                if (content && content.parts) {
                    content.parts.forEach(part => {
                        if (typeof part === 'string') {
                            textContent += part;
                        }
                    });
                }
                
                messages.push({
                    id: msg.id,
                    author: msg.author,
                    createTime: msg.create_time,
                    content: { text: textContent }
                });
            }
        }
        
        messages.sort((a, b) => (a.createTime || 0) - (b.createTime || 0));
        
        return {
            id: data.id,
            title: data.title,
            createTime: data.create_time,
            messages: messages
        };
    }
    
    function exportToJSON(conversations) {
        const exportData = {
            exportedAt: new Date().toISOString(),
            totalConversations: conversations.length,
            conversations: conversations
        };
        
        const jsonString = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        
        return {
            blob,
            filename: `chatgpt-history-${Date.now()}.json`
        };
    }
    
    function exportToMarkdown(conversations) {
        let md = `# ChatGPT Conversation History\n\n`;
        md += `Exported: ${new Date().toLocaleString()}\n\n`;
        md += `Total Conversations: ${conversations.length}\n\n---\n\n`;
        
        conversations.forEach((conv, idx) => {
            md += `## ${idx + 1}. ${conv.title || 'Untitled'}\n\n`;
            
            conv.messages.forEach(msg => {
                const author = msg.author.role === 'user' ? '**You:**' : '**ChatGPT:**';
                md += `${author}\n\n${msg.content.text}\n\n`;
            });
            
            md += `---\n\n`;
        });
        
        const blob = new Blob([md], { type: 'text/markdown' });
        return {
            blob,
            filename: `chatgpt-history-${Date.now()}.md`
        };
    }
    
    function exportToHTML(conversations) {
        let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>ChatGPT History</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        h1 { color: #10a37f; }
        .conversation {
            background: white;
            padding: 20px;
            margin: 20px 0;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .conversation-title {
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 15px;
        }
        .message {
            margin: 15px 0;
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
            white-space: pre-wrap;
            line-height: 1.6;
        }
    </style>
</head>
<body>
    <h1>ChatGPT Conversation History</h1>
    <p><strong>Exported:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Total Conversations:</strong> ${conversations.length}</p>
    <hr>
`;
        
        conversations.forEach((conv, idx) => {
            html += `<div class="conversation">`;
            html += `<div class="conversation-title">${idx + 1}. ${conv.title || 'Untitled'}</div>`;
            
            conv.messages.forEach(msg => {
                const role = msg.author.role;
                const authorName = role === 'user' ? 'You' : 'ChatGPT';
                const text = msg.content.text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                
                html += `<div class="message ${role}">`;
                html += `<div class="message-author">${authorName}</div>`;
                html += `<div class="message-content">${text}</div>`;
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
    
    async function exportAllConversations(options) {
        try {
            sendMessage({ action: 'updateStatus', text: 'Fetching conversation list...' });
            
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
                    
                    sendMessage({
                        action: 'updateStatus',
                        text: `Found ${allConversations.length} conversations...`
                    });
                } else {
                    hasMore = false;
                }
                
                await sleep(CONFIG.DELAY);
            }
            
            // NEW: Apply date filter
            const originalCount = allConversations.length;
            if (options.dateFilter && options.dateFilter.enabled) {
                allConversations = filterByDateRange(allConversations, options.dateFilter);
                
                const filtered = originalCount - allConversations.length;
                sendMessage({
                    action: 'updateStatus',
                    text: `Filtered to ${allConversations.length} conversations (${filtered} excluded by date range)`
                });
                
                await sleep(1000); // Let user see the message
            }
            
            if (allConversations.length === 0) {
                throw new Error('No conversations found in selected date range');
            }
            
            sendMessage({
                action: 'updateStatus',
                text: `Downloading ${allConversations.length} conversations...`
            });
            
            // Fetch full conversation data
            const conversations = [];
            
            for (let i = 0; i < allConversations.length; i++) {
                const conv = allConversations[i];
                
                sendMessage({
                    action: 'updateStatus',
                    text: `Processing ${i + 1}/${allConversations.length}: ${conv.title || 'Untitled'}`
                });
                
                const fullConv = await fetchConversation(conv.id);
                
                if (fullConv) {
                    const parsed = parseConversation(fullConv);
                    if (parsed) {
                        conversations.push(parsed);
                    }
                }
                
                await sleep(CONFIG.DELAY);
            }
            
            // Export to selected format(s)
            sendMessage({
                action: 'updateStatus',
                text: 'Creating export files...'
            });
            
            const formats = options.format === 'all' ? 
                ['json', 'markdown', 'html'] : [options.format];
            
            for (const format of formats) {
                let exportData;
                
                switch (format) {
                    case 'json':
                        exportData = exportToJSON(conversations);
                        break;
                    case 'markdown':
                        exportData = exportToMarkdown(conversations);
                        break;
                    case 'html':
                        exportData = exportToHTML(conversations);
                        break;
                }
                
                if (exportData) {
                    const url = URL.createObjectURL(exportData.blob);
                    
                    sendMessage({
                        action: 'download',
                        url: url,
                        filename: exportData.filename
                    });
                }
            }
            
            sendMessage({ action: 'exportComplete' });
            
        } catch (error) {
            console.error('Export error:', error);
            sendMessage({
                action: 'exportError',
                error: error.message
            });
        }
    }
    
    function extractCurrentConversation() {
        const messages = [];
        
        const selectors = [
            '[data-message-author-role]',
            '[data-testid*="conversation-turn"]',
            '.group.w-full',
            'article'
        ];
        
        let messageElements = null;
        for (const selector of selectors) {
            messageElements = document.querySelectorAll(selector);
            if (messageElements.length > 0) break;
        }
        
        if (!messageElements || messageElements.length === 0) {
            return null;
        }
        
        messageElements.forEach((el, index) => {
            const role = el.getAttribute('data-message-author-role') || 
                        (index % 2 === 0 ? 'user' : 'assistant');
            const text = el.textContent.trim();
            
            if (text.length > 0) {
                messages.push({
                    id: `msg-${index}`,
                    author: { role: role },
                    createTime: Date.now() / 1000,
                    content: { text: text }
                });
            }
        });
        
        const title = document.title.replace(' - ChatGPT', '').trim() || 'Current Chat';
        
        return {
            id: 'current',
            title: title,
            createTime: Date.now() / 1000,
            messages: messages
        };
    }
    
    async function exportCurrentConversation(options) {
        try {
            const conversation = extractCurrentConversation();
            
            if (!conversation || !conversation.messages.length) {
                throw new Error('No conversation found on this page');
            }
            
            const formats = options.format === 'all' ? 
                ['json', 'markdown', 'html'] : [options.format];
            
            for (const format of formats) {
                let exportData;
                
                switch (format) {
                    case 'json':
                        exportData = exportToJSON([conversation]);
                        break;
                    case 'markdown':
                        exportData = exportToMarkdown([conversation]);
                        break;
                    case 'html':
                        exportData = exportToHTML([conversation]);
                        break;
                }
                
                if (exportData) {
                    const url = URL.createObjectURL(exportData.blob);
                    
                    sendMessage({
                        action: 'download',
                        url: url,
                        filename: exportData.filename.replace('history', 'current')
                    });
                }
            }
            
            sendMessage({ action: 'exportComplete' });
            
        } catch (error) {
            console.error('Export error:', error);
            sendMessage({
                action: 'exportError',
                error: error.message
            });
        }
    }
    
    // Message listener
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'exportAll') {
            exportAllConversations(message.options);
            sendResponse({ status: 'started' });
            return false;
        } 
        
        if (message.action === 'exportCurrent') {
            exportCurrentConversation(message.options);
            sendResponse({ status: 'started' });
            return false;
        }
        
        return false;
    });
    
    console.log('ChatGPT History Exporter (with date filter) loaded');
})();
