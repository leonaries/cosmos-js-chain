import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  Flex,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatGroup,
  Badge,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Link,
  Spinner,
  Alert,
  AlertIcon,
} from '@chakra-ui/react';
import { Link as RouterLink, useParams, useNavigate } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const BlockDetails: React.FC = () => {
  const { height } = useParams<{ height: string }>();
  const navigate = useNavigate();
  const { state, getBlock } = useBlockchain();
  const [block, setBlock] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlock = async () => {
      if (height) {
        setLoading(true);
        const blockData = await getBlock(parseInt(height, 10));
        setBlock(blockData);
        setLoading(false);
      }
    };

    fetchBlock();
  }, [height, getBlock]);

  // 计算区块中总交易金额
  const calculateTotalAmount = () => {
    if (!block || !block.transactions) return 0;
    return block.transactions.reduce((sum: number, tx: any) => sum + tx.amount, 0);
  };

  if (loading) {
    return (
      <Container maxW="container.md" py={10}>
        <Flex justifyContent="center" alignItems="center" minH="300px">
          <Spinner size="xl" />
        </Flex>
      </Container>
    );
  }

  if (!block) {
    return (
      <Container maxW="container.md" py={10}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          找不到高度为 {height} 的区块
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

  const totalAmount = calculateTotalAmount();
  
  return (
    <Container maxW="container.lg" py={10}>
      <Box mb={8}>
        <Heading as="h1" size="xl" mb={2}>
          区块 #{block.index}
        </Heading>
        <Text fontSize="sm" color="gray.500">
          哈希: {block.hash}
        </Text>
      </Box>

      <Box mb={8} p={5} borderWidth="1px" borderRadius="lg">
        <StatGroup mb={6}>
          <Stat>
            <StatLabel>高度</StatLabel>
            <StatNumber>{block.index}</StatNumber>
          </Stat>
          
          <Stat>
            <StatLabel>时间戳</StatLabel>
            <StatNumber>{new Date(block.timestamp).toLocaleString()}</StatNumber>
          </Stat>
          
          <Stat>
            <StatLabel>交易数量</StatLabel>
            <StatNumber>{block.transactions.length}</StatNumber>
          </Stat>
          
          <Stat>
            <StatLabel>总金额</StatLabel>
            <StatNumber>{totalAmount} 代币</StatNumber>
          </Stat>
        </StatGroup>

        <StatGroup>
          <Stat>
            <StatLabel>随机数(Nonce)</StatLabel>
            <StatNumber>{block.nonce}</StatNumber>
          </Stat>
          
          <Stat>
            <StatLabel>难度</StatLabel>
            <StatNumber>{block.difficulty}</StatNumber>
          </Stat>
          
          <Stat>
            <StatLabel>矿工</StatLabel>
            <StatHelpText>
              <Link as={RouterLink} to={`/accounts/${block.miner}`} color="teal.500">
                {block.miner.substring(0, 16)}...
              </Link>
            </StatHelpText>
          </Stat>
          
          <Stat>
            <StatLabel>前一个区块</StatLabel>
            <StatHelpText>
              {block.index > 0 ? (
                <Link as={RouterLink} to={`/blocks/${block.index - 1}`} color="teal.500">
                  #{block.index - 1}
                </Link>
              ) : (
                '创世区块'
              )}
            </StatHelpText>
          </Stat>
        </StatGroup>
      </Box>

      <Box mb={8}>
        <Heading as="h2" size="lg" mb={4}>
          区块交易
        </Heading>
        {block.transactions.length > 0 ? (
          <Box overflowX="auto">
            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>ID</Th>
                  <Th>类型</Th>
                  <Th>发送方</Th>
                  <Th>接收方</Th>
                  <Th>金额</Th>
                  <Th>手续费</Th>
                </Tr>
              </Thead>
              <Tbody>
                {block.transactions.map((tx: any) => (
                  <Tr key={tx.id}>
                    <Td isTruncated maxW="200px">
                      <Link
                        as={RouterLink}
                        to={`/transactions/${tx.id}`}
                        color="teal.500"
                      >
                        {tx.id.substring(0, 10)}...
                      </Link>
                    </Td>
                    <Td>
                      <Badge colorScheme={
                        tx.type === 'COINBASE' ? 'green' : 
                        tx.type === 'CREATE_ACCOUNT' ? 'purple' : 'blue'
                      }>
                        {tx.type}
                      </Badge>
                    </Td>
                    <Td isTruncated maxW="150px">
                      {tx.fromAddress ? (
                        <Link
                          as={RouterLink}
                          to={`/accounts/${tx.fromAddress}`}
                          color="blue.500"
                        >
                          {tx.fromAddress.substring(0, 10)}...
                        </Link>
                      ) : (
                        '系统'
                      )}
                    </Td>
                    <Td isTruncated maxW="150px">
                      <Link
                        as={RouterLink}
                        to={`/accounts/${tx.toAddress}`}
                        color="blue.500"
                      >
                        {tx.toAddress.substring(0, 10)}...
                      </Link>
                    </Td>
                    <Td>{tx.amount}</Td>
                    <Td>{tx.fee}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        ) : (
          <Alert status="info">
            <AlertIcon />
            该区块没有交易
          </Alert>
        )}
      </Box>

      <Flex justify="space-between">
        <Button
          as={RouterLink}
          to="/explorer"
          colorScheme="gray"
        >
          返回浏览器
        </Button>
        <Flex>
          {block.index > 0 && (
            <Button
              as={RouterLink}
              to={`/blocks/${block.index - 1}`}
              colorScheme="teal"
              variant="outline"
              mr={2}
            >
              上一个区块
            </Button>
          )}
          {block.index < state.currentHeight && (
            <Button
              as={RouterLink}
              to={`/blocks/${block.index + 1}`}
              colorScheme="teal"
            >
              下一个区块
            </Button>
          )}
        </Flex>
      </Flex>
    </Container>
  );
};

export default BlockDetails; 