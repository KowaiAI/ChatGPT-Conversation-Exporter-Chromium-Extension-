// Background service worker for ChatGPT History Exporter

console.log('ChatGPT History Exporter background script initialized');

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    
    // Handle download requests
    if (message.action === 'download') {
        chrome.downloads.download({
            url: message.url,
            filename: message.filename,
            saveAs: false
        }, (downloadId) => {
            if (chrome.runtime.lastError) {
                console.error('Download error:', chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                console.log('Download started:', downloadId);
                sendResponse({ success: true, downloadId });
            }
        });
        return true; // Keep channel open for async response
    }
    
    // Forward status updates to popup
    if (message.action === 'updateStatus' || 
        message.action === 'updateProgress' || 
        message.action === 'updateStats' ||
        message.action === 'exportComplete' ||
        message.action === 'exportError') {
        
        // Broadcast to all extension pages (popup)
        chrome.runtime.sendMessage(message).catch(() => {
            // Popup might be closed, that's ok
        });
    }
    
    return true;
});

// Listen for installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('ChatGPT History Exporter installed successfully');
        
        // Open welcome page
        chrome.tabs.create({
            url: 'https://chatgpt.com'
        });
    } else if (details.reason === 'update') {
        console.log('ChatGPT History Exporter updated to version', chrome.runtime.getManifest().version);
    }
});

// Handle browser action click (optional fallback)
chrome.action.onClicked.addListener((tab) => {
    // This will only fire if no popup is defined
    console.log('Extension icon clicked on tab:', tab.id);
});

// Monitor download progress (optional)
chrome.downloads.onChanged.addListener((delta) => {
    if (delta.state) {
        if (delta.state.current === 'complete') {
            console.log('Download completed:', delta.id);
        } else if (delta.state.current === 'interrupted') {
            console.log('Download interrupted:', delta.id);
        }
    }
});
