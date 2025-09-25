import React, { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  useToast,
  VStack,
  HStack,
  Input,
  FormControl,
  FormLabel,
  Card,
  CardHeader,
  CardBody,
  Divider,
  Badge,
  Code,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useClipboard,
} from '@chakra-ui/react';
import { useBlockchain } from '../context/BlockchainContext';

const CreateAccount: React.FC = () => {
  const { createAccount } = useBlockchain();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [newAccount, setNewAccount] = useState<{
    address: string;
    publicKey: string;
    privateKey: string;
  } | null>(null);

  const { hasCopied: hasAddressCopied, onCopy: onCopyAddress } = useClipboard(
    newAccount?.address || ''
  );
  const { hasCopied: hasPublicKeyCopied, onCopy: onCopyPublicKey } = useClipboard(
    newAccount?.publicKey || ''
  );
  const { hasCopied: hasPrivateKeyCopied, onCopy: onCopyPrivateKey } = useClipboard(
    newAccount?.privateKey || ''
  );

  const handleCreateAccount = async () => {
    setIsLoading(true);
    try {
      const account = await createAccount();
      setNewAccount(account);
      toast({
        title: '账户创建成功',
        description: `地址: ${account.address.substring(0, 10)}...`,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: '创建账户失败',
        description: (error as Error).message || '请稍后再试',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container maxW="container.md" py={10}>
      <VStack spacing={8} align="stretch">
        <Box textAlign="center">
          <Heading as="h1" size="xl" mb={2}>
            创建新账户
          </Heading>
          <Text color="gray.600">
            生成一个新的密钥对和地址，开始使用区块链
          </Text>
        </Box>

        <Box>
          <Button
            colorScheme="teal"
            size="lg"
            width="full"
            onClick={handleCreateAccount}
            isLoading={isLoading}
            loadingText="创建中..."
          >
            创建新账户
          </Button>
        </Box>

        {newAccount && (
          <Card variant="outline">
            <CardHeader pb={0}>
              <HStack justify="space-between">
                <Heading size="md">账户信息</Heading>
                <Badge colorScheme="green">新创建</Badge>
              </HStack>
            </CardHeader>
            <CardBody>
              <Alert status="warning" mb={6} borderRadius="md">
                <AlertIcon />
                <Box>
                  <AlertTitle>重要安全提示！</AlertTitle>
                  <AlertDescription>
                    请妥善保管您的私钥。私钥是访问您账户的唯一方式，如果丢失将无法恢复。
                  </AlertDescription>
                </Box>
              </Alert>

              <VStack spacing={4} align="stretch">
                <FormControl>
                  <FormLabel>账户地址</FormLabel>
                  <HStack>
                    <Input value={newAccount.address} isReadOnly />
                    <Button onClick={onCopyAddress}>
                      {hasAddressCopied ? '已复制' : '复制'}
                    </Button>
                  </HStack>
                </FormControl>

                <FormControl>
                  <FormLabel>公钥</FormLabel>
                  <HStack>
                    <Input value={newAccount.publicKey} isReadOnly />
                    <Button onClick={onCopyPublicKey}>
                      {hasPublicKeyCopied ? '已复制' : '复制'}
                    </Button>
                  </HStack>
                </FormControl>

                <FormControl>
                  <FormLabel>私钥 (请安全保存)</FormLabel>
                  <HStack>
                    <Input value={newAccount.privateKey} isReadOnly type="password" />
                    <Button onClick={onCopyPrivateKey}>
                      {hasPrivateKeyCopied ? '已复制' : '复制'}
                    </Button>
                  </HStack>
                </FormControl>

                <Box bg="gray.50" p={4} borderRadius="md">
                  <Text mb={2} fontWeight="bold">
                    使用此账户:
                  </Text>
                  <Text fontSize="sm">
                    1. 保存私钥用于签署交易 <br />
                    2. 将地址分享给其他人以便接收代币 <br />
                    3. 使用私钥创建交易发送代币
                  </Text>
                </Box>
              </VStack>
            </CardBody>
          </Card>
        )}

        <Box>
          <Heading size="md" mb={4}>
            关于账户
          </Heading>
          <Text mb={4}>
            在区块链中，账户由以下几个关键组成部分构成：
          </Text>
          <VStack align="stretch" spacing={3}>
            <Box>
              <Text fontWeight="bold">地址</Text>
              <Text fontSize="sm">
                账户的公开标识符，用于接收代币和查询余额。地址由公钥派生而来。
              </Text>
            </Box>
            <Divider />
            <Box>
              <Text fontWeight="bold">公钥</Text>
              <Text fontSize="sm">
                可以公开共享，用于验证交易签名的密钥。
              </Text>
            </Box>
            <Divider />
            <Box>
              <Text fontWeight="bold">私钥</Text>
              <Text fontSize="sm">
                必须保密的密钥，用于签署交易。拥有私钥就能控制账户中的资金。
              </Text>
            </Box>
          </VStack>
        </Box>
      </VStack>
    </Container>
  );
};

export default CreateAccount; 