-- ============================================================================
-- Music Streaming Platform Database System (Spotify-Style)
-- Course: Database Systems (SP25-BSE-044 - Usman Mubarak)
-- Engine: Microsoft SQL Server (Transact-SQL)
-- Architecture: 3NF Normalized, 8 Tables, Constraints, & Automated Triggers
-- ============================================================================

-- 1. DATABASE CREATION
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'MusicStreamingDB')
BEGIN
    CREATE DATABASE MusicStreamingDB;
END;
GO

USE MusicStreamingDB;
GO

-- 2. DROP EXISTING TRIGGERS & TABLES (Reverse Dependency Order)
IF OBJECT_ID('trg_validate_stream_duration', 'TR') IS NOT NULL DROP TRIGGER trg_validate_stream_duration;
IF OBJECT_ID('trg_after_listening_history_insert', 'TR') IS NOT NULL DROP TRIGGER trg_after_listening_history_insert;
IF OBJECT_ID('trg_update_album_track_count', 'TR') IS NOT NULL DROP TRIGGER trg_update_album_track_count;
IF OBJECT_ID('trg_create_default_user_library', 'TR') IS NOT NULL DROP TRIGGER trg_create_default_user_library;
GO

IF OBJECT_ID('dbo.LISTENING_HISTORY', 'U') IS NOT NULL DROP TABLE dbo.LISTENING_HISTORY;
IF OBJECT_ID('dbo.PLAYLIST_TRACK', 'U') IS NOT NULL DROP TABLE dbo.PLAYLIST_TRACK;
IF OBJECT_ID('dbo.PLAYLISTS', 'U') IS NOT NULL DROP TABLE dbo.PLAYLISTS;
IF OBJECT_ID('dbo.TRACKS', 'U') IS NOT NULL DROP TABLE dbo.TRACKS;
IF OBJECT_ID('dbo.GENRES', 'U') IS NOT NULL DROP TABLE dbo.GENRES;
IF OBJECT_ID('dbo.ALBUMS', 'U') IS NOT NULL DROP TABLE dbo.ALBUMS;
IF OBJECT_ID('dbo.ARTISTS', 'U') IS NOT NULL DROP TABLE dbo.ARTISTS;
IF OBJECT_ID('dbo.USERS', 'U') IS NOT NULL DROP TABLE dbo.USERS;
GO

-- ============================================================================
-- 3. TABLE DEFINITIONS (8 TABLES IN 3NF)
-- ============================================================================

