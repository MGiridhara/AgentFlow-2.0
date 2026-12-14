import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {rateLimit} from 'express-rate-limit';
import {execute, plan} from './engine.js';

dotenv.config();

const {MONGODB_URI, JWT_SECRET, PORT = 5000} = process.env;
if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32) {
  throw Error('Configure server/.env with MongoDB URI and a random JWT secret (32+ characters)');
}

await mongoose.connect(MONGODB_URI);

const User = mongoose.model('User', new mongoose.Schema({
  email: {type: String, unique: true, required: true},
  password: String,
  name: String
}));

const Workflow = mongoose.model('Workflow', new mongoose.Schema({
  owner: String,
  name: String,
  nodes: Array,
  edges: Array
}, {timestamps: true}));

const Run = mongoose.model('Run', new mongoose.Schema({
  owner: String,
  workflow: String,
  name: String,
  status: String,
  steps: Array
}, {timestamps: true}));

const app = express();
app.use(express.json({limit: '256kb'}));

app.get('/api/health', (request, response) => response.json({ok: true}));

app.use('/api/auth', rateLimit({windowMs: 60000, limit: 20}));

app.post('/api/auth/:action', async (request, response) => {
  const {email, password, name} = request.body || {};

  if (
    typeof email !== 'string' ||
    !/\S+@\S+\.\S+$/.test(email) ||
    email.length > 254 ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return response.status(400).json({
      error: 'Valid email and password of 8–72 bytes required'
    });
  }

  const key = email.toLowerCase();
  let user;

  if (request.params.action === 'register') {
    if (typeof name !== 'string' || !name.trim() || name.length > 80) {
      return response.status(400).json({
        error: 'Name required (max 80 characters)'
      });
    }

    user = await User.create({
      email: key,
      name: name.trim(),
      password: await bcrypt.hash(password, 12)
    });
  } else if (request.params.action === 'login') {
    user = await User.findOne({email: key});
    if (!user || !await bcrypt.compare(password, user.password)) {
      return response.status(401).json({error: 'Invalid credentials'});
    }
  } else {
    return response.sendStatus(404);
  }

  response.json({
    token: jwt.sign(
      {sub: String(user._id)},
      JWT_SECRET,
      {expiresIn: '8h', algorithm: 'HS256'}
    ),
    name: user.name
  });
});

app.use('/api', (request, response, next) => {
  try {
    request.owner = jwt.verify(
      request.headers.authorization?.split(' ')[1],
      JWT_SECRET,
      {algorithms: ['HS256']}
    ).sub;
    next();
  } catch {
    response.status(401).json({error: 'Sign in again'});
  }
});

app.get('/api/workflows', async (request, response) => {
  response.json(
    await Workflow.find({owner: request.owner}).sort({updatedAt: -1})
  );
});

function validateWorkflow(name, nodes, edges, nameError) {
  if (typeof name !== 'string' || !name.trim() || name.length > 100) {
    return nameError;
  }

  try {
    plan(nodes, edges);
  } catch (error) {
    return error.message;
  }

  return null;
}

app.post('/api/workflows', async (request, response) => {
  const {name, nodes, edges} = request.body;
  const validationError = validateWorkflow(
    name,
    nodes,
    edges,
    'Name required (max 100 characters)'
  );

  if (validationError) {
    return response.status(400).json({error: validationError});
  }

  response.status(201).json(
    await Workflow.create({owner: request.owner, name, nodes, edges})
  );
});

app.put('/api/workflows/:id', async (request, response) => {
  const {name, nodes, edges} = request.body;
  const validationError = validateWorkflow(name, nodes, edges, 'Invalid name');

  if (validationError) {
    return response.status(400).json({error: validationError});
  }

  const workflow = await Workflow.findOneAndUpdate(
    {_id: request.params.id, owner: request.owner},
    {name, nodes, edges},
    {new: true}
  );

  workflow ? response.json(workflow) : response.sendStatus(404);
});

app.delete('/api/workflows/:id', async (request, response) => {
  await Workflow.deleteOne({
    _id: request.params.id,
    owner: request.owner
  });
  response.json({ok: true});
});

app.post('/api/run', rateLimit({windowMs: 60000, limit: 8}), async (request, response) => {
  const {nodes, edges, name} = request.body;
  let result;

  try {
    result = await execute(nodes, edges);
  } catch (error) {
    return response.status(400).json({error: error.message});
  }

  response.json(await Run.create({
    owner: request.owner,
    name: typeof name === 'string' ? name.slice(0, 100) : 'Untitled',
    ...result
  }));
});

app.get('/api/runs', async (request, response) => {
  response.json(
    await Run.find({owner: request.owner})
      .sort({createdAt: -1})
      .limit(50)
  );
});

app.use((error, request, response, next) => {
  console.error(error.message);
  response.status(
    error.code === 11000 ? 409 : error.name === 'CastError' ? 400 : 500
  ).json({
    error: error.code === 11000
      ? 'Email already registered'
      : error.name === 'CastError'
        ? 'Invalid identifier'
        : 'Request failed'
  });
});

app.listen(
  Number(PORT),
  '127.0.0.1',
  () => console.log('AgentFlow API ready on ' + PORT)
);
