import { calculateHash } from '../utils/crypto';
import { Transaction } from './Transaction';

export class Block {
  public index: number;
  public timestamp: number;
  public transactions: Transaction[];
  public previousHash: string;
  public hash: string;
  public nonce: number;
  public miner: string;
  public difficulty: number;

  constructor(
    index: number,
    timestamp: number,
    transactions: Transaction[],
    previousHash: string,
    miner: string,
    difficulty: number
  ) {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.miner = miner;
    this.difficulty = difficulty;
    this.nonce = 0;
    this.hash = this.calculateHash();
  }

  /**
   * 计算区块的哈希值
   */
  calculateHash(): string {
    return calculateHash(
      this.index +
        this.previousHash +
        this.timestamp +
        JSON.stringify(this.transactions) +
        this.nonce +
        this.miner
    );
  }

  /**
   * 挖矿过程 - 工作量证明
   */
  mineBlock(difficulty: number): void {
    // 创建一个以指定数量0开头的字符串作为目标
    const target = Array(difficulty + 1).join('0');

    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }

    console.log(`Block mined: ${this.hash}`);
  }

  /**
   * 检查区块是否有效
   */
  isValid(): boolean {
    return this.calculateHash() === this.hash;
  }

  /**
   * 区块的序列化
   */
  serialize(): object {
    return {
      index: this.index,
      timestamp: this.timestamp,
      transactions: this.transactions.map(tx => tx.serialize()),
      previousHash: this.previousHash,
      hash: this.hash,
      nonce: this.nonce,
      miner: this.miner,
      difficulty: this.difficulty
    };
  }

  /**
   * 从序列化的数据创建区块
   */
  static deserialize(data: any, transactionDeserializer: (txData: any) => Transaction): Block {
    const block = new Block(
      data.index,
      data.timestamp,
      data.transactions.map((txData: any) => transactionDeserializer(txData)),
      data.previousHash,
      data.miner,
      data.difficulty
    );
    block.hash = data.hash;
    block.nonce = data.nonce;
    return block;
  }
} 