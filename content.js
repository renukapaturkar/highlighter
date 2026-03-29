// content.js

let popup = null;

document.addEventListener('mouseup', (e) => {
  if (popup && popup.contains(e.target)) {
    return;
  }

  const selection = window.getSelection();
  const text = selection?.toString().trim();

  if (text && text.length > 0) {
    removePopup();
    showPopup(e.pageX, e.pageY, text);
  } else {
    removePopup();
  }
});

function showPopup(x, y, text) {
  popup = document.createElement('div');
  popup.id = 'hv-popup';
  popup.innerHTML = `
    <button id="hv-save-btn">💾 Save Highlight</button>
    <button id="hv-cancel-btn">✕</button>
  `;
  popup.style.cssText = `
    position: absolute;
    top: ${y - 50}px;
    left: ${x}px;
    z-index: 999999;
    background: #111;
    color: #fff;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 13px;
    display: flex;
    gap: 8px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.4);
  `;

  document.body.appendChild(popup);

  document.getElementById('hv-save-btn').addEventListener('click', () => {
    saveHighlight(text);
    removePopup();
  });

  document.getElementById('hv-cancel-btn').addEventListener('click', removePopup);
}

function removePopup() {
  if (popup) {
    popup.remove();
    popup = null;
  }
}

function saveHighlight(text) {
  try {
    chrome.storage.local.get(['highlights'], (result) => {
      const highlights = result.highlights || [];
      highlights.push({
        id: Date.now(),
        text,
        url: window.location.href,
        title: document.title,
        date: new Date().toISOString()
      });
      chrome.storage.local.set({ highlights });
    });
  } catch (err) {
    if (err.message.includes('Extension context invalidated')) {
      alert('The Highlighter extension was recently updated. Please reload this page to continue saving highlights!');
    } else {
      console.error(err);
    }
  }
}