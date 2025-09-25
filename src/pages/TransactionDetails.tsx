import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  Flex,
  Badge,
  Divider,
  Grid,
  GridItem,
  Link,
  Spinner,
  Alert,
  AlertIcon,
} from '@chakra-ui/react';
import { Link as RouterLink, useParams, useNavigate } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const TransactionDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, getTransaction } = useBlockchain();
  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [blockInfo, setBlockInfo] = useState<any>(null);

  useEffect(() => {
    const fetchTransaction = async () => {
      if (id) {
        setLoading(true);
        const txData = await getTransaction(id);
        setTransaction(txData);

        // 寻找包含此交易的区块
        if (txData) {
          // 在所有区块中查找此交易
          for (const block of state.blocks) {
            const found = block.transactions.some((tx: any) => tx.id === txData.id);
            if (found) {
              setBlockInfo({
                height: block.index,
                hash: block.hash,
                timestamp: block.timestamp,
              });
              break;
            }
          }
        }

        setLoading(false);
      }
    };

    fetchTransaction();
  }, [id, getTransaction, state.blocks]);

  if (loading) {
    return (
      <Container maxW="container.md" py={10}>
        <Flex justifyContent="center" alignItems="center" minH="300px">
          <Spinner size="xl" />
        </Flex>
      </Container>
    );
  }

  if (!transaction) {
    return (
      <Container maxW="container.md" py={10}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          找不到ID为 {id} 的交易
        </Alert>
        <Button 
          mt={4} 
          onClick={() => navigate('/explorer')}
          colorScheme="teal"
        >
          返回浏览器
        </Button>
      </Container>
    );
  }

  const isPending = !blockInfo;
  const transactionType = transaction.type || 'REGULAR';
  const typeColor = 
    transactionType === 'COINBASE' ? 'green' : 
    transactionType === 'CREATE_ACCOUNT' ? 'purple' : 'blue';

  return (
    <Container maxW="container.md" py={10}>
      <Box mb={8}>
        <Heading as="h1" size="lg" mb={2}>
          交易详情{' '}
          <Badge colorScheme={typeColor} fontSize="0.5em" verticalAlign="middle">
            {transactionType}
          </Badge>
        </Heading>
        <Text fontSize="sm" color="gray.500">
          ID: {transaction.id}
        </Text>
        <Flex mt={2}>
          <Badge colorScheme={isPending ? 'yellow' : 'green'}>
            {isPending ? '挂起中' : '已确认'}
          </Badge>
        </Flex>
      </Box>

      <Grid templateColumns="repeat(2, 1fr)" gap={4} mb={8}>
        <GridItem colSpan={2}>
          <Text fontWeight="bold">时间</Text>
          <Text>{new Date(transaction.timestamp).toLocaleString()}</Text>
        </GridItem>

        <GridItem colSpan={2}>
          <Text fontWeight="bold">发送方</Text>
          {transaction.fromAddress ? (
            <Link as={RouterLink} to={`/accounts/${transaction.fromAddress}`} color="blue.500">
              {transaction.fromAddress}
            </Link>
          ) : (
            <Text>系统（挖矿奖励）</Text>
          )}
        </GridItem>

        <GridItem colSpan={2}>
          <Text fontWeight="bold">接收方</Text>
          <Link as={RouterLink} to={`/accounts/${transaction.toAddress}`} color="blue.500">
            {transaction.toAddress}
          </Link>
        </GridItem>

        <GridItem>
          <Text fontWeight="bold">金额</Text>
          <Text>{transaction.amount} 代币</Text>
        </GridItem>

        <GridItem>
          <Text fontWeight="bold">手续费</Text>
          <Text>{transaction.fee} 代币</Text>
        </GridItem>
      </Grid>

      {blockInfo && (
        <Box mb={8}>
          <Heading size="md" mb={4}>
            区块信息
          </Heading>
          <Grid templateColumns="repeat(2, 1fr)" gap={4}>
            <GridItem>
              <Text fontWeight="bold">区块高度</Text>
              <Link as={RouterLink} to={`/blocks/${blockInfo.height}`} color="teal.500">
                #{blockInfo.height}
              </Link>
            </GridItem>
            
            <GridItem>
              <Text fontWeight="bold">确认时间</Text>
              <Text>{new Date(blockInfo.timestamp).toLocaleString()}</Text>
            </GridItem>
            
            <GridItem colSpan={2}>
              <Text fontWeight="bold">区块哈希</Text>
              <Text fontSize="sm" isTruncated>
                {blockInfo.hash}
              </Text>
            </GridItem>
          </Grid>
        </Box>
      )}

      {transaction.signature && (
        <Box mb={8}>
          <Heading size="md" mb={4}>
            签名
          </Heading>
          <Text fontSize="sm" fontFamily="monospace" wordBreak="break-all" p={4} bg="gray.50" borderRadius="md">
            {transaction.signature}
          </Text>
        </Box>
      )}

      {transaction.data && Object.keys(transaction.data).length > 0 && (
        <Box mb={8}>
          <Heading size="md" mb={4}>
            附加数据
          </Heading>
          <Box p={4} bg="gray.50" borderRadius="md">
            <pre>{JSON.stringify(transaction.data, null, 2)}</pre>
          </Box>
        </Box>
      )}

      <Divider my={6} />

      <Flex justify="space-between">
        <Button
          as={RouterLink}
          to="/explorer"
          colorScheme="gray"
        >
          返回浏览器
        </Button>
        {transaction.fromAddress && (
          <Button
            as={RouterLink}
            to="/create-transaction"
            colorScheme="teal"
            state={{ fromAddress: transaction.fromAddress }}
          >
            创建新交易
          </Button>
        )}
      </Flex>
    </Container>
  );
};

export default TransactionDetails; 