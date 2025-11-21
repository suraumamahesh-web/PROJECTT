const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

mongoose.connect('mongodb://localhost:27017/facultymovements');

const requestSchema = new mongoose.Schema({
    facultyId: String,
    facultyName: String,
    department: String,
    contactNumber: String,
    permissions: Array,
    permissionDetails: Object,
    reason: String,
    status: { type: String, default: 'pending' },
    submittedAt: { type: Date, default: Date.now },
    message: String,
});

const Request = mongoose.model('Request', requestSchema);

app.post('/api/requests', async (req, res) => {
    try {
        const request = new Request(req.body);
        await request.save();
        res.status(201).json(request);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/requests', async (req, res) => {
    try {
        const { status, department } = req.query;
        const filter = {};
        if (status && status !== 'all') filter.status = status;
        if (department && department !== 'all') filter.department = department;
        const requests = await Request.find(filter).sort({ submittedAt: -1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/requests/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status, message } = req.body;
        const request = await Request.findByIdAndUpdate(id, { status, message }, { new: true });
        if (!request) return res.status(404).json({ message: 'Request not found' });
        res.json(request);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/requests/faculty/:facultyId', async (req, res) => {
    try {
        const { facultyId } = req.params;
        const requests = await Request.find({ facultyId }).sort({ submittedAt: -1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});