-- Table 1: USERS
CREATE TABLE dbo.USERS (
    user_id INT IDENTITY(1,1) PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    subscription_tier VARCHAR(20) NOT NULL DEFAULT 'Free'
        CONSTRAINT CK_Users_SubscriptionTier CHECK (subscription_tier IN ('Free', 'Premium', 'Family', 'Student')),
    country CHAR(3) NOT NULL,
    date_of_birth DATE NOT NULL
        CONSTRAINT CK_Users_DOB CHECK (date_of_birth <= CAST(GETDATE() AS DATE)),
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Table 2: ARTISTS
CREATE TABLE dbo.ARTISTS (
    artist_id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    bio NVARCHAR(MAX) NULL,
    country VARCHAR(50) NULL,
    verified BIT NOT NULL DEFAULT 0,
    monthly_listeners INT NOT NULL DEFAULT 0
        CONSTRAINT CK_Artists_MonthlyListeners CHECK (monthly_listeners >= 0),
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Table 3: ALBUMS
CREATE TABLE dbo.ALBUMS (
    album_id INT IDENTITY(1,1) PRIMARY KEY,
    artist_id INT NOT NULL
        CONSTRAINT FK_Albums_Artist FOREIGN KEY REFERENCES dbo.ARTISTS(artist_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    release_date DATE NOT NULL,
    album_type VARCHAR(20) NOT NULL DEFAULT 'Album'
        CONSTRAINT CK_Albums_Type CHECK (album_type IN ('Album', 'Single', 'EP', 'Compilation')),
    cover_image_url VARCHAR(255) NULL,
    total_tracks INT NOT NULL DEFAULT 0
        CONSTRAINT CK_Albums_TotalTracks CHECK (total_tracks >= 0),
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Table 4: GENRES
CREATE TABLE dbo.GENRES (
    genre_id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Table 5: TRACKS
CREATE TABLE dbo.TRACKS (
    track_id INT IDENTITY(1,1) PRIMARY KEY,
    album_id INT NOT NULL
        CONSTRAINT FK_Tracks_Album FOREIGN KEY REFERENCES dbo.ALBUMS(album_id) ON DELETE CASCADE,
    genre_id INT NOT NULL
        CONSTRAINT FK_Tracks_Genre FOREIGN KEY REFERENCES dbo.GENRES(genre_id) ON DELETE NO ACTION,
    title VARCHAR(150) NOT NULL,
    duration_seconds INT NOT NULL
        CONSTRAINT CK_Tracks_Duration CHECK (duration_seconds > 0),
    track_number INT NOT NULL
        CONSTRAINT CK_Tracks_Number CHECK (track_number > 0),
    audio_url VARCHAR(255) NOT NULL,
    explicit BIT NOT NULL DEFAULT 0,
    play_count BIGINT NOT NULL DEFAULT 0
        CONSTRAINT CK_Tracks_PlayCount CHECK (play_count >= 0),
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT UQ_Album_TrackNumber UNIQUE (album_id, track_number)
);
GO

-- Table 6: PLAYLISTS
CREATE TABLE dbo.PLAYLISTS (
    playlist_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL
        CONSTRAINT FK_Playlists_User FOREIGN KEY REFERENCES dbo.USERS(user_id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description NVARCHAR(MAX) NULL,
    is_public BIT NOT NULL DEFAULT 1,
    playlist_type VARCHAR(20) NOT NULL DEFAULT 'Custom'
        CONSTRAINT CK_Playlists_Type CHECK (playlist_type IN ('Custom', 'Liked_Songs', 'Algorithmic')),
    created_at DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Table 7: PLAYLIST_TRACK (Junction Table M:N)
CREATE TABLE dbo.PLAYLIST_TRACK (
    playlist_id INT NOT NULL
        CONSTRAINT FK_PlaylistTrack_Playlist FOREIGN KEY REFERENCES dbo.PLAYLISTS(playlist_id) ON DELETE CASCADE,
    track_id INT NOT NULL
        CONSTRAINT FK_PlaylistTrack_Track FOREIGN KEY REFERENCES dbo.TRACKS(track_id) ON DELETE CASCADE,
    position_order INT NOT NULL
        CONSTRAINT CK_PlaylistTrack_Position CHECK (position_order > 0),
    added_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_PlaylistTrack PRIMARY KEY (playlist_id, track_id),
    CONSTRAINT UQ_Playlist_Position UNIQUE (playlist_id, position_order)
);
GO

-- Table 8: LISTENING_HISTORY (Append-only Streaming Telemetry)
CREATE TABLE dbo.LISTENING_HISTORY (
    history_id BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL
        CONSTRAINT FK_History_User FOREIGN KEY REFERENCES dbo.USERS(user_id) ON DELETE CASCADE,
    track_id INT NOT NULL
        CONSTRAINT FK_History_Track FOREIGN KEY REFERENCES dbo.TRACKS(track_id) ON DELETE CASCADE,
    played_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    duration_listened_seconds INT NOT NULL
        CONSTRAINT CK_History_Duration CHECK (duration_listened_seconds >= 0),
    completed BIT NOT NULL DEFAULT 0
);
GO

-- ============================================================================
-- 4. AUTOMATED BUSINESS TRIGGERS
-- ============================================================================

-- Trigger 1: Increment Track Play Count upon Qualifying Stream (>= 30s or Completed)
CREATE TRIGGER dbo.trg_after_listening_history_insert
ON dbo.LISTENING_HISTORY
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE t
    SET play_count = t.play_count + 1
    FROM dbo.TRACKS t
    INNER JOIN inserted i ON t.track_id = i.track_id
    WHERE i.completed = 1 OR i.duration_listened_seconds >= 30;
END;
GO

-- Trigger 2: Synchronize Album Total Tracks on Track Add/Remove
CREATE TRIGGER dbo.trg_update_album_track_count
ON dbo.TRACKS
AFTER INSERT, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    WITH AffectedAlbums AS (
        SELECT album_id FROM inserted
        UNION
        SELECT album_id FROM deleted
    )
    UPDATE a
    SET total_tracks = ISNULL((SELECT COUNT(*) FROM dbo.TRACKS t WHERE t.album_id = a.album_id), 0)
    FROM dbo.ALBUMS a
    INNER JOIN AffectedAlbums aa ON a.album_id = aa.album_id;
END;
GO

-- Trigger 3: Automatically initialize 'Liked Songs' system playlist for new users
CREATE TRIGGER dbo.trg_create_default_user_library
ON dbo.USERS
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.PLAYLISTS (user_id, title, description, is_public, playlist_type)
    SELECT user_id, 'Liked Songs', 'Your default saved library for favorite tracks.', 0, 'Liked_Songs'
    FROM inserted;
END;
GO

-- Trigger 4: Guard - validate stream duration does not exceed actual track length
CREATE TRIGGER dbo.trg_validate_stream_duration
ON dbo.LISTENING_HISTORY
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (
        SELECT 1
        FROM inserted i
        INNER JOIN dbo.TRACKS t ON i.track_id = t.track_id
        WHERE i.duration_listened_seconds > t.duration_seconds
    )
    BEGIN
        RAISERROR ('Playback duration cannot exceed the physical track duration.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    INSERT INTO dbo.LISTENING_HISTORY (user_id, track_id, played_at, duration_listened_seconds, completed)
    SELECT user_id, track_id, ISNULL(played_at, GETDATE()), duration_listened_seconds, completed
    FROM inserted;
END;
GO

-- ============================================================================
-- 5. COMPREHENSIVE SEED DATA
-- ============================================================================

-- Genres
INSERT INTO dbo.GENRES (name, description) VALUES
('Pop', 'Mainstream catchy melodic contemporary music'),
('Rock', 'Guitar-driven dynamic rock and alternative music'),
('Hip-Hop', 'Rhythmic beats, lyrical rhyming, and urban street culture'),
('Sufi Rock', 'Spiritual lyrical poetry fused with modern rock arrangements'),
('Electronic', 'Synthesizer and digital electronic dance music'),
('R&B', 'Rhythm and blues, soul, and vocal harmony');
GO

-- Artists
INSERT INTO dbo.ARTISTS (name, bio, country, verified, monthly_listeners) VALUES
('Atif Aslam', 'Iconic Pakistani playback singer, songwriter and rock vocalist.', 'Pakistan', 1, 14200000),
('The Weeknd', 'Canadian singer, songwriter, and record producer known for sonic versatility.', 'Canada', 1, 108500000),
('Taylor Swift', 'Grammy-winning American singer-songwriter spanning pop, country, and indie.', 'United States', 1, 102000000),
('Coldplay', 'British rock band formed in London, known for soaring stadium anthems.', 'United Kingdom', 1, 84000000),
('Strings', 'Legendary Pakistani pop/rock band pioneers of Eastern melody.', 'Pakistan', 1, 2300000);
GO

-- Albums
-- Note: total_tracks is initially 0 and will be auto-calculated by Trigger 2 when tracks are inserted!
INSERT INTO dbo.ALBUMS (artist_id, title, release_date, album_type, cover_image_url) VALUES
(1, 'Jal Pari', '2004-07-17', 'Album', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400'),
(1, 'Doorie', '2006-12-20', 'Album', 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400'),
(2, 'After Hours', '2020-03-20', 'Album', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400'),
(3, '1989 (Taylor''s Version)', '2023-10-27', 'Album', 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400'),
(4, 'A Head Full of Dreams', '2015-12-04', 'Album', 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=400');
GO

-- Tracks
INSERT INTO dbo.TRACKS (album_id, genre_id, title, duration_seconds, track_number, audio_url, explicit, play_count) VALUES
-- Jal Pari (Album 1)
(1, 4, 'Aadat (Deep)', 268, 1, 'https://cdn.example.com/audio/aadat.mp3', 0, 18450000),
(1, 4, 'Bheegi Yaadein', 245, 2, 'https://cdn.example.com/audio/bheegi-yaadein.mp3', 0, 12200000),
(1, 1, 'Woh Lamhey', 280, 3, 'https://cdn.example.com/audio/woh-lamhey.mp3', 0, 21900000),

-- Doorie (Album 2)
(2, 1, 'Doorie', 290, 1, 'https://cdn.example.com/audio/doorie.mp3', 0, 34500000),
(2, 1, 'Kuch Is Tarah', 313, 2, 'https://cdn.example.com/audio/kuch-is-tarah.mp3', 0, 41200000),
(2, 4, 'Mahi Ve', 240, 3, 'https://cdn.example.com/audio/mahi-ve.mp3', 0, 9800000),

-- After Hours (Album 3)
(3, 1, 'Blinding Lights', 200, 1, 'https://cdn.example.com/audio/blinding-lights.mp3', 0, 142000000),
(3, 6, 'Save Your Tears', 215, 2, 'https://cdn.example.com/audio/save-your-tears.mp3', 0, 98000000),
(3, 6, 'In Your Eyes', 237, 3, 'https://cdn.example.com/audio/in-your-eyes.mp3', 0, 52000000),

-- 1989 (Taylor's Version) (Album 4)
(4, 1, 'Blank Space', 231, 1, 'https://cdn.example.com/audio/blank-space.mp3', 0, 115000000),
(4, 1, 'Style', 231, 2, 'https://cdn.example.com/audio/style.mp3', 0, 89000000),
(4, 1, 'Wildest Dreams', 220, 3, 'https://cdn.example.com/audio/wildest-dreams.mp3', 0, 77000000),

-- A Head Full of Dreams (Album 5)
(5, 2, 'Adventure of a Lifetime', 263, 1, 'https://cdn.example.com/audio/adventure.mp3', 0, 68000000),
(5, 1, 'Hymn for the Weekend', 258, 2, 'https://cdn.example.com/audio/hymn.mp3', 0, 88000000);
GO

-- Users (Notice: Trigger 3 will automatically insert 'Liked Songs' playlist for each user!)
INSERT INTO dbo.USERS (username, email, password_hash, subscription_tier, country, date_of_birth) VALUES
('usman_dev', 'usman.mubarak@dbproject.com', '$2b$10$w8.ZqQ4/3k0F6YmF3q8Pee9qH6mQY5JzYw1A2B3C4D5E6F7G8H9I0', 'Premium', 'PAK', '2004-05-14'),
('sarah_listener', 'sarah.k@musicstream.io', '$2b$10$x8.ZqQ4/3k0F6YmF3q8Pee9qH6mQY5JzYw1A2B3C4D5E6F7G8H9I0', 'Free', 'USA', '2001-11-20'),
('ali_sound', 'ali.sound@soundlab.pk', '$2b$10$y8.ZqQ4/3k0F6YmF3q8Pee9qH6mQY5JzYw1A2B3C4D5E6F7G8H9I0', 'Student', 'PAK', '2003-08-09'),
('elena_groove', 'elena.g@groove.de', '$2b$10$z8.ZqQ4/3k0F6YmF3q8Pee9qH6mQY5JzYw1A2B3C4D5E6F7G8H9I0', 'Family', 'DEU', '1998-03-25');
GO

-- Custom Playlists
INSERT INTO dbo.PLAYLISTS (user_id, title, description, is_public, playlist_type) VALUES
(1, 'Late Night Coding Sessions', 'Deep focus synth, lo-fi and sufi rock ballads.', 1, 'Custom'),
(1, 'Best of Pakistani Rock', 'Classics from Atif Aslam, Strings, and Vital Signs.', 1, 'Custom'),
(2, 'Global Pop Sensations', 'Top trending billboard pop worldwide.', 1, 'Custom');
GO

-- Playlist Tracks (M:N)
-- For Playlist 1 (Late Night Coding Sessions)
INSERT INTO dbo.PLAYLIST_TRACK (playlist_id, track_id, position_order) VALUES
(1, 1, 1),
(1, 7, 2),
(1, 8, 3),
(1, 13, 4);

-- For Playlist 2 (Best of Pakistani Rock)
INSERT INTO dbo.PLAYLIST_TRACK (playlist_id, track_id, position_order) VALUES
(2, 1, 1),
(2, 2, 2),
(2, 3, 3),
(2, 4, 4),
(2, 5, 5);

-- For Playlist 3 (Global Pop Sensations)
INSERT INTO dbo.PLAYLIST_TRACK (playlist_id, track_id, position_order) VALUES
(3, 7, 1),
(3, 8, 2),
(3, 10, 3),
(3, 11, 4),
(3, 14, 5);

-- Listening History (Streams)
-- Trigger 1 will automatically fire and update TRACKS.play_count when qualifying
INSERT INTO dbo.LISTENING_HISTORY (user_id, track_id, duration_listened_seconds, completed, played_at) VALUES
(1, 7, 200, 1, DATEADD(MINUTE, -120, GETDATE())),
(1, 8, 215, 1, DATEADD(MINUTE, -90, GETDATE())),
(1, 1, 268, 1, DATEADD(MINUTE, -50, GETDATE())),
(2, 7, 180, 0, DATEADD(MINUTE, -40, GETDATE())),
(2, 10, 231, 1, DATEADD(MINUTE, -20, GETDATE())),
(3, 4, 290, 1, DATEADD(MINUTE, -15, GETDATE())),
(3, 5, 313, 1, DATEADD(MINUTE, -5, GETDATE())),
(4, 13, 263, 1, DATEADD(MINUTE, -2, GETDATE()));
GO

PRINT '>>> MusicStreamingDB schema, triggers, and seed data created successfully! <<<';
GO
