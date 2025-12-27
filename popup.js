// Popup script for ChatGPT History Exporter

document.addEventListener('DOMContentLoaded', () => {
    const exportBtn = document.getElementById('exportBtn');
    const exportCurrentBtn = document.getElementById('exportCurrentBtn');
    const status = document.getElementById('status');
    const progress = document.getElementById('progress');
    const progressBar = document.getElementById('progress-bar');
    const stats = document.getElementById('stats');
    
    const convCount = document.getElementById('convCount');
    const msgCount = document.getElementById('msgCount');
    const imgCount = document.getElementById('imgCount');
    const fileCount = document.getElementById('fileCount');
    
    // Update status message
    function updateStatus(message, isError = false) {
        status.textContent = message;
        status.style.background = isError ? 
            'rgba(255, 59, 48, 0.3)' : 
            'rgba(255, 255, 255, 0.2)';
    }
    
    // Update progress bar
    function updateProgress(percent) {
        progress.style.display = 'block';
        progressBar.style.width = percent + '%';
        
        if (percent >= 100) {
            setTimeout(() => {
                progress.style.display = 'none';
            }, 2000);
        }
    }
    
    // Update stats display
    function updateStats(data) {
        stats.style.display = 'grid';
        convCount.textContent = data.conversations || 0;
        msgCount.textContent = data.messages || 0;
        imgCount.textContent = data.images || 0;
        fileCount.textContent = data.files || 0;
    }
    
    // Get export options
    function getExportOptions() {
        return {
            format: document.getElementById('format').value,
            includeImages: document.getElementById('includeImages').checked,
            includeFiles: document.getElementById('includeFiles').checked,
            includeCodeBlocks: document.getElementById('includeCodeBlocks').checked,
            includeMetadata: document.getElementById('includeMetadata').checked
        };
    }
    
    // Export all conversations
    exportBtn.addEventListener('click', async () => {
        try {
            exportBtn.disabled = true;
            exportCurrentBtn.disabled = true;
            
            updateStatus('Connecting to ChatGPT...');
            
            const options = getExportOptions();
            
            // Get active tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            // Check if we're on ChatGPT
            if (!tab.url.includes('chatgpt.com') && !tab.url.includes('chat.openai.com')) {
                updateStatus('Please navigate to chatgpt.com first', true);
                exportBtn.disabled = false;
                exportCurrentBtn.disabled = false;
                return;
            }
            
            // Send message to content script to start export
            chrome.tabs.sendMessage(tab.id, {
                action: 'exportAll',
                options: options
            }, (response) => {
                if (chrome.runtime.lastError) {
                    updateStatus('Error: ' + chrome.runtime.lastError.message, true);
                    exportBtn.disabled = false;
                    exportCurrentBtn.disabled = false;
                }
            });
            
        } catch (error) {
            updateStatus('Error: ' + error.message, true);
            exportBtn.disabled = false;
            exportCurrentBtn.disabled = false;
        }
    });
    
    // Export current conversation only
    exportCurrentBtn.addEventListener('click', async () => {
        try {
            exportBtn.disabled = true;
            exportCurrentBtn.disabled = true;
            
            updateStatus('Exporting current conversation...');
            
            const options = getExportOptions();
            
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab.url.includes('chatgpt.com') && !tab.url.includes('chat.openai.com')) {
                updateStatus('Please navigate to chatgpt.com first', true);
                exportBtn.disabled = false;
                exportCurrentBtn.disabled = false;
                return;
            }
            
            chrome.tabs.sendMessage(tab.id, {
                action: 'exportCurrent',
                options: options
            }, (response) => {
                if (chrome.runtime.lastError) {
                    updateStatus('Error: ' + chrome.runtime.lastError.message, true);
                    exportBtn.disabled = false;
                    exportCurrentBtn.disabled = false;
                }
            });
            
        } catch (error) {
            updateStatus('Error: ' + error.message, true);
            exportBtn.disabled = false;
            exportCurrentBtn.disabled = false;
        }
    });
    
    // Listen for progress updates from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'updateStatus') {
            updateStatus(message.text, message.isError);
        }
        
        if (message.action === 'updateProgress') {
            updateProgress(message.percent);
        }
        
        if (message.action === 'updateStats') {
            updateStats(message.stats);
        }
        
        if (message.action === 'exportComplete') {
            updateStatus('✅ Export complete! Files downloaded.');
            exportBtn.disabled = false;
            exportCurrentBtn.disabled = false;
            updateProgress(100);
        }
        
        if (message.action === 'exportError') {
            updateStatus('❌ ' + message.error, true);
            exportBtn.disabled = false;
            exportCurrentBtn.disabled = false;
        }
    });
});
