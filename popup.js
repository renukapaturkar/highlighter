// popup.js

const listEl = document.getElementById('highlights-list');
const apiKeyInput = document.getElementById('api-key');

// Load saved API key
chrome.storage.local.get(['gemini_key'], (r) => {
    if (r.gemini_key) apiKeyInput.value = r.gemini_key;
});
apiKeyInput.addEventListener('change', () => {
    chrome.storage.local.set({ gemini_key: apiKeyInput.value });
});

// Load highlights
chrome.storage.local.get(['highlights'], (result) => {
    const highlights = result.highlights || [];

    if (highlights.length === 0) {
        listEl.innerHTML = '<p class="empty">No highlights yet.<br>Select text on any page!</p>';
        return;
    }

    // Show newest first
    [...highlights].reverse().forEach((h) => {
        const card = document.createElement('div');
        card.className = 'highlight-card';
        card.innerHTML = `
      <div class="highlight-text">"${h.text}"</div>
      <div class="highlight-meta">${h.title} · ${new Date(h.date).toLocaleDateString()}</div>
      <div class="actions">
        <button class="delete-btn" data-id="${h.id}">🗑 Delete</button>
        <button class="summarize-btn" data-text="${encodeURIComponent(h.text)}">✨ Summarize</button>
        <a href="${h.url}" target="_blank"><button>↗ Source</button></a>
      </div>
      <div class="summary-box" id="summary-${h.id}" style="display:none;"></div>
    `;
        listEl.appendChild(card);
    });

    // Delete
    document.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = Number(btn.dataset.id);
            chrome.storage.local.get(['highlights'], (r) => {
                const updated = (r.highlights || []).filter((h) => h.id !== id);
                chrome.storage.local.set({ highlights: updated }, () => location.reload());
            });
        });
    });

    // Summarize
    document.querySelectorAll('.summarize-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const text = decodeURIComponent(btn.dataset.text);
            const id = btn.closest('.highlight-card').querySelector('.delete-btn').dataset.id;
            const summaryBox = document.getElementById(`summary-${id}`);
            const apiKey = apiKeyInput.value.trim();

            if (!apiKey) {
                summaryBox.textContent = 'Enter your Gemini API key above first.';
                summaryBox.style.display = 'block';
                return;
            }

            btn.textContent = 'Thinking...';
            btn.disabled = true;

            try {
                const res = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{
                                parts: [{ text: `Summarize this in 1-2 concise sentences:\n\n${text}` }]
                            }]
                        })
                    }
                );
                const data = await res.json();

                if (!res.ok) {
                    if (res.status === 429) {
                        throw new Error("Quota exceeded (429). Please wait a moment or check your API limit.");
                    }
                    throw new Error(data.error?.message || `API Error: ${res.status}`);
                }

                summaryBox.textContent = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No summary returned.';
            } catch (err) {
                summaryBox.textContent = err.message || 'Error fetching summary.';
            }

            summaryBox.style.display = 'block';

            btn.textContent = '⏳ Wait...';
            btn.disabled = true;
            setTimeout(() => {
                btn.textContent = '✨ Summarize';
                btn.disabled = false;
            }, 3000);
        });
    });
});
