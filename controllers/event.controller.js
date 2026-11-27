const Event = require('../models/event.model.js');

// Turns a caught error into the right status code
const handleError = (res, error) => {
    // 11000 = MongoDB duplicate key error (our unique title + date index)
    if (error.code === 11000) {
        return res.status(409).json({ message: 'An event with this title already exists on this date' });
    }
    // Mongoose schema validation failed (missing title, capacity < 1, bad category...)
    if (error.name === 'ValidationError') {
        return res.status(400).json({ message: error.message });
    }
    // The id in the URL is not a valid ObjectId
    if (error.name === 'CastError') {
        return res.status(400).json({ message: `Invalid ${error.path}: ${error.value}` });
    }
    res.status(500).json({ message: error.message });
}

const getEvents = async (req, res) => {
    try {
        const { category, isFree } = req.query;
        const filter = {};
        if (category) filter.category = category;
        // Query-string values are strings, so "false" would be truthy: compare to 'true'
        if (isFree !== undefined) filter.isFree = isFree === 'true';

        const events = await Event.find(filter);
        res.status(200).json(events);
    }
    catch (error) {
        handleError(res, error);
    }
}

const getUpcomingEvents = async (req, res) => {
    try {
        const events = await Event.find({ date: { $gt: new Date() } }).sort({ date: 1 });
        res.status(200).json(events);
    }
    catch (error) {
        handleError(res, error);
    }
}

const getEventById = async (req, res) => {
    try {
        const { id } = req.params;
        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(event);
    }
    catch (error) {
        handleError(res, error);
    }
}

const createEvent = async (req, res) => {
    try {
        const event = await Event.create(req.body);
        res.status(201).json(event);
    }
    catch (error) {
        handleError(res, error);
    }
}

const updateEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const event = await Event.findByIdAndUpdate(id, req.body, {
            new: true,           // return the updated document, not the old one
            runValidators: true  // run schema validators (e.g. capacity min: 1) on update
        });
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(event);
    }
    catch (error) {
        handleError(res, error);
    }
}

const deleteEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const event = await Event.findByIdAndDelete(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json({ message: 'Event deleted successfully' });
    }
    catch (error) {
        handleError(res, error);
    }
}

module.exports = {
    getEvents,
    getUpcomingEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent
}
