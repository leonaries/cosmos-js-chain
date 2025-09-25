export class Account {
  public address: string;
  public balance: number;
  public publicKey: string;
  public createdAt: number;
  public lastUpdated: number;
  public nonce: number; // 用于防止重放攻击

  constructor(address: string, publicKey: string, balance: number = 0) {
    this.address = address;
    this.publicKey = publicKey;
    this.balance = balance;
    this.createdAt = Date.now();
    this.lastUpdated = this.createdAt;
    this.nonce = 0;
  }

  /**
   * 增加账户余额
   */
  credit(amount: number): void {
    if (amount < 0) {
      throw new Error('Credit amount must be positive');
    }
    this.balance += amount;
    this.lastUpdated = Date.now();
  }

  /**
   * 减少账户余额
   */
  debit(amount: number): boolean {
    if (amount < 0) {
      throw new Error('Debit amount must be positive');
    }
    
    if (this.balance < amount) {
      return false;
    }

    this.balance -= amount;
    this.lastUpdated = Date.now();
    return true;
  }

  /**
   * 增加nonce值，用于交易排序和防止重放攻击
   */
  incrementNonce(): void {
    this.nonce++;
  }

  /**
   * 账户的序列化
   */
  serialize(): object {
    return {
      address: this.address,
      publicKey: this.publicKey,
      balance: this.balance,
      createdAt: this.createdAt,
      lastUpdated: this.lastUpdated,
      nonce: this.nonce
    };
  }

  /**
   * 从序列化的数据创建账户
   */
  static deserialize(data: any): Account {
    const account = new Account(
      data.address,
      data.publicKey,
      data.balance
    );
    account.createdAt = data.createdAt;
    account.lastUpdated = data.lastUpdated;
    account.nonce = data.nonce;
    return account;
  }
} 