async function login() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  try {
    const data = await api('POST', '/auth/login', { email, password });
    setToken(data.token);
    document.getElementById('login-error').textContent = '';
    showView('projects');
    loadProjects();
  } catch (e) {
    document.getElementById('login-error').textContent = e.message;
  }
}

async function register() {
  const name = document.getElementById('register-name').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;
  try {
    const data = await api('POST', '/auth/register', { name, email, password });
    setToken(data.token);
    document.getElementById('register-error').textContent = '';
    showView('projects');
    loadProjects();
  } catch (e) {
    document.getElementById('register-error').textContent = e.message;
  }
}

function logout() {
  setToken(null);
  showView('login');
}

function updateNav() {
  const loggedIn = !!getToken();
  document.getElementById('login-link').style.display = loggedIn ? 'none' : 'inline';
  document.getElementById('register-link').style.display = loggedIn ? 'none' : 'inline';
  document.getElementById('logout-link').style.display = loggedIn ? 'inline' : 'none';
}
