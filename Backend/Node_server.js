const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();


app.use(cors());
app.use(express.json());

const dbURI = "mongodb+srv://lamproskoutsavitis_db_user:8fYiXfo9mBGC9M1b@clusterlampros.nfgidb3.mongodb.net/course_aggregator?retryWrites=true&w=majority";

mongoose.connect(dbURI)
    .then(() => console.log('Επιτυχής σύνδεση'))
    .catch(err => console.error('Σφάλμα σύνδεσης στη MongoDB:', err));

const CourseSchema = new mongoose.Schema({
    title: String,
    short_description: String,
    keywords_category: [String],
    language: String,
    level: String,
    source: {
        repository_name: String,
        url: String
    },
    access_link: String,
    last_updated: { type: Date, default: Date.now }
});

const Course = mongoose.model('Course', CourseSchema);


app.get('/api/courses', async (req, res) => {
    try {
        const courses = await Course.find().sort({ last_updated: -1 });
        res.json(courses);
    } catch (err) {
        res.status(500).json({ message: "Σφάλμα κατά την ανάκτηση των δεδομένων." });
    }
});

app.get('/api/courses/search', async (req, res) => {
    const { q } = req.query;
    try {
        const courses = await Course.find({
            title: { $regex: q, $options: 'i' }
        });
        res.json(courses);
    } catch (err) {
        res.status(500).json({ message: "Σφάλμα κατά την αναζήτηση." });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Ο Server τρέχει στη θύρα ${PORT}`);
    console.log(`Δοκιμή API: http://localhost:${PORT}/api/courses`);
});