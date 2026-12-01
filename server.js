// ============================================================================
// server.js - Express Backend API for Music Streaming Platform DBMS
// ============================================================================
const express = require('express');
const cors = require('cors');
const path = require('path');
const { sql, getPool, query } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ----------------------------------------------------------------------------
// Health & DB Connection Check
// ----------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query('SELECT DB_NAME() AS db, @@VERSION AS version');
        res.json({
            status: 'online',
            database: result.recordset[0].db,
            engine: result.recordset[0].version.split('\n')[0]
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

// ----------------------------------------------------------------------------
// 1. DASHBOARD METRICS & SUMMARY STATS
// ----------------------------------------------------------------------------
app.get('/api/stats', async (req, res) => {
    try {
        const q = `
            SELECT 
                (SELECT COUNT(*) FROM dbo.TRACKS) AS total_tracks,
                (SELECT COUNT(*) FROM dbo.ARTISTS) AS total_artists,
                (SELECT COUNT(*) FROM dbo.ALBUMS) AS total_albums,
                (SELECT COUNT(*) FROM dbo.USERS) AS total_users,
                (SELECT COUNT(*) FROM dbo.PLAYLISTS) AS total_playlists,
                (SELECT ISNULL(SUM(play_count), 0) FROM dbo.TRACKS) AS total_plays,
                (SELECT COUNT(*) FROM dbo.LISTENING_HISTORY) AS total_streams_logged
        `;
        const result = await query(q);
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ----------------------------------------------------------------------------
// 2. REPORTS (COMPLEX JOINS, AGGREGATIONS, WINDOW FUNCTIONS)
// ----------------------------------------------------------------------------

// Report A: Top Streamed Tracks (Billboard Style)
app.get('/api/reports/top-tracks', async (req, res) => {
    try {
        const q = `
            SELECT 
                DENSE_RANK() OVER (ORDER BY t.play_count DESC) AS rank,
                t.track_id,
                t.title AS track_title,
                ar.name AS artist_name,
                al.title AS album_title,
                g.name AS genre_name,
                t.duration_seconds,
                t.explicit,
                t.play_count,
                t.created_at
            FROM dbo.TRACKS t
            INNER JOIN dbo.ALBUMS al ON t.album_id = al.album_id
            INNER JOIN dbo.ARTISTS ar ON al.artist_id = ar.artist_id
            INNER JOIN dbo.GENRES g ON t.genre_id = g.genre_id
            ORDER BY t.play_count DESC;
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Report B: Artist Performance & Portfolio Analytics
app.get('/api/reports/artists-summary', async (req, res) => {
    try {
        const q = `
            SELECT 
                ar.artist_id,
                ar.name AS artist_name,
                ar.country,
                ar.verified,
                ar.monthly_listeners,
                COUNT(DISTINCT al.album_id) AS total_albums,
                COUNT(DISTINCT t.track_id) AS total_tracks,
                ISNULL(SUM(t.play_count), 0) AS total_catalog_streams
            FROM dbo.ARTISTS ar
            LEFT JOIN dbo.ALBUMS al ON ar.artist_id = al.artist_id
            LEFT JOIN dbo.TRACKS t ON al.album_id = t.album_id
            GROUP BY ar.artist_id, ar.name, ar.country, ar.verified, ar.monthly_listeners
            ORDER BY total_catalog_streams DESC;
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Report C: Genre Market Share & Streaming Breakdown
app.get('/api/reports/genre-analytics', async (req, res) => {
    try {
        const q = `
            SELECT 
                g.genre_id,
                g.name AS genre_name,
                g.description,
                COUNT(t.track_id) AS track_count,
                ISNULL(SUM(t.play_count), 0) AS total_streams
            FROM dbo.GENRES g
            LEFT JOIN dbo.TRACKS t ON g.genre_id = t.genre_id
            GROUP BY g.genre_id, g.name, g.description
            ORDER BY total_streams DESC;
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Report D: Real-Time Listening History & Playback Stream Log
app.get('/api/reports/listening-history', async (req, res) => {
    try {
        const q = `
            SELECT TOP 50
                h.history_id,
                u.username,
                u.subscription_tier,
                t.title AS track_title,
                ar.name AS artist_name,
                al.title AS album_title,
                h.played_at,
                h.duration_listened_seconds,
                t.duration_seconds AS track_duration,
                h.completed
            FROM dbo.LISTENING_HISTORY h
            INNER JOIN dbo.USERS u ON h.user_id = u.user_id
            INNER JOIN dbo.TRACKS t ON h.track_id = t.track_id
            INNER JOIN dbo.ALBUMS al ON t.album_id = al.album_id
            INNER JOIN dbo.ARTISTS ar ON al.artist_id = ar.artist_id
            ORDER BY h.played_at DESC;
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Report E: Playlist Directory & Curation Overview
app.get('/api/reports/playlists', async (req, res) => {
    try {
        const q = `
            SELECT 
                p.playlist_id,
                p.title,
                p.description,
                p.playlist_type,
                p.is_public,
                p.created_at,
                u.username AS owner_name,
                COUNT(pt.track_id) AS track_count,
                ISNULL(SUM(t.duration_seconds), 0) AS total_duration_seconds
            FROM dbo.PLAYLISTS p
            INNER JOIN dbo.USERS u ON p.user_id = u.user_id
            LEFT JOIN dbo.PLAYLIST_TRACK pt ON p.playlist_id = pt.playlist_id
            LEFT JOIN dbo.TRACKS t ON pt.track_id = t.track_id
            GROUP BY p.playlist_id, p.title, p.description, p.playlist_type, p.is_public, p.created_at, u.username
            ORDER BY p.created_at DESC;
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Report F: Single Playlist Track List (Sequenced)
app.get('/api/reports/playlist/:id', async (req, res) => {
    try {
        const q = `
            SELECT 
                pt.position_order,
                t.track_id,
                t.title AS track_title,
                ar.name AS artist_name,
                al.title AS album_title,
                g.name AS genre_name,
                t.duration_seconds,
                pt.added_at
            FROM dbo.PLAYLIST_TRACK pt
            INNER JOIN dbo.TRACKS t ON pt.track_id = t.track_id
            INNER JOIN dbo.ALBUMS al ON t.album_id = al.album_id
            INNER JOIN dbo.ARTISTS ar ON al.artist_id = ar.artist_id
            INNER JOIN dbo.GENRES g ON t.genre_id = g.genre_id
            WHERE pt.playlist_id = @playlist_id
            ORDER BY pt.position_order ASC;
        `;
        const result = await query(q, [
            { name: 'playlist_id', type: sql.Int, value: parseInt(req.params.id) }
        ]);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ----------------------------------------------------------------------------
// 3. FORM LOOKUPS (DROPDOWNS FOR SELECTION)
// ----------------------------------------------------------------------------
app.get('/api/lookup/artists', async (req, res) => {
    try {
        const result = await query('SELECT artist_id, name FROM dbo.ARTISTS ORDER BY name ASC');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/lookup/albums', async (req, res) => {
    try {
        const q = `
            SELECT al.album_id, al.title, ar.name AS artist_name 
            FROM dbo.ALBUMS al 
            INNER JOIN dbo.ARTISTS ar ON al.artist_id = ar.artist_id 
            ORDER BY al.title ASC
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/lookup/genres', async (req, res) => {
    try {
        const result = await query('SELECT genre_id, name FROM dbo.GENRES ORDER BY name ASC');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/lookup/users', async (req, res) => {
    try {
        const result = await query('SELECT user_id, username, email FROM dbo.USERS ORDER BY username ASC');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/lookup/tracks', async (req, res) => {
    try {
        const q = `
            SELECT t.track_id, t.title, ar.name AS artist_name, t.duration_seconds
            FROM dbo.TRACKS t
            INNER JOIN dbo.ALBUMS al ON t.album_id = al.album_id
            INNER JOIN dbo.ARTISTS ar ON al.artist_id = ar.artist_id
            ORDER BY t.title ASC
        `;
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/lookup/playlists', async (req, res) => {
    try {
        const q = 'SELECT playlist_id, title FROM dbo.PLAYLISTS ORDER BY title ASC';
        const result = await query(q);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ----------------------------------------------------------------------------
// 4. DATA INSERTION ENDPOINTS (INTERACTIVE FORMS)
// ----------------------------------------------------------------------------

// Form 1: Add Track (Fires Trigger 2 to update Album total_tracks)
app.post('/api/tracks', async (req, res) => {
    try {
        const { album_id, genre_id, title, duration_seconds, track_number, audio_url, explicit } = req.body;
        if (!album_id || !genre_id || !title || !duration_seconds || !track_number) {
            return res.status(400).json({ error: 'Please supply all required track fields.' });
        }

        const pool = await getPool();
        const request = pool.request();
        request.input('album_id', sql.Int, parseInt(album_id));
        request.input('genre_id', sql.Int, parseInt(genre_id));
        request.input('title', sql.VarChar(150), title.trim());
        request.input('duration_seconds', sql.Int, parseInt(duration_seconds));
        request.input('track_number', sql.Int, parseInt(track_number));
        request.input('audio_url', sql.VarChar(255), audio_url || 'https://cdn.musicstream.io/default.mp3');
        request.input('explicit', sql.Bit, explicit ? 1 : 0);

        await request.query(`
            INSERT INTO dbo.TRACKS (album_id, genre_id, title, duration_seconds, track_number, audio_url, explicit, play_count)
            VALUES (@album_id, @genre_id, @title, @duration_seconds, @track_number, @audio_url, @explicit, 0);
        `);

        const fetchReq = pool.request();
        fetchReq.input('album_id2', sql.Int, parseInt(album_id));
        fetchReq.input('title2', sql.VarChar(150), title.trim());
        const fetched = await fetchReq.query(
            `SELECT TOP 1 * FROM dbo.TRACKS WHERE album_id=@album_id2 AND title=@title2 ORDER BY track_id DESC`
        );

        res.status(201).json({
            message: 'Track inserted successfully! Trigger synchronized album track count.',
            track: fetched.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 2: Add Artist
app.post('/api/artists', async (req, res) => {
    try {
        const { name, bio, country, verified, monthly_listeners } = req.body;
        if (!name) {
            return res.status(400).json({ error: 'Artist name is required.' });
        }

        const pool = await getPool();
        const request = pool.request();
        request.input('name', sql.VarChar(100), name.trim());
        request.input('bio', sql.NVarChar(sql.MAX), bio || null);
        request.input('country', sql.VarChar(50), country || null);
        request.input('verified', sql.Bit, verified ? 1 : 0);
        request.input('monthly_listeners', sql.Int, parseInt(monthly_listeners) || 0);

        await request.query(`
            INSERT INTO dbo.ARTISTS (name, bio, country, verified, monthly_listeners)
            VALUES (@name, @bio, @country, @verified, @monthly_listeners);
        `);

        const fetched = await pool.request()
            .input('name2', sql.VarChar(100), name.trim())
            .query(`SELECT TOP 1 * FROM dbo.ARTISTS WHERE name=@name2 ORDER BY artist_id DESC`);

        res.status(201).json({
            message: 'Artist created successfully!',
            artist: fetched.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 3: Add Album
app.post('/api/albums', async (req, res) => {
    try {
        const { artist_id, title, release_date, album_type, cover_image_url } = req.body;
        if (!artist_id || !title || !release_date || !album_type) {
            return res.status(400).json({ error: 'All album details are required.' });
        }

        const pool = await getPool();
        const request = pool.request();
        request.input('artist_id', sql.Int, parseInt(artist_id));
        request.input('title', sql.VarChar(150), title.trim());
        request.input('release_date', sql.Date, release_date);
        request.input('album_type', sql.VarChar(20), album_type);
        request.input('cover_image_url', sql.VarChar(255), cover_image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400');

        await request.query(`
            INSERT INTO dbo.ALBUMS (artist_id, title, release_date, album_type, cover_image_url, total_tracks)
            VALUES (@artist_id, @title, @release_date, @album_type, @cover_image_url, 0);
        `);

        const fetched = await pool.request()
            .input('artist_id2', sql.Int, parseInt(artist_id))
            .input('title2', sql.VarChar(150), title.trim())
            .query(`SELECT TOP 1 * FROM dbo.ALBUMS WHERE artist_id=@artist_id2 AND title=@title2 ORDER BY album_id DESC`);

        res.status(201).json({
            message: 'Album published successfully!',
            album: fetched.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 4: Register User (Fires Trigger 3 to auto-create 'Liked Songs' playlist)
app.post('/api/users', async (req, res) => {
    try {
        const { username, email, password, subscription_tier, country, date_of_birth } = req.body;
        if (!username || !email || !password || !subscription_tier || !country || !date_of_birth) {
            return res.status(400).json({ error: 'All registration fields are required.' });
        }

        const dummyHash = '$2b$10$w8.ZqQ4/3k0F6YmF3q8Pee9qH6mQY5JzYw1A2B3C4D5E6F7G8H9I0';

        const pool = await getPool();
        const request = pool.request();
        request.input('username', sql.VarChar(50), username.trim());
        request.input('email', sql.VarChar(100), email.trim());
        request.input('password_hash', sql.VarChar(255), dummyHash);
        request.input('subscription_tier', sql.VarChar(20), subscription_tier);
        request.input('country', sql.Char(3), country.toUpperCase().trim());
        request.input('date_of_birth', sql.Date, date_of_birth);

        await request.query(`
            INSERT INTO dbo.USERS (username, email, password_hash, subscription_tier, country, date_of_birth)
            VALUES (@username, @email, @password_hash, @subscription_tier, @country, @date_of_birth);
        `);

        const fetched = await pool.request()
            .input('username2', sql.VarChar(50), username.trim())
            .query(`SELECT TOP 1 user_id, username, email, subscription_tier, country, created_at FROM dbo.USERS WHERE username=@username2 ORDER BY user_id DESC`);

        res.status(201).json({
            message: 'User registered successfully! Default "Liked Songs" library was automatically provisioned via Trigger.',
            user: fetched.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 5: Log Playback Stream (Fires Trigger 4 validation & Trigger 1 play count auto-increment)
app.post('/api/history/stream', async (req, res) => {
    try {
        const { user_id, track_id, duration_listened_seconds, completed } = req.body;
        if (!user_id || !track_id || duration_listened_seconds === undefined) {
            return res.status(400).json({ error: 'User, track, and duration are required.' });
        }

        const q = `
            INSERT INTO dbo.LISTENING_HISTORY (user_id, track_id, duration_listened_seconds, completed, played_at)
            VALUES (@user_id, @track_id, @duration_listened_seconds, @completed, GETDATE());
        `;
        await query(q, [
            { name: 'user_id', type: sql.Int, value: parseInt(user_id) },
            { name: 'track_id', type: sql.Int, value: parseInt(track_id) },
            { name: 'duration_listened_seconds', type: sql.Int, value: parseInt(duration_listened_seconds) },
            { name: 'completed', type: sql.Bit, value: completed ? 1 : 0 }
        ]);

        // Fetch updated track play count to demonstrate trigger in action
        const trackRes = await query('SELECT track_id, title, play_count FROM dbo.TRACKS WHERE track_id = @id', [
            { name: 'id', type: sql.Int, value: parseInt(track_id) }
        ]);

        res.status(201).json({
            message: 'Stream event recorded! Trigger evaluated stream eligibility and synchronized play count.',
            updatedTrack: trackRes.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 6: Create Playlist
app.post('/api/playlists', async (req, res) => {
    try {
        const { user_id, title, description, is_public, playlist_type } = req.body;
        if (!user_id || !title) {
            return res.status(400).json({ error: 'User and title are required.' });
        }

        const pool = await getPool();
        const request = pool.request();
        request.input('user_id', sql.Int, parseInt(user_id));
        request.input('title', sql.VarChar(100), title.trim());
        request.input('description', sql.NVarChar(sql.MAX), description || null);
        request.input('is_public', sql.Bit, is_public !== false ? 1 : 0);
        request.input('playlist_type', sql.VarChar(20), playlist_type || 'Custom');

        await request.query(`
            INSERT INTO dbo.PLAYLISTS (user_id, title, description, is_public, playlist_type)
            VALUES (@user_id, @title, @description, @is_public, @playlist_type);
        `);

        const fetched = await pool.request()
            .input('user_id2', sql.Int, parseInt(user_id))
            .input('title2', sql.VarChar(100), title.trim())
            .query(`SELECT TOP 1 * FROM dbo.PLAYLISTS WHERE user_id=@user_id2 AND title=@title2 ORDER BY playlist_id DESC`);

        res.status(201).json({
            message: 'Playlist created successfully!',
            playlist: fetched.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Form 7: Add Track to Playlist
app.post('/api/playlists/:id/tracks', async (req, res) => {
    try {
        const playlist_id = parseInt(req.params.id);
        const { track_id, position_order } = req.body;

        if (!playlist_id || !track_id) {
            return res.status(400).json({ error: 'Playlist ID and Track ID are required.' });
        }

        // Determine next position if not specified
        let nextPos = position_order;
        if (!nextPos) {
            const posRes = await query('SELECT ISNULL(MAX(position_order), 0) + 1 AS next_pos FROM dbo.PLAYLIST_TRACK WHERE playlist_id = @pid', [
                { name: 'pid', type: sql.Int, value: playlist_id }
            ]);
            nextPos = posRes.recordset[0].next_pos;
        }

        const q = `
            INSERT INTO dbo.PLAYLIST_TRACK (playlist_id, track_id, position_order)
            VALUES (@playlist_id, @track_id, @position_order);
        `;
        await query(q, [
            { name: 'playlist_id', type: sql.Int, value: playlist_id },
            { name: 'track_id', type: sql.Int, value: parseInt(track_id) },
            { name: 'position_order', type: sql.Int, value: parseInt(nextPos) }
        ]);

        res.status(201).json({
            message: `Track added to playlist at sequence position ${nextPos}!`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ----------------------------------------------------------------------------
// Start Server
// ----------------------------------------------------------------------------
app.listen(PORT, () => {
    console.log(`================================================================`);
    console.log(`🎵 Music Streaming Platform DBMS Server listening on port ${PORT}`);
    console.log(`👉 Open http://localhost:${PORT} in your web browser`);
    console.log(`================================================================`);
});
