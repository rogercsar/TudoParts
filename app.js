/**
 * TudoParts & Cia - Entrypoint Oficial para Hospedagem Locaweb
 * Compatível com Phusion Passenger, cPanel Node.js Selector, PM2 e Docker.
 */
require('dotenv').config();
const app = require('./server');

module.exports = app;

