// ============================================================================
// db.js - SQL Server Connection Pool & Query Helper (Windows Integrated Auth)
// ============================================================================
const sql = require('mssql/msnodesqlv8');
require('dotenv').config();

const connectionString = process.env.DB_CONNECTION_STRING || 
    'Driver={ODBC Driver 18 for SQL Server};Server=localhost;Database=MusicStreamingDB;Trusted_Connection=yes;TrustServerCertificate=yes;';

const config = {
    connectionString: connectionString,
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

let poolPromise = null;

async function getPool() {
    if (!poolPromise) {
        poolPromise = new sql.ConnectionPool(config)
            .connect()
            .then(pool => {
                console.log(`[SQL Server] Connected successfully to MusicStreamingDB via Windows Authentication!`);
                return pool;
            })
            .catch(err => {
                console.error('[SQL Server] Connection error:', err.message);
                poolPromise = null;
                throw err;
            });
    }
    return poolPromise;
}

module.exports = {
    sql,
    getPool,
    query: async (text, params = []) => {
        const pool = await getPool();
        const request = pool.request();
        params.forEach(p => {
            request.input(p.name, p.type, p.value);
        });
        return request.query(text);
    }
};
