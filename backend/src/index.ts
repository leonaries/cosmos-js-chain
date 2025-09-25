import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Blockchain } from './core/Blockchain';
import { Transaction, TransactionType } from './models/Transaction';
import { generateKeyPair, getAddressFromPublicKey, getKeyPairFromPrivateKey } from './utils/crypto';
import { Level } from 'level';

// 创建数据库实例
const db = new Level('./blockchain-data', { valueEncoding: 'json' });

// 创建区块链实例
const blockchain = new Blockchain();

// 创建Express应用
const app = express();
const port = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(bodyParser.json());

// 创建HTTP服务器
const httpServer = createServer(app);

// 创建WebSocket服务器
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// 保存区块链数据到数据库
async function saveBlockchain() {
  try {
    await db.put('blockchain', JSON.stringify(blockchain.serialize()));
    console.log('Blockchain saved to database');
  } catch (error) {
    console.error('Error saving blockchain:', error);
  }
}

// 从数据库加载区块链数据
async function loadBlockchain() {
  try {
    const data = await db.get('blockchain');
    const loadedBlockchain = Blockchain.deserialize(JSON.parse(data));
    
    // 将加载的数据复制到当前区块链实例
    blockchain.chain = loadedBlockchain.chain;
    blockchain.pendingTransactions = loadedBlockchain.pendingTransactions;
    blockchain.accounts = loadedBlockchain.accounts;
    blockchain.difficulty = loadedBlockchain.difficulty;
    blockchain.miningReward = loadedBlockchain.miningReward;
    
    console.log('Blockchain loaded from database');
  } catch (error) {
    console.log('No existing blockchain found, starting with a new one');
  }
}

// WebSocket事件处理
io.on('connection', (socket: any) => {
  console.log('Client connected:', socket.id);
  
  // 发送当前区块链状态
  socket.emit('blockchain_state', {
    chain: blockchain.chain.map(block => block.serialize()),
    pendingTransactions: blockchain.pendingTransactions.map(tx => tx.serialize()),
    difficulty: blockchain.difficulty,
    accounts: Array.from(blockchain.accounts.entries()).map(([address, account]) => ({
      address,
      ...account.serialize()
    }))
  });
  
  // 监听挖矿请求
  socket.on('mine_block', async (data: { minerAddress: string }) => {
    const { minerAddress } = data;
    
    console.log(`Mining block for ${minerAddress}...`);
    const newBlock = blockchain.minePendingTransactions(minerAddress);
    
    // 保存区块链状态
    await saveBlockchain();
    
    // 广播新区块
    io.emit('new_block', newBlock.serialize());
    
    // 通知余额更新
    io.emit('balance_update', {
      address: minerAddress,
      balance: blockchain.getBalanceOfAddress(minerAddress)
    });
  });
  
  // 监听断开连接事件
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// API路由
app.get('/api/blockchain', (req, res) => {
  res.json({
    chain: blockchain.chain.map(block => block.serialize()),
    pendingTransactions: blockchain.pendingTransactions.map(tx => tx.serialize()),
    difficulty: blockchain.difficulty,
    miningReward: blockchain.miningReward
  });
});

// 获取区块链高度
app.get('/api/blockchain/height', (req, res) => {
  res.json({ height: blockchain.getHeight() });
});

// 获取所有区块
app.get('/api/blocks', (req, res) => {
  res.json(blockchain.chain.map(block => block.serialize()));
});

// 根据高度获取区块
app.get('/api/blocks/:height', (req, res) => {
  const height = parseInt(req.params.height, 10);
  const block = blockchain.getBlockByHeight(height);
  
  if (block) {
    res.json(block.serialize());
  } else {
    res.status(404).json({ error: 'Block not found' });
  }
});

// 根据哈希获取区块
app.get('/api/blocks/hash/:hash', (req, res) => {
  const block = blockchain.getBlockByHash(req.params.hash);
  
  if (block) {
    res.json(block.serialize());
  } else {
    res.status(404).json({ error: 'Block not found' });
  }
});

// 获取挂起的交易
app.get('/api/transactions/pending', (req, res) => {
  res.json(blockchain.pendingTransactions.map(tx => tx.serialize()));
});

// 根据ID获取交易
app.get('/api/transactions/:id', (req, res) => {
  const transaction = blockchain.getTransactionById(req.params.id);
  
  if (transaction) {
    res.json(transaction.serialize());
  } else {
    res.status(404).json({ error: 'Transaction not found' });
  }
});

// 创建交易
app.post('/api/transactions', (req, res) => {
  try {
    const { fromAddress, toAddress, amount, fee, privateKey, type, data } = req.body;
    
    // 获取公钥
    let publicKey;
    if (privateKey) {
      const keyPair = getKeyPairFromPrivateKey(privateKey);
      publicKey = keyPair.publicKey;
    }
    
    // 创建交易
    const transaction = new Transaction(
      fromAddress, 
      toAddress, 
      amount, 
      fee, 
      type || TransactionType.REGULAR,
      data
    );
    
    // 设置公钥用于验证
    transaction.publicKey = publicKey;
    
    // 如果有私钥，签名交易
    if (privateKey && fromAddress) {
      transaction.signTransaction(privateKey);
    }
    
    // 添加交易到区块链
    blockchain.addTransaction(transaction);
    
    // 保存区块链状态
    saveBlockchain();
    
    // 广播新交易
    io.emit('new_transaction', transaction.serialize());
    
    res.status(201).json(transaction.serialize());
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// 创建新用户账户
app.post('/api/accounts', (req, res) => {
  try {
    // 生成新的密钥对
    const keyPair = generateKeyPair();
    
    // 根据公钥生成地址
    const address = getAddressFromPublicKey(keyPair.publicKey);
    
    // 返回账户信息
    res.status(201).json({
      address,
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      balance: 0
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// 获取账户信息
app.get('/api/accounts/:address', (req, res) => {
  const address = req.params.address;
  const account = blockchain.getAccount(address);
  
  if (account) {
    res.json(account.serialize());
  } else {
    res.status(404).json({ error: 'Account not found' });
  }
});

// 获取账户余额
app.get('/api/accounts/:address/balance', (req, res) => {
  const address = req.params.address;
  const balance = blockchain.getBalanceOfAddress(address);
  
  res.json({ address, balance });
});

// 获取所有账户
app.get('/api/accounts', (req, res) => {
  const accounts = Array.from(blockchain.accounts.entries()).map(([address, account]) => ({
    address,
    ...account.serialize()
  }));
  
  res.json(accounts);
});

// 启动服务器
async function startServer() {
  try {
    // 首先加载区块链数据
    await loadBlockchain();
    
    // 然后启动HTTP服务器
    httpServer.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
  }
}

// 开始启动服务器
startServer(); 