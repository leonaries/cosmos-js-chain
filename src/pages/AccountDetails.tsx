import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  Stat,
  StatLabel,
  StatNumber,
  StatGroup,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Link,
  Badge,
  Spinner,
  Alert,
  AlertIcon,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Flex,
} from '@chakra-ui/react';
import { Link as RouterLink, useParams, useNavigate } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const AccountDetails: React.FC = () => {
  const { address } = useParams<{ address: string }>();
  const navigate = useNavigate();
  const { state, getAccount } = useBlockchain();
  const [account, setAccount] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAccount = async () => {
      if (address) {
        setLoading(true);
        const accountData = await getAccount(address);
        setAccount(accountData);
        setLoading(false);
      }
    };

    fetchAccount();
  }, [address, getAccount]);

  // 找出涉及此账户的交易
  const findAccountTransactions = () => {
    const transactions: any[] = [];

    // 检查所有区块中的交易
    state.blocks.forEach(block => {
      block.transactions.forEach(tx => {
        if (
          (tx.fromAddress && tx.fromAddress === address) || 
          tx.toAddress === address
        ) {
          transactions.push({
            ...tx,
            blockHeight: block.index,
            confirmed: true
          });
        }
      });
    });

    // 检查挂起的交易
    state.pendingTransactions.forEach(tx => {
      if (
        (tx.fromAddress && tx.fromAddress === address) || 
        tx.toAddress === address
      ) {
        transactions.push({
          ...tx,
          confirmed: false
        });
      }
    });

    return transactions.sort((a, b) => b.timestamp - a.timestamp);
  };

  const transactions = findAccountTransactions();

  if (loading) {
    return (
      <Container maxW="container.md" py={10}>
        <Flex justifyContent="center" alignItems="center" minH="300px">
          <Spinner size="xl" />
        </Flex>
      </Container>
    );
  }

  if (!account) {
    return (
      <Container maxW="container.md" py={10}>
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          找不到地址为 {address} 的账户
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

  return (
    <Container maxW="container.lg" py={10}>
      <Box mb={8}>
        <Heading as="h1" size="xl" mb={2}>
          账户详情
        </Heading>
        <Text fontSize="sm" color="gray.500">
          地址: {address}
        </Text>
      </Box>

      <StatGroup mb={8}>
        <Stat>
          <StatLabel>余额</StatLabel>
          <StatNumber>{account.balance} 代币</StatNumber>
        </Stat>
        <Stat>
          <StatLabel>创建于</StatLabel>
          <StatNumber>{new Date(account.createdAt).toLocaleString()}</StatNumber>
        </Stat>
        <Stat>
          <StatLabel>Nonce</StatLabel>
          <StatNumber>{account.nonce}</StatNumber>
        </Stat>
      </StatGroup>

      <Box mb={8}>
        <Heading as="h2" size="lg" mb={4}>
          交易记录
        </Heading>
        {transactions.length > 0 ? (
          <Box overflowX="auto">
            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>交易ID</Th>
                  <Th>类型</Th>
                  <Th>方向</Th>
                  <Th>另一方地址</Th>
                  <Th>金额</Th>
                  <Th>状态</Th>
                </Tr>
              </Thead>
              <Tbody>
                {transactions.map((tx) => {
                  const isSender = tx.fromAddress === address;
                  const counterpartyAddress = isSender ? tx.toAddress : tx.fromAddress || '系统';
                  
                  return (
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
                      <Td>
                        <Badge colorScheme={isSender ? 'red' : 'green'}>
                          {isSender ? '发送' : '接收'}
                        </Badge>
                      </Td>
                      <Td isTruncated maxW="150px">
                        {counterpartyAddress === '系统' ? '系统' : 
                          <Link
                            as={RouterLink}
                            to={`/accounts/${counterpartyAddress}`}
                            color="blue.500"
                          >
                            {counterpartyAddress.substring(0, 10)}...
                          </Link>
                        }
                      </Td>
                      <Td>{tx.amount} 代币</Td>
                      <Td>
                        {tx.confirmed ? (
                          <Badge colorScheme="green">
                            已确认 ({tx.blockHeight && `区块 #${tx.blockHeight}`})
                          </Badge>
                        ) : (
                          <Badge colorScheme="yellow">挂起中</Badge>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
          </Box>
        ) : (
          <Alert status="info">
            <AlertIcon />
            该账户暂无交易记录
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
        <Button
          as={RouterLink}
          to="/create-transaction"
          colorScheme="teal"
          state={{ fromAddress: address }}
        >
          创建新交易
        </Button>
      </Flex>
    </Container>
  );
};

export default AccountDetails; 