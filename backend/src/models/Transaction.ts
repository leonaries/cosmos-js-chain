import { calculateHash, signData, verifySignature } from '../utils/crypto';

export enum TransactionType {
  REGULAR = 'REGULAR',   // 普通转账交易
  COINBASE = 'COINBASE', // 挖矿奖励交易
  CREATE_ACCOUNT = 'CREATE_ACCOUNT' // 创建账户交易
}

export class Transaction {
  public id: string;
  public timestamp: number;
  public fromAddress: string | null;
  public toAddress: string;
  public amount: number;
  public fee: number;
  public signature: string;
  public type: TransactionType;
  public data?: Record<string, any>; // 可选的附加数据
  public publicKey?: string; // 新增：发送方的公钥

  constructor(
    fromAddress: string | null,
    toAddress: string,
    amount: number,
    fee: number = 0,
    type: TransactionType = TransactionType.REGULAR,
    data?: Record<string, any>
  ) {
    this.fromAddress = fromAddress;
    this.toAddress = toAddress;
    this.amount = amount;
    this.fee = fee;
    this.type = type;
    this.timestamp = Date.now();
    this.signature = '';
    this.data = data;
    this.id = this.calculateHash();
    
    // 如果是创建账户交易，从data中获取公钥
    if (type === TransactionType.CREATE_ACCOUNT && data && data.publicKey) {
      this.publicKey = data.publicKey;
    }
  }

  /**
   * 计算交易的哈希值，作为交易ID
   */
  calculateHash(): string {
    return calculateHash(
      (this.fromAddress || '') +
      this.toAddress +
      this.amount +
      this.fee +
      this.timestamp +
      this.type +
      (this.data ? JSON.stringify(this.data) : '')
    );
  }

  /**
   * 用发送者的私钥对交易签名
   */
  signTransaction(privateKey: string): void {
    if (!this.fromAddress) {
      throw new Error('Cannot sign a transaction without a from address');
    }

    const txHash = this.calculateHash();
    this.signature = signData(privateKey, txHash);
  }

  /**
   * 验证交易签名是否有效
   */
  isValid(): boolean {
    // 挖矿奖励交易没有签名
    if (this.type === TransactionType.COINBASE) {
      return true;
    }

    // 验证签名存在
    if (!this.signature || this.signature.length === 0) {
      return false;
    }

    // 验证发送方存在
    if (!this.fromAddress) {
      return false;
    }
    
    // 如果是CREATE_ACCOUNT交易或有提供公钥，使用公钥进行验证
    if (this.publicKey) {
      return verifySignature(
        this.publicKey,
        this.calculateHash(),
        this.signature
      );
    }
    
    // 如果没有公钥，暂时返回true（理想情况下不应该发生）
    console.warn(`Transaction ${this.id} verified without publicKey. This is not secure!`);
    return false;  // 更严格的处理：没有公钥时拒绝交易
  }

  /**
   * 交易的序列化
   */
  serialize(): object {
    return {
      id: this.id,
      timestamp: this.timestamp,
      fromAddress: this.fromAddress,
      toAddress: this.toAddress,
      amount: this.amount,
      fee: this.fee,
      signature: this.signature,
      type: this.type,
      data: this.data,
      publicKey: this.publicKey
    };
  }

  /**
   * 从序列化的数据创建交易
   */
  static deserialize(data: any): Transaction {
    const tx = new Transaction(
      data.fromAddress,
      data.toAddress,
      data.amount,
      data.fee,
      data.type as TransactionType,
      data.data
    );
    tx.id = data.id;
    tx.timestamp = data.timestamp;
    tx.signature = data.signature;
    tx.publicKey = data.publicKey;
    return tx;
  }
} 