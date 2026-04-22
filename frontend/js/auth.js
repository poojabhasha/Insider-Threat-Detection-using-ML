/**
 * auth.js — Authentication helpers for InsiderShield
 * Handles login, logout, session storage and page guards.
 */

var CREDENTIALS = {
  user:  { pass: 'user123', role: 'user',  redirect: 'user-dashboard.html' },
  admin: { pass: 'admin123', role: 'admin', redirect: 'admin-dashboard.html' }
};

function doLogin(e) {
  if (e) e.preventDefault();
  var username = document.getElementById('username').value.trim();
  var password = document.getElementById('password').value.trim();
  var role = document.querySelector('.role-btn.active').id === 'btnAdmin' ? 'admin' : 'user';
  var errEl = document.getElementById('loginError');
  errEl.style.display = 'none';

  var cred = CREDENTIALS[role];
  if ((role === 'user' && username === 'user' && password === cred.pass) ||
      (role === 'admin' && username === 'admin' && password === cred.pass)) {
    sessionStorage.setItem('is_role', role);
    sessionStorage.setItem('is_user', username);
    window.location.href = cred.redirect;
  } else {
    errEl.textContent = 'Invalid credentials. Please try again.';
    errEl.style.display = 'block';
  }
}

function setRole(role) {
  document.getElementById('btnUser').className  = 'role-btn' + (role === 'user'  ? ' active' : '');
  document.getElementById('btnAdmin').className = 'role-btn' + (role === 'admin' ? ' active' : '');
}

function logout() {
  sessionStorage.removeItem('is_role');
  sessionStorage.removeItem('is_user');
  window.location.href = 'index.html';
}

function requireRole(expected) {
  var role = sessionStorage.getItem('is_role');
  if (role !== expected) {
    window.location.href = 'index.html';
  }
}

function requireAnyAuth() {
  if (!sessionStorage.getItem('is_role')) {
    window.location.href = 'index.html';
  }
}

/* Apply user name to navbar if elements exist */
(function applyNavUser() {
  var role = sessionStorage.getItem('is_role');
  var uName = sessionStorage.getItem('is_user');
  if (!role) return;
  var avatarEl = document.getElementById('userAvatar');
  var nameEl   = document.getElementById('navUsername');
  if (avatarEl && role === 'user') avatarEl.textContent = 'JD';
  if (nameEl   && role === 'user') nameEl.textContent   = 'John Doe';
})();
