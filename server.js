
const express = require('express');
const app = express();

app.use(express.json());

let users = [
    { id: '1', name: 'Alice', email: 'alice@example.com' },
    { id: '2', name: 'Bob', email: 'bob@example.com' }
];

let articles = [
    { id: '1', title: 'Hello', content: 'Hello world', authorId: '1' },
    { id: '2', title: 'Node Tips', content: 'Use Express', authorId: '2' }
];

function successResponse(data) {
    return { status: 'success', data };
}
function errorResponse(code, message) {
    return { status: 'error', error: { code, message } };
}

app.use((req, res, next) => {
    const now = new Date().toISOString();
    console.log(`[${now}] ${req.method} ${req.originalUrl} - body: ${JSON.stringify(req.body)}`);
    next();
});

function validateUser(req, res, next) {
    const { name, email } = req.body || {};
    if (!name || !email) {

        return res.status(400).json(errorResponse(400, 'name and email are required'));
    }
    next();
}

app.post('/users', validateUser, (req, res, next) => {
    try {
        const { name, email } = req.body;

        if (email === 'trigger500@example.com') throw new Error('simulated DB failure');

        const id = String(Date.now());
        const newUser = { id, name, email };
        users.push(newUser);
        return res.status(201).json(successResponse({ user: newUser }));
    } catch (err) {
        next(err);
    }
});

app.post('/articles', (req, res, next) => {
    try {
        const { title, content, authorId } = req.body || {};

        if (!title || !content || !authorId) {
            return res.status(422).json(errorResponse(422, 'title, content, authorId are required'));
        }

        if (title === 'trigger500') throw new Error('simulated article DB failure');

        const id = String(Date.now());
        const article = { id, title, content, authorId };
        articles.push(article);
        return res.status(201).json(successResponse({ article }));
    } catch (err) {
        next(err);
    }
});

app.get('/users', (req, res) => {
    return res.status(200).json(successResponse({ users }));
});

app.get('/articles/:id', (req, res) => {
    const { id } = req.params;
    if (req.query.service === 'down') {
        return res.status(503).json(errorResponse(503, 'Service temporarily unavailable (simulated)'));
    }
    const article = articles.find(a => a.id === id);
    if (!article) {
        return res.status(404).json(errorResponse(404, 'Article not found'));
    }
    return res.status(200).json(successResponse({ article }));
});

app.put('/users/:id', (req, res) => {
    const { id } = req.params;
    const { name, email } = req.body || {};
    if (!name && !email) {
        return res.status(400).json(errorResponse(400, 'At least one of name or email must be provided'));
    }
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return res.status(404).json(errorResponse(404, 'User not found'));
    users[idx] = { ...users[idx], ...(name ? { name } : {}), ...(email ? { email } : {}) };
    return res.status(200).json(successResponse({ user: users[idx] }));
});

app.put('/articles/:id', (req, res) => {
    const { id } = req.params;
    const { title, content } = req.body || {};
    const idx = articles.findIndex(a => a.id === id);
    if (idx === -1) return res.status(404).json(errorResponse(404, 'Article not found'));
    articles[idx] = { ...articles[idx], ...(title ? { title } : {}), ...(content ? { content } : {}) };
    return res.status(200).json(successResponse({ article: articles[idx] }));
});

app.delete('/users/:id', (req, res) => {
    const { id } = req.params;
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return res.status(404).json(errorResponse(404, 'User not found'));
    users.splice(idx, 1);

    return res.status(204).send();
});

app.delete('/articles/:id', (req, res, next) => {
    try {
        const { id } = req.params;
        if (id === '0') throw new Error('simulated deletion DB failure');
        const idx = articles.findIndex(a => a.id === id);
        if (idx === -1) return res.status(404).json(errorResponse(404, 'Article not found'));
        const deleted = articles.splice(idx, 1)[0];
        return res.status(200).json(successResponse({ deleted }));
    } catch (err) {
        next(err);
    }
});

app.use((err, req, res, next) => {
    console.error('Unhandled error:', err && err.stack ? err.stack : err);

    const status = err && err.status && Number.isInteger(err.status) ? err.status : 500;
    const message = err && err.message ? err.message : 'Internal Server Error';
    return res.status(status).json(errorResponse(status, message));
});

app.use((req, res) => {
    return res.status(404).json(errorResponse(404, 'Endpoint not found'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`API server listening on port ${PORT}`);
});
