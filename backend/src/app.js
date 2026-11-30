const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.set('trust proxy', 1); // correct client IPs behind Render/Railway proxies (rate limiting)
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(',').map((s) => s.trim()),
  })
);
app.use(express.json({ limit: '20kb' }));
if (config.env !== 'test') app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));

app.get('/', (req, res) => res.json({ success: true, name: 'AVCA Box Cricket API' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
