import { sb } from './supabase.js';
import { $, openModal } from './utils.js';

const DASHBOARD = 'admin/index.html';

async function isAdmin(userId) {
  const { data } = await sb.from('admins').select('user_id').eq('user_id', userId).maybeSingle();
  return !!data;
}

/** Tombol "Masuk Artis" di footer: buka kotak login, atau langsung ke dashboard kalau sudah login. */
export async function initArtistLogin() {
  const btn = $('#artist-login');
  if (!btn) return;

  const { data: { session } } = await sb.auth.getSession();
  const loggedIn = session && await isAdmin(session.user.id);
  if (loggedIn) btn.textContent = 'Dashboard Artis';

  btn.addEventListener('click', () => {
    if (loggedIn) location.href = DASHBOARD;
    else openLogin();
  });

  // Dibuka otomatis kalau datang dari halaman admin tanpa login (?login=1 / ?login=denied)
  const flag = new URLSearchParams(location.search).get('login');
  if (flag && !loggedIn) {
    history.replaceState(null, '', location.pathname);
    openLogin(flag === 'denied' ? 'Akun ini belum terdaftar sebagai admin.' : '');
  }
}

function openLogin(message = '') {
  const dlg = openModal(`
    <form novalidate>
      <div class="row">
        <span class="logo"><span class="logo-word">Meity</span><span class="logo-sub">ART</span></span>
        <span class="spacer"></span>
        <button class="btn btn-ghost btn-sm" type="button" data-close aria-label="Tutup">Tutup</button>
      </div>
      <h3>Masuk sebagai artis</h3>
      <p class="login-error ${message ? '' : 'hidden'}" id="al-error" role="alert">${message}</p>
      <div class="field">
        <label for="al-email">Email</label>
        <input id="al-email" name="email" type="email" autocomplete="email" required>
      </div>
      <div class="field">
        <label for="al-password">Password</label>
        <input id="al-password" name="password" type="password" autocomplete="current-password" required>
      </div>
      <button class="btn btn-primary" type="submit">Masuk</button>
    </form>`, {
    onSubmit: async (f, dialog) => {
      const err = $('#al-error', dialog);
      const showError = (text) => { err.textContent = text; err.classList.remove('hidden'); };
      const email = String(f.get('email')).trim();
      const password = String(f.get('password'));
      if (!email || !password) { showError('Isi email dan password.'); return false; }

      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { showError('Email atau password salah.'); return false; }
      if (!(await isAdmin(data.user.id))) {
        await sb.auth.signOut();
        showError('Akun ini belum terdaftar sebagai admin.');
        return false;
      }
      const submit = $('button[type=submit]', dialog);
      submit.textContent = 'Membuka dashboard…';
      location.href = DASHBOARD;
      return false; // biarkan kotak tetap terbuka sampai halaman pindah
    },
  });
  $('#al-email', dlg).focus();
}
