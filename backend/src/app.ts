import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRouter from './routes/auth';
import documentsRouter from './routes/documents';
import financeRouter from './routes/finance';
import patientsRouter from './routes/patients';
import sessionsRouter from './routes/sessions';
import personalAppointmentsRouter from './routes/personalAppointments';
import personalFinanceRouter from './routes/personalFinance';
import blogRouter from './routes/blog';
import featuredLinksRouter from './routes/featuredLinks';

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/finance', financeRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/personal-appointments', personalAppointmentsRouter);
app.use('/api/personal-finance', personalFinanceRouter);
app.use('/api/blog', blogRouter);
app.use('/api/featured-links', featuredLinksRouter);

export default app;
