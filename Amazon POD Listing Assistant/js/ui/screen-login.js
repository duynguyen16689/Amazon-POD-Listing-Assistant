// ========================================
// Screen: Login
// ========================================

const ScreenLogin = (() => {
  let isSubmitting = false;

  function render() {
    const el = document.getElementById('screen-login');
    if (!el) return;

    el.innerHTML = `
      <div class="login-wrapper">
        <div class="login-card glass-panel" style="max-width: 400px; margin: 100px auto; padding: 2rem; border-radius: 12px;">
          <div class="text-center" style="margin-bottom: 2rem;">
            <h2 class="text-gradient">Welcome Back</h2>
            <p class="text-muted text-sm">Please sign in to continue</p>
          </div>
          
          <form id="login-form">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label text-sm">Username</label>
              <input type="text" id="login-username" class="form-input" placeholder="Enter username" required autocomplete="username">
            </div>
            
            <div class="form-group" style="margin-bottom: 1.5rem;">
              <label class="form-label text-sm">Password</label>
              <input type="password" id="login-password" class="form-input" placeholder="Enter password" required autocomplete="current-password">
            </div>
            
            <button type="submit" class="btn btn-primary" id="btn-login-submit" style="width: 100%;">
              Sign In
            </button>
            <div id="login-error" class="text-danger text-sm" style="margin-top: 1rem; display: none; text-align: center;"></div>
          </form>
        </div>
      </div>
    `;

    _bindEvents();
  }

  function _bindEvents() {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', _handleSubmit);
  }

  async function _handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const usernameRaw = document.getElementById('login-username').value;
    const passwordRaw = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('btn-login-submit');

    const username = usernameRaw ? usernameRaw.trim() : '';
    const password = passwordRaw ? passwordRaw.trim() : '';

    if (!username || !password) {
      errorEl.textContent = 'Please enter both username and password.';
      errorEl.style.display = 'block';
      return;
    }

    try {
      isSubmitting = true;
      submitBtn.textContent = 'Verifying...';
      submitBtn.disabled = true;
      errorEl.style.display = 'none';

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // Hooray!
        AppState.setState({ isAuthenticated: true });
        localStorage.setItem('pod_auth_token', data.token);
        
        _showToast('Login successful', 'success');
        
        // Let's delay slightly for UX
        setTimeout(() => {
          App.navigateTo('upload');
        }, 500);
      } else {
        errorEl.textContent = data.error?.message || 'Invalid username or password';
        errorEl.style.display = 'block';
        
        // Shake animation could go here
      }
    } catch (err) {
      errorEl.textContent = 'Connection error. Is the server running?';
      errorEl.style.display = 'block';
    } finally {
      isSubmitting = false;
      submitBtn.textContent = 'Sign In';
      submitBtn.disabled = false;
    }
  }

  function _showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  return { render };
})();
