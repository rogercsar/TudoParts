const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const { readDb: readJsonDb, writeDb: writeJsonDb } = require('../../data/db');

require('dotenv').config();

const DATABASE_URL = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/tudoparts';

let pool = null;
let usePostgres = false;

// Inicializa conexão com PostgreSQL se configurado e disponível
async function initDb() {
  try {
    pool = new Pool({
      connectionString: DATABASE_URL,
      connectionTimeoutMillis: 2000,
    });

    const client = await pool.connect();
    console.log('✓ PostgreSQL Conectado com Sucesso:', DATABASE_URL.replace(/:[^:]*@/, ':****@'));
    usePostgres = true;

    // Executa schema SQL
    const schemaSqlPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaSqlPath)) {
      const sql = fs.readFileSync(schemaSqlPath, 'utf8');
      await client.query(sql);
      console.log('✓ Tabelas e índices do PostgreSQL verificados.');
    }

    client.release();
  } catch (err) {
    console.warn('⚠️  PostgreSQL não disponível no momento (' + err.message + ').');
    console.log('ℹ️  Utilizando camada de dados resiliente (Local Store JSON).');
    usePostgres = false;
  }
}

// Inicializa tentativa de conexão
initDb();

module.exports = {
  isPostgresActive: () => usePostgres,
  getPool: () => pool,
  readDb: readJsonDb,
  writeDb: writeJsonDb
};

