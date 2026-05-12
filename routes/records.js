import express from 'express';

const router = express.Router();

function getDatabase(req) {
	return req.app.locals.db;
}

function runQuery(db, sql, params = []) {
	return new Promise((resolve, reject) => {
		db.run(sql, params, function(error) {
			if (error) {
				reject(error);
				return;
			}

			resolve(this);
		});
	});
}

function allQuery(db, sql, params = []) {
	return new Promise((resolve, reject) => {
		db.all(sql, params, (error, rows) => {
			if (error) {
				reject(error);
				return;
			}

			resolve(rows);
		});
	});
}

router.get('/', async (req, res) => {
	try {
		const db = getDatabase(req);
		const { keyword = '', startDate = '', endDate = '' } = req.query;
		const conditions = [];
		const params = [];

		if (keyword.trim()) {
			conditions.push('(record_date LIKE ? OR product_name LIKE ?)');
			params.push(`%${keyword.trim()}%`, `%${keyword.trim()}%`);
		}

		if (startDate.trim()) {
			conditions.push('record_date >= ?');
			params.push(startDate.trim());
		}

		if (endDate.trim()) {
			conditions.push('record_date <= ?');
			params.push(endDate.trim());
		}

		const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
		const rows = await allQuery(
			db,
			`SELECT id, record_date, product_name, product_price, created_at
			 FROM price_records
			 ${whereClause}
			 ORDER BY record_date DESC, id DESC`,
			params
		);

		res.json({ data: rows });
	} catch (error) {
		res.status(500).json({ message: '查詢資料失敗', error: error.message });
	}
});

router.post('/', async (req, res) => {
	try {
		const db = getDatabase(req);
		const { recordDate, productName, productPrice } = req.body;

		if (!recordDate || !productName || productPrice === undefined || productPrice === null || productPrice === '') {
			res.status(400).json({ message: '日期、商品名稱、商品價格都必須填寫' });
			return;
		}

		const parsedPrice = Number(productPrice);

		if (Number.isNaN(parsedPrice)) {
			res.status(400).json({ message: '商品價格必須是數字' });
			return;
		}

		const result = await runQuery(
			db,
			`INSERT INTO price_records (record_date, product_name, product_price)
			 VALUES (?, ?, ?)`,
			[recordDate, productName.trim(), parsedPrice]
		);

		res.status(201).json({
			message: '新增成功',
			data: {
				id: result.lastID,
				recordDate,
				productName: productName.trim(),
				productPrice: parsedPrice
			}
		});
	} catch (error) {
		res.status(500).json({ message: '新增資料失敗', error: error.message });
	}
});

export default router;