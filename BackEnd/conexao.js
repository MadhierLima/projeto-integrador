require('dotenv').config();

const mysql = require('mysql2/promise');

const conexao = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    timezone: '-03:00',

    waitForConnections: true,
    ssl: process.env.DB_SSL === 'true'
        ? { minVersion: 'TLSv1.2' }
        : undefined,
    connectionLimit: 10,
    queueLimit: 0
});

conexao.on('connection', (connection) => {
    connection.query("SET time_zone = '-03:00'");
});

module.exports = conexao;