// ============================================================================
// app.js - Frontend Client Controller & Dynamic Data Binding
// ============================================================================

const API_BASE = '/api';

// Format helpers
function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  return Number(num).toLocaleString();
}

function timeAgo(dateString) {
  const d = new Date(dateString);
  const now = new Date();
  const diffSec = Math.floor((now - d) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return d.toLocaleDateString();
}

// Alert banner
function showAlert(message, type = 'success') {
  const box = document.getElementById('alertBox');
  box.textContent = message;
  box.className = `alert-box ${type}`;
  box.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => {
    box.classList.add('hidden');
  }, 6000);
}

// Tab Switching
function switchTab(tabId) {
  document.querySelectorAll('.content-tab').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const targetTab = document.getElementById(tabId);
  if (targetTab) targetTab.classList.add('active');

  const navBtn = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
  if (navBtn) navBtn.classList.add('active');

  // Update top bar title
  const titles = {
    'tab-dashboard': 'Dashboard Overview',
    'tab-top-tracks': 'Top Streamed Tracks Report',
    'tab-artists': 'Artist Portfolio & Performance Analytics',
    'tab-genres': 'Genre Market Share Breakdown',
    'tab-playlists': 'Playlist Directory & Sequence Explorer',
    'tab-history': 'Streaming Telemetry Audit Log',
    'tab-forms': 'Database Insertion Forms'
  };
  document.getElementById('currentViewTitle').textContent = titles[tabId] || 'SpotifyDB';
}

function openForm(formId) {
  switchTab('tab-forms');
  document.querySelectorAll('.sub-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.form-pane').forEach(p => p.classList.remove('active'));

  const btn = document.querySelector(`.sub-btn[data-form="${formId}"]`);
  const pane = document.getElementById(formId);
  if (btn) btn.classList.add('active');
  if (pane) pane.classList.add('active');
}

// ----------------------------------------------------------------------------
// API Fetchers
// ----------------------------------------------------------------------------

async function checkHealth() {
  const ind = document.getElementById('dbIndicator');
  const txt = document.getElementById('dbStatusText');
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (res.ok && data.status === 'online') {
      ind.className = 'status-indicator online';
      txt.textContent = `${data.database} (Active)`;
    } else {
      ind.className = 'status-indicator offline';
      txt.textContent = 'Disconnected / Setup Required';
    }
  } catch (err) {
    ind.className = 'status-indicator offline';
    txt.textContent = 'Offline (Install SQL Server)';
  }
}

async function loadDashboardStats() {
  try {
    const res = await fetch(`${API_BASE}/stats`);
    if (!res.ok) return;
    const d = await res.json();
    document.getElementById('mTracks').textContent = formatNumber(d.total_tracks);
    document.getElementById('mArtists').textContent = formatNumber(d.total_artists);
    document.getElementById('mAlbums').textContent = formatNumber(d.total_albums);
    document.getElementById('mUsers').textContent = formatNumber(d.total_users);
    document.getElementById('mPlays').textContent = formatNumber(d.total_plays);
    document.getElementById('mPlaylists').textContent = formatNumber(d.total_playlists);
  } catch (err) {
    console.error('Stats error:', err);
  }
}

