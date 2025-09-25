import { Block } from '../models/Block';
import { Transaction, TransactionType } from '../models/Transaction';
import { Account } from '../models/Account';
import { calculateHash, getAddressFromPublicKey } from '../utils/crypto';
import EventEmitter from 'events';

export interface BlockchainEvents {
  on(event: 'blockMined', listener: (block: Block) => void): this;
  on(event: 'transactionAdded', listener: (transaction: Transaction) => void): this;
  on(event: string, listener: (...args: any[]) => void): this;
  
  emit(event: 'blockMined', block: Block): boolean;
  emit(event: 'transactionAdded', transaction: Transaction): boolean;
  emit(event: string, ...args: any[]): boolean;
}

export class Blockchain extends EventEmitter implements BlockchainEvents {
  public chain: Block[];
  public pendingTransactions: Transaction[];
  public accounts: Map<string, Account>;
  public difficulty: number;
  public miningReward: number;
  public blockTime: number; // 期望的出块时间（毫秒）
  private lastDifficultyAdjustmentTime: number;
  private difficultyAdjustmentInterval: number; // 多少个区块后调整难度

  constructor() {
    super();
    this.chain = [this.createGenesisBlock()];
    this.pendingTransactions = [];
    this.accounts = new Map<string, Account>();
    this.difficulty = 2;
    this.miningReward = 100;
    this.blockTime = 10000; // 期望10秒出一个块
    this.lastDifficultyAdjustmentTime = Date.now();
    this.difficultyAdjustmentInterval = 10; // 每10个区块调整一次难度
  }

  /**
   * 创建创世区块
   */
  createGenesisBlock(): Block {
    return new Block(0, Date.now(), [], '0', '0', this.difficulty);
  }

  /**
   * 获取最新的区块
   */
  getLatestBlock(): Block {
    return this.chain[this.chain.length - 1];
  }

  /**
   * 获取链上高度（区块数量）
   */
  getHeight(): number {
    return this.chain.length - 1;
  }

  /**
   * 开始挖矿处理挂起的交易
   */
  minePendingTransactions(minerAddress: string): Block {
    // 调整挖矿难度
    this.adjustDifficulty();

    // 添加挖矿奖励交易
    const rewardTx = new Transaction(
      null,
      minerAddress,
      this.miningReward,
      0,
      TransactionType.COINBASE
    );

    this.pendingTransactions.push(rewardTx);

    // 创建新区块
    const block = new Block(
      this.chain.length,
      Date.now(),
      this.pendingTransactions,
      this.getLatestBlock().hash,
      minerAddress,
      this.difficulty
    );

    // 挖矿过程
    block.mineBlock(this.difficulty);

    console.log('Block successfully mined!');
    this.chain.push(block);

    // 处理区块中的交易
    this.processTxsInBlock(block);

    // 清空挂起的交易
    this.pendingTransactions = [];

    // 发出事件通知
    this.emit('blockMined', block);

    return block;
  }

  /**
   * 添加交易到挂起队列
   */
  addTransaction(transaction: Transaction): boolean {
    // 验证交易
    if (!transaction.isValid()) {
      throw new Error('Cannot add invalid transaction to chain');
    }

    // 如果是普通交易，检查发送者余额
    if (transaction.type === TransactionType.REGULAR) {
      if (!transaction.fromAddress) {
        throw new Error('Transaction must have a from address');
      }

      const senderAccount = this.accounts.get(transaction.fromAddress);
      if (!senderAccount) {
        throw new Error('Sender account not found');
      }

      const totalAmount = transaction.amount + transaction.fee;
      if (senderAccount.balance < totalAmount) {
        throw new Error('Not enough balance');
      }
    } else if (transaction.type === TransactionType.CREATE_ACCOUNT) {
      // 创建账户交易的特殊处理
      if (!transaction.data || !transaction.data.publicKey) {
        throw new Error('Create account transaction must include public key');
      }

      const address = getAddressFromPublicKey(transaction.data.publicKey);
      if (address !== transaction.toAddress) {
        throw new Error('Invalid address derived from public key');
      }

      if (this.accounts.has(address)) {
        throw new Error('Account already exists');
      }
    }

    // 添加到挂起交易
    this.pendingTransactions.push(transaction);
    this.emit('transactionAdded', transaction);

    return true;
  }

  /**
   * 处理区块中的所有交易
   */
  private processTxsInBlock(block: Block): void {
    for (const tx of block.transactions) {
      this.processTransaction(tx, block.miner);
    }
  }

  /**
   * 处理单个交易
   */
  private processTransaction(tx: Transaction, miner: string): void {
    switch (tx.type) {
      case TransactionType.REGULAR:
        this.processRegularTransaction(tx, miner);
        break;
      case TransactionType.COINBASE:
        this.processCoinbaseTransaction(tx);
        break;
      case TransactionType.CREATE_ACCOUNT:
        this.processCreateAccountTransaction(tx);
        break;
    }
  }

