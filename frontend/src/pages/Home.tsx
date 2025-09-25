import React from 'react';
import {
  Box,
  Heading,
  Container,
  Text,
  Button,
  Stack,
  Icon,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  useColorModeValue,
  Link,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const Home: React.FC = () => {
  const { state, refreshBlockchain } = useBlockchain();
  const {
    blocks,
    pendingTransactions,
    accounts,
    currentHeight,
    difficulty,
    miningReward,
    isLoading,
  } = state;

  // 获取最新的区块
  const latestBlocks = blocks.slice(-5).reverse();

  return (
    <Container maxW={'5xl'}>
      <Stack
        as={Box}
        textAlign={'center'}
        spacing={{ base: 8, md: 14 }}
        py={{ base: 10, md: 20 }}
      >
        <Heading
          fontWeight={600}
          fontSize={{ base: '2xl', sm: '4xl', md: '6xl' }}
          lineHeight={'110%'}
        >
          CosmosJSChain <br />
          <Text as={'span'} color={'green.400'}>
            区块链浏览器
          </Text>
        </Heading>
        <Text color={'gray.500'}>
          一个基于Cosmos构建的简单区块链，支持代币生产、用户创建、代币转账和挖矿。
          探索区块链数据，创建账户，发送交易，体验区块链技术的魅力！
        </Text>
        <Stack
          direction={'column'}
          spacing={3}
          align={'center'}
          alignSelf={'center'}
          position={'relative'}
        >
          <Button
            colorScheme={'green'}
            bg={'green.400'}
            rounded={'full'}
            px={6}
            as={RouterLink}
            to={'/explorer'}
            _hover={{
              bg: 'green.500',
            }}
          >
            开始探索
          </Button>
          <Button variant={'link'} colorScheme={'blue'} size={'sm'} onClick={refreshBlockchain}>
            刷新区块链数据
          </Button>
        </Stack>
      </Stack>

      {/* 统计信息 */}
      <SimpleGrid columns={{ base: 1, md: 4 }} spacing={{ base: 5, lg: 8 }}>
        <Stat
          px={{ base: 4, md: 8 }}
          py={'5'}
          shadow={'xl'}
          border={'1px solid'}
          borderColor={useColorModeValue('gray.800', 'gray.500')}
          rounded={'lg'}
        >
          <StatLabel fontWeight={'medium'}>区块高度</StatLabel>
          <StatNumber fontSize={'2xl'} fontWeight={'medium'}>
            {currentHeight}
          </StatNumber>
          <StatHelpText>
            <Link as={RouterLink} to={`/blocks/${currentHeight}`} color={'blue.400'}>
              查看最新区块
            </Link>
          </StatHelpText>
        </Stat>

        <Stat
          px={{ base: 4, md: 8 }}
          py={'5'}
          shadow={'xl'}
          border={'1px solid'}
          borderColor={useColorModeValue('gray.800', 'gray.500')}
          rounded={'lg'}
        >
          <StatLabel fontWeight={'medium'}>挖矿难度</StatLabel>
          <StatNumber fontSize={'2xl'} fontWeight={'medium'}>
            {difficulty}
          </StatNumber>
          <StatHelpText>
            <Link as={RouterLink} to={'/mining'} color={'blue.400'}>
              开始挖矿
            </Link>
          </StatHelpText>
        </Stat>

        <Stat
          px={{ base: 4, md: 8 }}
          py={'5'}
          shadow={'xl'}
          border={'1px solid'}
          borderColor={useColorModeValue('gray.800', 'gray.500')}
          rounded={'lg'}
        >
          <StatLabel fontWeight={'medium'}>挖矿奖励</StatLabel>
          <StatNumber fontSize={'2xl'} fontWeight={'medium'}>
            {miningReward} 代币
          </StatNumber>
          <StatHelpText>每个区块的挖矿奖励</StatHelpText>
        </Stat>

        <Stat
          px={{ base: 4, md: 8 }}
          py={'5'}
          shadow={'xl'}
          border={'1px solid'}
          borderColor={useColorModeValue('gray.800', 'gray.500')}
          rounded={'lg'}
        >
          <StatLabel fontWeight={'medium'}>账户数量</StatLabel>
          <StatNumber fontSize={'2xl'} fontWeight={'medium'}>
            {accounts.length}
          </StatNumber>
          <StatHelpText>
            <Link as={RouterLink} to={'/create-account'} color={'blue.400'}>
              创建新账户
            </Link>
          </StatHelpText>
        </Stat>
      </SimpleGrid>

      {/* 最新区块 */}
      <Box mt={10}>
        <Heading as="h2" size="lg" mb={5}>
          最新区块
        </Heading>
        <SimpleGrid columns={{ base: 1, md: 1 }} spacing={5}>
          {latestBlocks.map((block) => (
            <Box
              key={block.hash}
              p={5}
              shadow="md"
              borderWidth="1px"
              borderRadius="lg"
              _hover={{
                shadow: 'lg',
                borderColor: 'green.500',
              }}
            >
              <Heading fontSize="xl" mb={2}>
                <Link as={RouterLink} to={`/blocks/${block.index}`} color={'blue.500'}>
                  区块 #{block.index}
                </Link>
              </Heading>
              <Text mb={2} fontSize="sm">
                哈希: {block.hash.substring(0, 16)}...
              </Text>
              <Text mb={2} fontSize="sm">
                时间: {new Date(block.timestamp).toLocaleString()}
              </Text>
              <Text mb={2} fontSize="sm">
                交易数量: {block.transactions.length}
              </Text>
              <Text fontSize="sm">矿工: {block.miner.substring(0, 10)}...</Text>
            </Box>
          ))}
        </SimpleGrid>
        <Box textAlign="center" mt={5}>
          <Button as={RouterLink} to="/explorer" colorScheme="teal" variant="outline">
            查看所有区块
          </Button>
        </Box>
      </Box>

      {/* 挂起交易 */}
      {pendingTransactions.length > 0 && (
        <Box mt={10}>
          <Heading as="h2" size="lg" mb={5}>
            挂起交易 ({pendingTransactions.length})
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 1 }} spacing={5}>
            {pendingTransactions.slice(0, 3).map((tx) => (
              <Box
                key={tx.id}
                p={5}
                shadow="md"
                borderWidth="1px"
                borderRadius="lg"
                _hover={{
                  shadow: 'lg',
                  borderColor: 'orange.500',
                }}
              >
                <Text mb={2} fontSize="sm">
                  ID: {tx.id.substring(0, 16)}...
                </Text>
                <Text mb={2} fontSize="sm">
                  从: {tx.fromAddress ? tx.fromAddress.substring(0, 10) + '...' : '系统'}
                </Text>
                <Text mb={2} fontSize="sm">
                  到: {tx.toAddress.substring(0, 10)}...
                </Text>
                <Text mb={2} fontSize="sm">
                  金额: {tx.amount} 代币
                </Text>
                <Text fontSize="sm">类型: {tx.type}</Text>
              </Box>
            ))}
          </SimpleGrid>
          {pendingTransactions.length > 3 && (
            <Box textAlign="center" mt={5}>
              <Button as={RouterLink} to="/explorer?tab=pending" colorScheme="orange" variant="outline">
                查看所有挂起交易
              </Button>
            </Box>
          )}
        </Box>
      )}

      {/* 快速操作 */}
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={10} mt={10}>
        <Box
          p={5}
          shadow="md"
          borderWidth="1px"
          borderRadius="lg"
          _hover={{
            shadow: 'lg',
            borderColor: 'blue.500',
          }}
          textAlign="center"
        >
          <Heading fontSize="xl" mb={4}>
            创建账户
          </Heading>
          <Text mb={4}>生成新的密钥对和地址，开始使用区块链。</Text>
          <Button as={RouterLink} to="/create-account" colorScheme="blue">
            创建账户
          </Button>
        </Box>
        <Box
          p={5}
          shadow="md"
          borderWidth="1px"
          borderRadius="lg"
          _hover={{
            shadow: 'lg',
            borderColor: 'green.500',
          }}
          textAlign="center"
        >
          <Heading fontSize="xl" mb={4}>
            发送交易
          </Heading>
          <Text mb={4}>创建新交易，向其他地址发送代币。</Text>
          <Button as={RouterLink} to="/create-transaction" colorScheme="green">
            创建交易
          </Button>
        </Box>
      </SimpleGrid>
    </Container>
  );
};

export default Home; 