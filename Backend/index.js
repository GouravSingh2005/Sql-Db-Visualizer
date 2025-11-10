import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import { parseSqlDDL } from './parsers/sqlParser.js';


const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '1mb' }));


app.post('/api/parse-sql', async (req, res) => {
const { sql } = req.body;
if (!sql) return res.status(400).json({ error: 'No SQL provided' });
try {
const parsed = parseSqlDDL(sql);
return res.json({ success: true, schema: parsed });
} catch (err) {
console.error(err);
return res.status(500).json({ success: false, error: err.message });
}
});


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));