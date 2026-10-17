// Sync extension login token into the web app's localStorage so opening
// loveai.201014.xyz from the extension is auto-logged-in.
// Runs at document_start, before the React app boots and reads localStorage.

(async () => {
  try {
    const { token, userData } = await chrome.storage.local.get(['token', 'userData']);
    if (!token) return;

    if (localStorage.getItem('token') !== token) {
      localStorage.setItem('token', token);
      if (userData && !localStorage.getItem('userData')) {
        localStorage.setItem('userData', JSON.stringify(userData));
      }
      location.reload();
    }
  } catch {
    // storage unavailable (e.g. context mismatch) — no-op
  }
})();
