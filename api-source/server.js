import express from 'express';
import {analyze} from './analysis.js';
const app=express();
app.use(express.json());
app.post('/api/analyze',(req,res)=>{
  try {res.json(analyze(req.body))} catch(error){res.status(400).json({error:error.message})}
});
app.use(express.static('dist'));
app.listen(5000,'127.0.0.1',()=>console.log('Open http://127.0.0.1:5000'));