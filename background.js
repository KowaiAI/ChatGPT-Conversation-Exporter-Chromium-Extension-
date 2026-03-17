// Background script for ChatGPT History Exporter
// Compatible with both Chrome (MV3 service worker) and Firefox (MV2 event page)

console.log('ChatGPT History Exporter background script initialized');

// Cross-browser API shim: prefer the WebExtension `browser` global, fall back to `chrome`
const api = globalThis.browser ?? globalThis.chrome;

// Handle messages from content script and popup
api.runtime.onMessage.addListener((message, sender, sendResponse) => {

    // Handle download requests
    if (message.action === 'download') {
        api.downloads.download({
            url: message.url,
            filename: message.filename,
            saveAs: false
        }, (downloadId) => {
            if (api.runtime.lastError) {
                console.error('Download error:', api.runtime.lastError);
                sendResponse({ success: false, error: api.runtime.lastError.message });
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
        // Normalise to a Promise regardless of whether the API returns one (Firefox)
        // or undefined (Chrome MV3 callback-style).
        Promise.resolve(api.runtime.sendMessage(message)).catch(() => {
            // Popup might be closed, that's ok
        });
    }

    return true;
});

// Listen for installation
api.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('ChatGPT History Exporter installed successfully');

        // Open welcome page
        api.tabs.create({
            url: 'https://chatgpt.com'
        });
    } else if (details.reason === 'update') {
        console.log('ChatGPT History Exporter updated to version', api.runtime.getManifest().version);
    }
});

// Handle browser action click (optional fallback)
// Use api.action (MV3/Chrome) or api.browserAction (MV2/Firefox) if available
const actionApi = api.action ?? api.browserAction;
if (actionApi && actionApi.onClicked) {
    actionApi.onClicked.addListener((tab) => {
        // This will only fire if no popup is defined
        console.log('Extension icon clicked on tab:', tab.id);
    });
}

// Monitor download progress (optional)
api.downloads.onChanged.addListener((delta) => {
    if (delta.state) {
        if (delta.state.current === 'complete') {
            console.log('Download completed:', delta.id);
        } else if (delta.state.current === 'interrupted') {
            console.log('Download interrupted:', delta.id);
        }
    }
});
