import CryptoJS from 'crypto-js';
import { ec as EC } from 'elliptic';
import { randomBytes } from 'crypto';

// 使用椭圆曲线加密
const ec = new EC('secp256k1'); // 这是比特币和以太坊使用的曲线

/**
 * 创建一个SHA256哈希值
 */
export const calculateHash = (data: string): string => {
  return CryptoJS.SHA256(data).toString();
};

/**
 * 生成密钥对
 */
export const generateKeyPair = () => {
  const keyPair = ec.genKeyPair();
  return {
    privateKey: keyPair.getPrivate('hex'),
    publicKey: keyPair.getPublic('hex'),
  };
};

/**
 * 根据私钥创建密钥对
 */
export const getKeyPairFromPrivateKey = (privateKey: string) => {
  const keyPair = ec.keyFromPrivate(privateKey, 'hex');
  return {
    privateKey,
    publicKey: keyPair.getPublic('hex'),
  };
};

/**
 * 从公钥生成地址
 */
export const getAddressFromPublicKey = (publicKey: string): string => {
  // 先对公钥做一次哈希
  const publicKeyHash = CryptoJS.SHA256(publicKey).toString();
  // 取前40个字符作为地址
  return publicKeyHash.substring(0, 40);
};

/**
 * 用私钥给数据签名
 */
export const signData = (privateKey: string, data: string): string => {
  const keyPair = ec.keyFromPrivate(privateKey, 'hex');
  const signature = keyPair.sign(CryptoJS.SHA256(data).toString());
  return signature.toDER('hex');
};

/**
 * 验证签名
 */
export const verifySignature = (
  publicKey: string,
  data: string,
  signature: string
): boolean => {
  try {
    const key = ec.keyFromPublic(publicKey, 'hex');
    return key.verify(CryptoJS.SHA256(data).toString(), signature);
  } catch (error) {
    return false;
  }
};

/**
 * 生成随机令牌
 */
export const generateToken = (length = 32): string => {
  return randomBytes(length).toString('hex');
};

/**
 * 检查字符串是否是有效的地址格式
 */
export const isValidAddress = (address: string): boolean => {
  return /^[0-9a-f]{40}$/i.test(address);
}; 