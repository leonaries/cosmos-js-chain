import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';

// 定义API基础URL
const API_BASE_URL = 'http://localhost:3001/api';

// 定义数据类型
interface Block {
  index: number;
  timestamp: number;
  transactions: Transaction[];
  previousHash: string;
  hash: string;
  nonce: number;
  miner: string;
  difficulty: number;
}

interface Transaction {
  id: string;
  timestamp: number;
  fromAddress: string | null;
  toAddress: string;
  amount: number;
  fee: number;
  signature: string;
  type: string;
  data?: Record<string, any>;
}

interface Account {
  address: string;
  publicKey: string;
  balance: number;
  createdAt: number;
  lastUpdated: number;
  nonce: number;
}

interface BlockchainState {
  blocks: Block[];
  pendingTransactions: Transaction[];
  accounts: Account[];
  currentHeight: number;
  difficulty: number;
  miningReward: number;
  isLoading: boolean;
  error: string | null;
}

// 定义上下文接口
interface BlockchainContextType {
  state: BlockchainState;
  getBlock: (height: number) => Promise<Block | null>;
  getBlockByHash: (hash: string) => Promise<Block | null>;
  getTransaction: (id: string) => Promise<Transaction | null>;
  getAccount: (address: string) => Promise<Account | null>;
  createAccount: () => Promise<{ address: string; publicKey: string; privateKey: string }>;
  createTransaction: (
    fromAddress: string,
    toAddress: string,
    amount: number,
    fee: number,
    privateKey: string,
    type?: string,
    data?: Record<string, any>
  ) => Promise<Transaction | null>;
  mineBlock: (minerAddress: string) => void;
  refreshBlockchain: () => Promise<void>;
}

// 创建上下文
const BlockchainContext = createContext<BlockchainContextType | undefined>(undefined);

// 初始状态
const initialState: BlockchainState = {
  blocks: [],
  pendingTransactions: [],
  accounts: [],
  currentHeight: 0,
  difficulty: 0,
  miningReward: 0,
  isLoading: true,
  error: null,
};

// 提供者组件
export const BlockchainProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<BlockchainState>(initialState);
  const [socket, setSocket] = useState<Socket | null>(null);

  // 初始化Socket连接
  useEffect(() => {
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // 设置Socket事件监听器
  useEffect(() => {
    if (!socket) return;

    // 接收区块链状态更新
    socket.on('blockchain_state', (data) => {
      setState((prevState) => ({
        ...prevState,
        blocks: data.chain || [],
        pendingTransactions: data.pendingTransactions || [],
        accounts: data.accounts || [],
        currentHeight: (data.chain || []).length - 1,
        difficulty: data.difficulty || 2,
        isLoading: false,
      }));
    });

    // 接收新区块
    socket.on('new_block', (block) => {
      setState((prevState) => ({
        ...prevState,
        blocks: [...prevState.blocks, block],
        pendingTransactions: [],
        currentHeight: prevState.currentHeight + 1,
      }));
    });

    // 接收新交易
    socket.on('new_transaction', (transaction) => {
      setState((prevState) => ({
        ...prevState,
        pendingTransactions: [...prevState.pendingTransactions, transaction],
      }));
    });

    // 接收余额更新
    socket.on('balance_update', ({ address, balance }) => {
      setState((prevState) => ({
        ...prevState,
        accounts: prevState.accounts.map((account) =>
          account.address === address ? { ...account, balance } : account
        ),
      }));
    });

    return () => {
      socket.off('blockchain_state');
      socket.off('new_block');
      socket.off('new_transaction');
      socket.off('balance_update');
    };
  }, [socket]);

  // 初始加载区块链数据
  useEffect(() => {
    refreshBlockchain();
  }, []);

  // 刷新区块链数据
  const refreshBlockchain = async () => {
    try {
      setState((prevState) => ({ ...prevState, isLoading: true }));

      // 获取区块链信息
      const blockchainResponse = await axios.get(`${API_BASE_URL}/blockchain`);
      const accountsResponse = await axios.get(`${API_BASE_URL}/accounts`);

      setState({
        blocks: blockchainResponse.data.chain || [],
        pendingTransactions: blockchainResponse.data.pendingTransactions || [],
        accounts: accountsResponse.data || [],
        currentHeight: (blockchainResponse.data.chain || []).length - 1,
        difficulty: blockchainResponse.data.difficulty || 2,
        miningReward: blockchainResponse.data.miningReward || 100,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      console.error('Failed to fetch blockchain data:', error);
      setState((prevState) => ({
        ...prevState,
        isLoading: false,
        error: '加载区块链数据失败',
      }));
    }
  };

  // 获取区块详情
  const getBlock = async (height: number): Promise<Block | null> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/blocks/${height}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch block at height ${height}:`, error);
      return null;
    }
  };

  // 根据哈希获取区块
  const getBlockByHash = async (hash: string): Promise<Block | null> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/blocks/hash/${hash}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch block with hash ${hash}:`, error);
      return null;
    }
  };

  // 获取交易详情
  const getTransaction = async (id: string): Promise<Transaction | null> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch transaction ${id}:`, error);
      return null;
    }
  };

  // 获取账户信息
  const getAccount = async (address: string): Promise<Account | null> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/accounts/${address}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch account ${address}:`, error);
      return null;
    }
  };

  // 创建新账户
  const createAccount = async (): Promise<{ address: string; publicKey: string; privateKey: string }> => {
    try {
      const response = await axios.post(`${API_BASE_URL}/accounts`);
      return response.data;
    } catch (error) {
      console.error('Failed to create account:', error);
      throw new Error('创建账户失败');
    }
  };

  // 创建交易
  const createTransaction = async (
    fromAddress: string,
    toAddress: string,
    amount: number,
    fee: number,
    privateKey: string,
    type: string = 'REGULAR',
    data?: Record<string, any>
  ): Promise<Transaction | null> => {
    try {
      const response = await axios.post(`${API_BASE_URL}/transactions`, {
        fromAddress,
        toAddress,
        amount,
        fee,
        privateKey,
        type,
        data,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create transaction:', error);
      return null;
    }
  };

  // 请求挖矿
  const mineBlock = (minerAddress: string) => {
    if (socket) {
      socket.emit('mine_block', { minerAddress });
    }
  };

  // 提供上下文值
  const value = {
    state,
    getBlock,
    getBlockByHash,
    getTransaction,
    getAccount,
    createAccount,
    createTransaction,
    mineBlock,
    refreshBlockchain,
  };

  return <BlockchainContext.Provider value={value}>{children}</BlockchainContext.Provider>;
};

// 自定义Hook，用于访问上下文
export const useBlockchain = (): BlockchainContextType => {
  const context = useContext(BlockchainContext);
  if (context === undefined) {
    throw new Error('useBlockchain must be used within a BlockchainProvider');
  }
  return context;
}; 