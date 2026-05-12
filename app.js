import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import sqlite3 from 'sqlite3';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';
import recordsRouter from './routes/records.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const dbDirectory = path.join(__dirname, 'db');
const dbPath = path.join(dbDirectory, 'sqlite.db');

fs.mkdirSync(dbDirectory, { recursive: true });

const db = new sqlite3.Database(dbPath, (error) => {
	if (error) {
		console.error(`Failed to open SQLite database at ${dbPath}:`, error.message);
		return;
	}

	console.log(`SQLite database opened successfully at ${dbPath}`);
});

db.serialize(() => {
	db.run(
		`CREATE TABLE IF NOT EXISTS price_records (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			record_date TEXT NOT NULL,
			product_name TEXT NOT NULL,
			product_price REAL NOT NULL,
			created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
		)`,
		(error) => {
			if (error) {
				console.error('Failed to initialize price_records table:', error.message);
				return;
			}

			console.log('price_records table is ready');
		}
	);
});

app.locals.db = db;

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/api/records', recordsRouter);

export default app;
