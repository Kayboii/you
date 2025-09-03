import express from 'express';
import session from 'express-session';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({ secret: 'supersecret', resave: false, saveUninitialized: false }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'))
});
const upload = multer({ storage });

const USERS = [{ email: 'test@test.com', password: '1234' }];
function requireLogin(req, res, next) { if (!req.session.user) return res.redirect('/login'); next(); }

app.get('/', (req, res) => res.redirect('/dashboard'));
app.get('/login', (req, res) => res.render('login', { error: null }));
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = USERS.find(u => u.email === email && u.password === password);
  if (user) { req.session.user = { email }; return res.redirect('/dashboard'); }
  res.render('login', { error: 'Invalid credentials' });
});
app.get('/dashboard', requireLogin, (req, res) => { const files = fs.readdirSync(UPLOADS_DIR); res.render('dashboard', { user: req.session.user, files }); });
app.post('/upload', requireLogin, upload.array('files'), (req, res) => res.redirect('/dashboard'));
app.get('/logout', (req, res) => { req.session.destroy(() => res.redirect('/login')); });
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