  /**
   * 处理常规转账交易
   */
  private processRegularTransaction(tx: Transaction, miner: string): void {
    if (!tx.fromAddress) return;

    const senderAccount = this.getOrCreateAccount(tx.fromAddress);
    const recipientAccount = this.getOrCreateAccount(tx.toAddress);
    const minerAccount = this.getOrCreateAccount(miner);

    // 检查发送者是否有足够余额
    const totalAmount = tx.amount + tx.fee;
    if (senderAccount.balance < totalAmount) {
      console.error('Not enough balance for transaction');
      return;
    }

    // 更新账户余额
    senderAccount.debit(totalAmount);
    recipientAccount.credit(tx.amount);
    if (tx.fee > 0) {
      minerAccount.credit(tx.fee);
    }

    // 更新账户nonce
    senderAccount.incrementNonce();
  }

  /**
   * 处理挖矿奖励交易
   */
  private processCoinbaseTransaction(tx: Transaction): void {
    const recipientAccount = this.getOrCreateAccount(tx.toAddress);
    recipientAccount.credit(tx.amount);
  }

  /**
   * 处理创建账户交易
   */
  private processCreateAccountTransaction(tx: Transaction): void {
    if (!tx.data || !tx.data.publicKey) return;

    // 检查账户是否已存在
    if (this.accounts.has(tx.toAddress)) {
      console.error('Account already exists');
      return;
    }

    // 创建新账户
    const newAccount = new Account(tx.toAddress, tx.data.publicKey, tx.amount);
    this.accounts.set(tx.toAddress, newAccount);

    // 如果有发送者，扣除相应费用
    if (tx.fromAddress) {
      const senderAccount = this.accounts.get(tx.fromAddress);
      if (senderAccount) {
        senderAccount.debit(tx.amount + tx.fee);
        senderAccount.incrementNonce();
      }
    }
  }

  /**
   * 根据地址获取账户，如不存在则创建
   */
  private getOrCreateAccount(address: string): Account {
    if (!this.accounts.has(address)) {
      const newAccount = new Account(address, '', 0);
      this.accounts.set(address, newAccount);
    }
    return this.accounts.get(address)!;
  }

  /**
   * 获取指定地址的账户余额
   */
  getBalanceOfAddress(address: string): number {
    const account = this.accounts.get(address);
    return account ? account.balance : 0;
  }

  /**
   * 获取指定地址的账户信息
   */
  getAccount(address: string): Account | undefined {
    return this.accounts.get(address);
  }

  /**
   * 根据交易ID查找交易
   */
  getTransactionById(transactionId: string): Transaction | null {
    // 在挂起的交易中查找
    for (const tx of this.pendingTransactions) {
      if (tx.id === transactionId) return tx;
    }

    // 在已确认的区块中查找
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.id === transactionId) return tx;
      }
    }

    return null;
  }

  /**
   * 根据区块高度获取区块
   */
  getBlockByHeight(height: number): Block | null {
    if (height < 0 || height >= this.chain.length) {
      return null;
    }
    return this.chain[height];
  }

  /**
   * 根据区块哈希获取区块
   */
  getBlockByHash(hash: string): Block | null {
    for (const block of this.chain) {
      if (block.hash === hash) return block;
    }
    return null;
  }

  /**
   * 调整挖矿难度
   */
  private adjustDifficulty(): void {
    if (this.chain.length % this.difficultyAdjustmentInterval !== 0) {
      return;
    }

    const currentTime = Date.now();
    const timeExpected = this.blockTime * this.difficultyAdjustmentInterval;
    const timeTaken = currentTime - this.lastDifficultyAdjustmentTime;

    if (timeTaken < timeExpected / 2) {
      this.difficulty++;
    } else if (timeTaken > timeExpected * 2) {
      this.difficulty = Math.max(1, this.difficulty - 1);
    }

    this.lastDifficultyAdjustmentTime = currentTime;
    console.log(`Difficulty adjusted to: ${this.difficulty}`);
  }

  /**
   * 验证链的完整性
   */
  isChainValid(): boolean {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // 验证区块自身哈希
      if (!currentBlock.isValid()) {
        return false;
      }

      // 验证区块链接
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }
    return true;
  }

  /**
   * 序列化区块链状态
   */
  serialize(): object {
    return {
      chain: this.chain.map(block => block.serialize()),
      pendingTransactions: this.pendingTransactions.map(tx => tx.serialize()),
      accounts: Array.from(this.accounts.entries()).map(([address, account]) => ({
        address,
        ...account.serialize()
      })),
      difficulty: this.difficulty,
      miningReward: this.miningReward
    };
  }

  /**
   * 从序列化的数据恢复区块链
   */
  static deserialize(data: any): Blockchain {
    const blockchain = new Blockchain();
    
    // 恢复区块
    blockchain.chain = data.chain.map((blockData: any) => 
      Block.deserialize(blockData, Transaction.deserialize)
    );
    
    // 恢复挂起的交易
    blockchain.pendingTransactions = data.pendingTransactions.map(
      (txData: any) => Transaction.deserialize(txData)
    );
    
    // 恢复账户
    blockchain.accounts = new Map();
    for (const accountData of data.accounts) {
      blockchain.accounts.set(
        accountData.address,
        Account.deserialize(accountData)
      );
    }
    
    blockchain.difficulty = data.difficulty;
    blockchain.miningReward = data.miningReward;
    
    return blockchain;
  }
} 