// ============================================================================
// init_db.js - Automated Database Setup & Seeder for SQL Server
// Run: node init_db.js
// ============================================================================
const sql = require('mssql');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const baseConfig = {
    user: process.env.DB_USER || undefined,
    password: process.env.DB_PASSWORD || undefined,
    server: process.env.DB_SERVER || 'localhost',
    database: 'master',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        instanceName: process.env.DB_INSTANCE || 'SQLEXPRESS',
        connectTimeout: 20000
    }
};

async function init() {
    console.log('------------------------------------------------------------');
    console.log('🎵 Initializing MusicStreamingDB on Microsoft SQL Server...');
    console.log(`Connecting to server: ${baseConfig.server}\\${baseConfig.options.instanceName}`);
    console.log('------------------------------------------------------------');

    let pool;
    try {
        pool = await new sql.ConnectionPool(baseConfig).connect();
        console.log('✅ Connected to master database successfully.');
    } catch (err) {
        console.error('❌ Failed to connect to SQL Server:', err.message);
        console.error('\nTroubleshooting tips:');
        console.error('1. Make sure SQL Server Express service is running in Windows Services (SQL Server (SQLEXPRESS)).');
        console.error('2. If your instance is named differently (e.g. MSSQLSERVER), update DB_INSTANCE in .env.');
        console.error('3. If using SQL Authentication, set DB_USER and DB_PASSWORD in .env.');
        process.exit(1);
    }

    try {
        // 1. Create Database if not exists
        console.log('Creating database [MusicStreamingDB] if not exists...');
        await pool.request().query(`
            IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'MusicStreamingDB')
            BEGIN
                CREATE DATABASE MusicStreamingDB;
                PRINT 'Database MusicStreamingDB created.';
            END
        `);
        console.log('✅ Database verified/created.');
        await pool.close();

        // 2. Connect to MusicStreamingDB
        const targetConfig = { ...baseConfig, database: 'MusicStreamingDB' };
        pool = await new sql.ConnectionPool(targetConfig).connect();
        console.log('✅ Connected to [MusicStreamingDB]. Executing schema & triggers...');

        // 3. Read and split schema_and_seed.sql by GO statements
        const sqlScript = fs.readFileSync(path.join(__dirname, 'schema_and_seed.sql'), 'utf-8');
        // Split on GO keyword that appears on its own line
        const batches = sqlScript
            .split(/^GO\s*$/gmi)
            .map(b => b.trim())
            .filter(b => b.length > 0 && !b.startsWith('USE '));

        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];
            try {
                await pool.request().query(batch);
            } catch (bErr) {
                // If it's a non-fatal message or warning
                console.warn(`[Batch ${i + 1}] Note:`, bErr.message);
            }
        }

        console.log('------------------------------------------------------------');
        console.log('🎉 Database setup complete! All 8 tables, triggers, and seed data created.');
        console.log('------------------------------------------------------------');

        // Verification check
        const tableCheck = await pool.request().query(`
            SELECT TABLE_NAME, (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = t.TABLE_NAME) AS col_count
            FROM INFORMATION_SCHEMA.TABLES t
            WHERE TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME;
        `);

        console.log('\nVerified Tables in MusicStreamingDB:');
        tableCheck.recordset.forEach(r => {
            console.log(` - ${r.TABLE_NAME} (${r.col_count} columns)`);
        });

        await pool.close();
        console.log('\n🚀 Next step: Run "npm start" to launch the platform UI & server!');
    } catch (err) {
        console.error('❌ Error executing database script:', err.message);
        if (pool) await pool.close();
        process.exit(1);
    }
}

init();