async function loadTopTracks() {
  try {
    const res = await fetch(`${API_BASE}/reports/top-tracks`);
    if (!res.ok) return;
    const tracks = await res.json();

    // Populate dashboard table (top 5)
    const dashBody = document.querySelector('#dashTopTracksTable tbody');
    if (dashBody) {
      dashBody.innerHTML = tracks.slice(0, 5).map(t => `
        <tr>
          <td><span class="rank-badge ${t.rank <= 3 ? 'top' + t.rank : ''}">#${t.rank}</span></td>
          <td><strong>${t.track_title}</strong> ${t.explicit ? '<span class="badge-explicit">E</span>' : ''}</td>
          <td>${t.artist_name}</td>
          <td><span class="badge-genre">${t.genre_name}</span></td>
          <td><strong>${formatNumber(t.play_count)}</strong></td>
        </tr>
      `).join('') || '<tr><td colspan="5" class="text-center">No tracks found.</td></tr>';
    }

    // Populate full report table
    const fullBody = document.getElementById('topTracksBody');
    if (fullBody) {
      fullBody.innerHTML = tracks.map(t => `
        <tr>
          <td><span class="rank-badge ${t.rank <= 3 ? 'top' + t.rank : ''}">#${t.rank}</span></td>
          <td><strong>${t.track_title}</strong></td>
          <td>${t.artist_name}</td>
          <td>${t.album_title}</td>
          <td><span class="badge-genre">${t.genre_name}</span></td>
          <td>${formatDuration(t.duration_seconds)}</td>
          <td>${t.explicit ? '<span class="badge-explicit">EXPLICIT</span>' : '<span style="color:var(--text-dim)">Clean</span>'}</td>
          <td><strong>${formatNumber(t.play_count)}</strong></td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="text-center">No tracks found.</td></tr>';
    }
  } catch (err) {
    console.error('Top tracks error:', err);
  }
}

async function loadArtistsReport() {
  try {
    const res = await fetch(`${API_BASE}/reports/artists-summary`);
    if (!res.ok) return;
    const data = await res.json();
    const body = document.getElementById('artistsBody');
    if (!body) return;
    body.innerHTML = data.map(a => `
      <tr>
        <td><strong>${a.artist_name}</strong> ${a.verified ? '<span class="badge-verified">✓</span>' : ''}</td>
        <td>${a.country || 'N/A'}</td>
        <td>${a.verified ? '<span style="color:#38bdf8;font-weight:700">Verified</span>' : 'Standard'}</td>
        <td>${formatNumber(a.monthly_listeners)}</td>
        <td>${a.total_albums}</td>
        <td>${a.total_tracks}</td>
        <td><strong>${formatNumber(a.total_catalog_streams)}</strong></td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="text-center">No artists found.</td></tr>';
  } catch (err) {
    console.error('Artists report error:', err);
  }
}

async function loadGenresReport() {
  try {
    const res = await fetch(`${API_BASE}/reports/genre-analytics`);
    if (!res.ok) return;
    const data = await res.json();
    const totalStreams = data.reduce((acc, g) => acc + Number(g.total_streams), 0) || 1;
    const body = document.getElementById('genresBody');
    if (!body) return;
    body.innerHTML = data.map(g => {
      const share = ((Number(g.total_streams) / totalStreams) * 100).toFixed(1);
      return `
        <tr>
          <td><span class="badge-genre">${g.genre_name}</span></td>
          <td style="color:var(--text-muted);font-size:0.85rem">${g.description || 'N/A'}</td>
          <td><strong>${g.track_count}</strong> tracks</td>
          <td><strong>${formatNumber(g.total_streams)}</strong></td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="background:#282828;height:8px;border-radius:4px;width:100px;overflow:hidden">
                <div style="background:var(--primary);height:100%;width:${share}%"></div>
              </div>
              <span style="font-weight:700;font-size:0.8rem">${share}%</span>
            </div>
          </td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="5" class="text-center">No genres found.</td></tr>';
  } catch (err) {
    console.error('Genre report error:', err);
  }
}

async function loadPlaylistsReport() {
  try {
    const res = await fetch(`${API_BASE}/reports/playlists`);
    if (!res.ok) return;
    const data = await res.json();
    const body = document.getElementById('playlistsBody');
    if (!body) return;
    body.innerHTML = data.map(p => `
      <tr>
        <td><strong>${p.title}</strong></td>
        <td>${p.owner_name}</td>
        <td><span class="badge-genre">${p.playlist_type}</span></td>
        <td>${p.track_count} songs</td>
        <td>${formatDuration(p.total_duration_seconds)}</td>
        <td>${p.is_public ? '<span style="color:#4ade80">Public</span>' : '<span style="color:#f87171">Private</span>'}</td>
        <td>
          <button class="btn btn-secondary" style="padding:4px 12px;font-size:0.75rem" onclick="inspectPlaylist(${p.playlist_id}, '${p.title.replace(/'/g, "\\'")}')">
            Inspect Tracks →
          </button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="text-center">No playlists found.</td></tr>';
  } catch (err) {
    console.error('Playlists report error:', err);
  }
}

async function inspectPlaylist(playlistId, title) {
  try {
    const res = await fetch(`${API_BASE}/reports/playlist/${playlistId}`);
    if (!res.ok) return;
    const tracks = await res.json();
    document.getElementById('playlistDetailPanel').classList.remove('hidden');
    document.getElementById('playlistDetailTitle').textContent = `Playlist: ${title}`;
    document.getElementById('playlistDetailSub').textContent = `Sequenced track list from PLAYLIST_TRACK (${tracks.length} tracks)`;

    const body = document.getElementById('playlistTracksBody');
    body.innerHTML = tracks.map(t => `
      <tr>
        <td><strong>#${t.position_order}</strong></td>
        <td><strong>${t.track_title}</strong></td>
        <td>${t.artist_name}</td>
        <td>${t.album_title}</td>
        <td><span class="badge-genre">${t.genre_name}</span></td>
        <td>${formatDuration(t.duration_seconds)}</td>
        <td style="color:var(--text-dim);font-size:0.8rem">${new Date(t.added_at).toLocaleDateString()}</td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="text-center">No tracks in this playlist yet.</td></tr>';

    document.getElementById('playlistDetailPanel').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error('Playlist inspect error:', err);
  }
}

async function loadHistoryReport() {
  try {
    const res = await fetch(`${API_BASE}/reports/listening-history`);
    if (!res.ok) return;
    const events = await res.json();

    // Dashboard preview
    const dashList = document.getElementById('dashStreamList');
    if (dashList) {
      dashList.innerHTML = events.slice(0, 5).map(e => `
        <div class="stream-card">
          <div class="stream-info">
            <h4>${e.track_title}</h4>
            <p>${e.artist_name} · Streamed by <strong>@${e.username}</strong></p>
          </div>
          <div class="stream-time">
            <div>${e.duration_listened_seconds}s (${e.completed ? 'Finished' : 'Skipped'})</div>
            <div>${timeAgo(e.played_at)}</div>
          </div>
        </div>
      `).join('') || '<div class="text-center py-4 text-muted">No telemetry logs found.</div>';
    }

    // Full history report
    const body = document.getElementById('historyBody');
    if (body) {
      body.innerHTML = events.map(e => `
        <tr>
          <td>#${e.history_id}</td>
          <td><strong>@${e.username}</strong></td>
          <td><span class="badge-tier ${e.subscription_tier}">${e.subscription_tier}</span></td>
          <td><strong>${e.track_title}</strong></td>
          <td>${e.artist_name}</td>
          <td style="font-size:0.8rem">${new Date(e.played_at).toLocaleTimeString()}</td>
          <td>${e.duration_listened_seconds}s / ${e.track_duration}s</td>
          <td>${(e.completed || e.duration_listened_seconds >= 30) 
            ? '<span style="color:#4ade80;font-weight:700">✓ +1 Play</span>' 
            : '<span style="color:var(--text-dim)">Skip (&lt;30s)</span>'}</td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="text-center">No telemetry logged yet.</td></tr>';
    }
  } catch (err) {
    console.error('History report error:', err);
  }
}

// ----------------------------------------------------------------------------
// Dropdown Select Population
// ----------------------------------------------------------------------------
async function populateDropdowns() {
  try {
    const [artists, albums, genres, users, tracks, playlists] = await Promise.all([
      fetch(`${API_BASE}/lookup/artists`).then(r => r.json()).catch(() => []),
      fetch(`${API_BASE}/lookup/albums`).then(r => r.json()).catch(() => []),
      fetch(`${API_BASE}/lookup/genres`).then(r => r.json()).catch(() => []),
      fetch(`${API_BASE}/lookup/users`).then(r => r.json()).catch(() => []),
      fetch(`${API_BASE}/lookup/tracks`).then(r => r.json()).catch(() => []),
      fetch(`${API_BASE}/lookup/playlists`).then(r => r.json()).catch(() => []),
    ]);

    // Track Form
    const trackAlbum = document.getElementById('trackAlbumSelect');
    if (trackAlbum) {
      trackAlbum.innerHTML = '<option value="">Select Album...</option>' + 
        albums.map(a => `<option value="${a.album_id}">${a.title} (${a.artist_name})</option>`).join('');
    }

    const trackGenre = document.getElementById('trackGenreSelect');
    if (trackGenre) {
      trackGenre.innerHTML = '<option value="">Select Genre...</option>' + 
        genres.map(g => `<option value="${g.genre_id}">${g.name}</option>`).join('');
    }

    // Album Form
    const albumArtist = document.getElementById('albumArtistSelect');
    if (albumArtist) {
      albumArtist.innerHTML = '<option value="">Select Artist...</option>' + 
        artists.map(a => `<option value="${a.artist_id}">${a.name}</option>`).join('');
    }

    // Stream Form
    const streamUser = document.getElementById('streamUserSelect');
    if (streamUser) {
      streamUser.innerHTML = '<option value="">Select User...</option>' + 
        users.map(u => `<option value="${u.user_id}">@${u.username} (${u.email})</option>`).join('');
    }

    const streamTrack = document.getElementById('streamTrackSelect');
    if (streamTrack) {
      streamTrack.innerHTML = '<option value="">Select Track...</option>' + 
        tracks.map(t => `<option value="${t.track_id}">${t.title} - ${t.artist_name} (${t.duration_seconds}s)</option>`).join('');
    }

    // Playlist Form
    const playlistUser = document.getElementById('playlistUserSelect');
    if (playlistUser) {
      playlistUser.innerHTML = '<option value="">Select User...</option>' + 
        users.map(u => `<option value="${u.user_id}">@${u.username}</option>`).join('');
    }

    // Playlist Track Junction Form
    const ptPlaylist = document.getElementById('ptPlaylistSelect');
    if (ptPlaylist) {
      ptPlaylist.innerHTML = '<option value="">Select Playlist...</option>' + 
        playlists.map(p => `<option value="${p.playlist_id}">${p.title}</option>`).join('');
    }

    const ptTrack = document.getElementById('ptTrackSelect');
    if (ptTrack) {
      ptTrack.innerHTML = '<option value="">Select Track...</option>' + 
        tracks.map(t => `<option value="${t.track_id}">${t.title} - ${t.artist_name}</option>`).join('');
    }
  } catch (err) {
    console.error('Dropdown population error:', err);
  }
}

// ----------------------------------------------------------------------------
// Form Submission Handlers
// ----------------------------------------------------------------------------
function setupFormHandlers() {

  // Form 1: Add Track
  const addTrackForm = document.getElementById('addTrackForm');
  if (addTrackForm) {
    addTrackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addTrackForm);
      const payload = {
        title: fd.get('title'),
        album_id: fd.get('album_id'),
        genre_id: fd.get('genre_id'),
        duration_seconds: fd.get('duration_seconds'),
        track_number: fd.get('track_number'),
        audio_url: fd.get('audio_url'),
        explicit: fd.get('explicit') === '1'
      };
      try {
        const res = await fetch(`${API_BASE}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to insert track');
        showAlert(`✅ ${d.message} [Track: "${d.track.title}"]`, 'success');
        addTrackForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 2: Log Stream Event (Fires Triggers)
  const addStreamForm = document.getElementById('addStreamForm');
  if (addStreamForm) {
    addStreamForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addStreamForm);
      const payload = {
        user_id: fd.get('user_id'),
        track_id: fd.get('track_id'),
        duration_listened_seconds: fd.get('duration_listened_seconds'),
        completed: fd.get('completed') === '1'
      };
      try {
        const res = await fetch(`${API_BASE}/history/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to log stream event');
        showAlert(`⚡ ${d.message} Updated Play Count: ${formatNumber(d.updatedTrack.play_count)}!`, 'success');
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Trigger / Constraint Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 3: Register User
  const addUserForm = document.getElementById('addUserForm');
  if (addUserForm) {
    addUserForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addUserForm);
      const payload = Object.fromEntries(fd.entries());
      try {
        const res = await fetch(`${API_BASE}/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to register user');
        showAlert(`🎉 ${d.message} [User: @${d.user.username}]`, 'success');
        addUserForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 4: Add Artist
  const addArtistForm = document.getElementById('addArtistForm');
  if (addArtistForm) {
    addArtistForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addArtistForm);
      const payload = {
        name: fd.get('name'),
        country: fd.get('country'),
        monthly_listeners: fd.get('monthly_listeners'),
        verified: fd.get('verified') === '1',
        bio: fd.get('bio')
      };
      try {
        const res = await fetch(`${API_BASE}/artists`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to add artist');
        showAlert(`🎤 ${d.message} [Artist: ${d.artist.name}]`, 'success');
        addArtistForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 5: Add Album
  const addAlbumForm = document.getElementById('addAlbumForm');
  if (addAlbumForm) {
    addAlbumForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addAlbumForm);
      const payload = Object.fromEntries(fd.entries());
      try {
        const res = await fetch(`${API_BASE}/albums`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to publish album');
        showAlert(`💿 ${d.message} [Album: "${d.album.title}"]`, 'success');
        addAlbumForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 6: Create Playlist
  const addPlaylistForm = document.getElementById('addPlaylistForm');
  if (addPlaylistForm) {
    addPlaylistForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addPlaylistForm);
      const payload = {
        title: fd.get('title'),
        user_id: fd.get('user_id'),
        playlist_type: fd.get('playlist_type'),
        is_public: fd.get('is_public') === '1',
        description: fd.get('description')
      };
      try {
        const res = await fetch(`${API_BASE}/playlists`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to create playlist');
        showAlert(`📋 ${d.message} [Playlist: "${d.playlist.title}"]`, 'success');
        addPlaylistForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Error: ${err.message}`, 'error');
      }
    });
  }

  // Form 7: Add Track to Playlist
  const addPlaylistTrackForm = document.getElementById('addPlaylistTrackForm');
  if (addPlaylistTrackForm) {
    addPlaylistTrackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(addPlaylistTrackForm);
      const pid = fd.get('playlist_id');
      const payload = {
        track_id: fd.get('track_id'),
        position_order: fd.get('position_order') || undefined
      };
      try {
        const res = await fetch(`${API_BASE}/playlists/${pid}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed to add track to playlist');
        showAlert(`🔗 ${d.message}`, 'success');
        addPlaylistTrackForm.reset();
        refreshAllData();
      } catch (err) {
        showAlert(`❌ Database Constraint Error: ${err.message}`, 'error');
      }
    });
  }
}

// ----------------------------------------------------------------------------
// Refresh Master
// ----------------------------------------------------------------------------
async function refreshAllData() {
  await Promise.all([
    checkHealth(),
    loadDashboardStats(),
    loadTopTracks(),
    loadArtistsReport(),
    loadGenresReport(),
    loadPlaylistsReport(),
    loadHistoryReport(),
    populateDropdowns()
  ]);
}

// ----------------------------------------------------------------------------
// Initialization
// ----------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Navigation tabs
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      if (tabId) switchTab(tabId);
    });
  });

  // Sub navigation for forms
  document.querySelectorAll('.sub-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const formId = btn.getAttribute('data-form');
      if (formId) openForm(formId);
    });
  });

  // Refresh button
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML = '<span class="icon">⏳</span> Refreshing...';
      await refreshAllData();
      refreshBtn.disabled = false;
      refreshBtn.innerHTML = '<span class="icon">🔄</span> Refresh Live Data';
      showAlert('Live database reports refreshed!', 'success');
    });
  }

  // Setup form submit listeners
  setupFormHandlers();

  // Load initial data
  refreshAllData();
});
