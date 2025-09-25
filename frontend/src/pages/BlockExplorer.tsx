import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  Tab,
  Tabs,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Link,
  Text,
  Flex,
  Badge,
  Spinner,
  Alert,
  AlertIcon,
} from '@chakra-ui/react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const BlockExplorer: React.FC = () => {
  const { state } = useBlockchain();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tabIndex, setTabIndex] = useState(tabParam === 'pending' ? 1 : 0);

  // 反转区块顺序，最新的在最前
  const reversedBlocks = [...state.blocks].reverse();

  return (
    <Container maxW="container.xl" py={8}>
      <Heading as="h1" mb={6}>
        区块链浏览器
      </Heading>

      <Tabs 
        isFitted 
        variant="enclosed" 
        colorScheme="teal" 
        index={tabIndex}
        onChange={(index) => setTabIndex(index)}
        mb={6}
      >
        <TabList mb="1em">
          <Tab>区块</Tab>
          <Tab>挂起交易</Tab>
          <Tab>账户</Tab>
        </TabList>
        <TabPanels>
          {/* 区块面板 */}
          <TabPanel>
            <Heading size="md" mb={4}>
              区块列表
            </Heading>
            {state.isLoading ? (
              <Flex justifyContent="center" my={10}>
                <Spinner size="xl" />
              </Flex>
            ) : reversedBlocks.length > 0 ? (
              <Box overflowX="auto">
                <Table variant="simple">
                  <Thead>
                    <Tr>
                      <Th>高度</Th>
                      <Th>哈希</Th>
                      <Th>时间</Th>
                      <Th>交易数</Th>
                      <Th>矿工</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {reversedBlocks.map((block) => (
                      <Tr key={block.hash}>
                        <Td>
                          <Link
                            as={RouterLink}
                            to={`/blocks/${block.index}`}
                            color="teal.500"
                            fontWeight="medium"
                          >
                            {block.index}
                          </Link>
                        </Td>
                        <Td isTruncated maxW="200px">
                          {block.hash.substring(0, 16)}...
                        </Td>
                        <Td>{new Date(block.timestamp).toLocaleString()}</Td>
                        <Td>{block.transactions.length}</Td>
                        <Td isTruncated maxW="150px">
                          {block.miner.substring(0, 10)}...
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </Box>
            ) : (
              <Alert status="info">
                <AlertIcon />
                还没有区块，只有创世区块。开始挖矿来创建新区块！
              </Alert>
            )}
          </TabPanel>

          {/* 挂起交易面板 */}
          <TabPanel>
            <Heading size="md" mb={4}>
              挂起交易
            </Heading>
            {state.isLoading ? (
              <Flex justifyContent="center" my={10}>
                <Spinner size="xl" />
              </Flex>
            ) : state.pendingTransactions.length > 0 ? (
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
                    {state.pendingTransactions.map((tx) => (
                      <Tr key={tx.id}>
                        <Td isTruncated maxW="200px">
                          {tx.id.substring(0, 16)}...
                        </Td>
                        <Td>
                          <Badge 
                            colorScheme={
                              tx.type === 'COINBASE' ? 'green' : 
                              tx.type === 'CREATE_ACCOUNT' ? 'purple' : 'blue'
                            }
                          >
                            {tx.type}
                          </Badge>
                        </Td>
                        <Td isTruncated maxW="150px">
                          {tx.fromAddress ? tx.fromAddress.substring(0, 10) + '...' : '系统'}
                        </Td>
                        <Td isTruncated maxW="150px">
                          {tx.toAddress.substring(0, 10)}...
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
                没有挂起的交易。创建一个新交易！
              </Alert>
            )}
          </TabPanel>

          {/* 账户面板 */}
          <TabPanel>
            <Heading size="md" mb={4}>
              账户列表
            </Heading>
            {state.isLoading ? (
              <Flex justifyContent="center" my={10}>
                <Spinner size="xl" />
              </Flex>
            ) : state.accounts.length > 0 ? (
              <Box overflowX="auto">
                <Table variant="simple">
                  <Thead>
                    <Tr>
                      <Th>地址</Th>
                      <Th>余额</Th>
                      <Th>创建时间</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {state.accounts.map((account) => (
                      <Tr key={account.address}>
                        <Td isTruncated maxW="200px">
                          <Link
                            as={RouterLink}
                            to={`/accounts/${account.address}`}
                            color="teal.500"
                            fontWeight="medium"
                          >
                            {account.address.substring(0, 16)}...
                          </Link>
                        </Td>
                        <Td>{account.balance} 代币</Td>
                        <Td>{new Date(account.createdAt).toLocaleString()}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </Box>
            ) : (
              <Alert status="info">
                <AlertIcon />
                还没有账户。创建一个新账户开始使用区块链！
              </Alert>
            )}
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Container>
  );
};

export default BlockExplorer; 