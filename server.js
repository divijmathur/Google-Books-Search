const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const app = express();
const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/books_db');
const db = client.db();
const jokes = db.collection('jokes');

app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));

async function findBooks(query) {
    const url = new URL('https://www.googleapis.com/books/v1/volumes');
    url.searchParams.set('q', query);
    const result = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
    if (!result.ok) throw new Error('Lookup failed');
    return result.json();
}

app.get('/', async (req, res) => {
    res.json(JSON.stringify(await findBooks('1984')));
});

app.post(['/getBookInfo', '/books'], async (req, res) => {
    const book = req.body?.book;
    if (typeof book !== 'string' || !book.trim() || book.length > 512) return res.sendStatus(400);
    const result = await findBooks(book);
    if (req.path === '/getBookInfo') return res.json(result);
    const items = result.items || [];
    const records = items.map(item => ({
        description: item.searchInfo?.textSnippet,
        title: item.volumeInfo?.title,
        authors: item.volumeInfo?.authors,
        image: item.volumeInfo?.imageLinks?.thumbnail,
        link: item.saleInfo?.buyLink
    }));
    if (records.length) await db.collection('books').insertMany(records);
    res.json({ succes: true, success: true, data: items });
});

app.param('id', (req, res, next, id) => {
    if (!ObjectId.isValid(id)) return res.sendStatus(400);
    req.filter = { _id: new ObjectId(id) };
    next();
});

app.get('/jokes/:id', async (req, res) => {
    res.json(await jokes.find(req.filter).toArray());
});

app.delete('/jokes/:id', async (req, res) => {
    await jokes.deleteOne(req.filter);
    res.json(req.params.id);
});

app.put('/jokes/:id', async (req, res) => {
    const name = req.body?.name;
    if (typeof name !== 'string' || name.length > 1000) return res.sendStatus(400);
    res.json(await jokes.findOneAndUpdate(req.filter, { $set: { name } }, { returnDocument: 'after' }));
});

app.put('/jokes/votes/:id/:direction', async (req, res) => {
    if (!['up', 'down'].includes(req.params.direction)) return res.sendStatus(400);
    const votes = req.params.direction === 'up' ? 1 : -1;
    res.json(await jokes.findOneAndUpdate(req.filter, { $inc: { votes } }, { returnDocument: 'after' }));
});

app.use((err, req, res, next) => {
    res.sendStatus(err.status === 400 ? 400 : 502);
});

if (require.main === module) app.listen(process.env.PORT || 3001);
module.exports = app;
