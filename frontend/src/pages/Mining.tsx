import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Stack,
  Text,
  useToast,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatGroup,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Progress,
  Badge,
  Card,
  CardHeader,
  CardBody,
  Divider,
} from '@chakra-ui/react';
import { useBlockchain } from '../context/BlockchainContext';

const Mining: React.FC = () => {
  const { state, mineBlock, refreshBlockchain } = useBlockchain();
  const [minerAddress, setMinerAddress] = useState('');
  const [isMining, setIsMining] = useState(false);
  const [miningTime, setMiningTime] = useState(0);
  const [miningInterval, setMiningInterval] = useState<NodeJS.Timeout | null>(null);
  const [minedBlocks, setMinedBlocks] = useState(0);
  const toast = useToast();

  // 监听区块链状态变化
  useEffect(() => {
    // 当区块数量增加时，可能是我们的挖矿请求成功了
    if (isMining && miningInterval) {
      clearInterval(miningInterval);
      setIsMining(false);
      setMiningInterval(null);
      setMinedBlocks((prev) => prev + 1);
      
      toast({
        title: '区块已被挖出',
        description: `成功挖出一个新区块，耗时 ${miningTime} 秒`,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });
    }
  }, [state.currentHeight]);

  // 开始挖矿
  const startMining = () => {
    if (!minerAddress) {
      toast({
        title: '地址错误',
        description: '请输入有效的矿工地址',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsMining(true);
    setMiningTime(0);
    
    // 开始计时
    const interval = setInterval(() => {
      setMiningTime((prev) => prev + 1);
    }, 1000);
    
    setMiningInterval(interval);
    
    // 发送挖矿请求
    mineBlock(minerAddress);
    
    toast({
      title: '挖矿已启动',
      description: '正在尝试挖出一个新区块...',
      status: 'info',
      duration: 3000,
      isClosable: true,
    });
  };

  // 停止挖矿
  const stopMining = () => {
    if (miningInterval) {
      clearInterval(miningInterval);
    }
    setIsMining(false);
    setMiningInterval(null);
    
    toast({
      title: '挖矿已停止',
      description: '已停止挖矿过程',
      status: 'info',
      duration: 3000,
      isClosable: true,
    });
  };

  return (
    <Container maxW="container.md" py={10}>
      <Stack spacing={8}>
        <Box textAlign="center">
          <Heading as="h1" size="xl" mb={2}>
            区块链挖矿
          </Heading>
          <Text color="gray.600">
            通过挖矿验证交易并创建新区块，获取代币奖励
          </Text>
        </Box>

        <StatGroup>
          <Stat>
            <StatLabel>当前区块高度</StatLabel>
            <StatNumber>{state.currentHeight}</StatNumber>
            <StatHelpText>区块总数量</StatHelpText>
          </Stat>

          <Stat>
            <StatLabel>挖矿难度</StatLabel>
            <StatNumber>{state.difficulty}</StatNumber>
            <StatHelpText>难度越高，挖矿越慢</StatHelpText>
          </Stat>

          <Stat>
            <StatLabel>挖矿奖励</StatLabel>
            <StatNumber>{state.miningReward} 代币</StatNumber>
            <StatHelpText>成功挖出区块的奖励</StatHelpText>
          </Stat>
        </StatGroup>

        <Card variant="outline">
          <CardHeader>
            <Heading size="md">挖矿控制台</Heading>
          </CardHeader>
          <CardBody>
            <Stack spacing={5}>
              <FormControl isRequired>
                <FormLabel>矿工地址</FormLabel>
                <Input
                  placeholder="输入接收挖矿奖励的地址"
                  value={minerAddress}
                  onChange={(e) => setMinerAddress(e.target.value)}
                  isDisabled={isMining}
                />
              </FormControl>

              {isMining ? (
                <Box>
                  <Text mb={2}>
                    正在挖矿中...{' '}
                    <Badge colorScheme="green" fontSize="0.8em">
                      {miningTime} 秒
                    </Badge>
                  </Text>
                  <Progress size="sm" isIndeterminate colorScheme="green" />
                </Box>
              ) : (
                <Box>
                  <Text mb={2}>
                    挖矿状态:{' '}
                    <Badge colorScheme="gray" fontSize="0.8em">
                      闲置
                    </Badge>
                  </Text>
                  <Progress size="sm" value={0} colorScheme="gray" />
                </Box>
              )}

              <Stack direction="row" spacing={4}>
                <Button
                  colorScheme="blue"
                  onClick={startMining}
                  isLoading={isMining}
                  loadingText="挖矿中"
                  isDisabled={isMining}
                  width="full"
                >
                  开始挖矿
                </Button>
                <Button
                  colorScheme="red"
                  onClick={stopMining}
                  isDisabled={!isMining}
                  width="full"
                >
                  停止挖矿
                </Button>
              </Stack>

              {minedBlocks > 0 && (
                <Alert status="success" borderRadius="md">
                  <AlertIcon />
                  <Box>
                    <AlertTitle>挖矿成功！</AlertTitle>
                    <AlertDescription>
                      已成功挖出 {minedBlocks} 个区块。
                    </AlertDescription>
                  </Box>
                </Alert>
              )}
            </Stack>
          </CardBody>
        </Card>

        <Box>
          <Heading size="md" mb={4}>
            什么是挖矿？
          </Heading>
          <Text mb={4}>
            在区块链中，挖矿是通过解决复杂的数学问题（工作量证明）来验证交易并创建新区块的过程。
            这个过程需要计算资源，成功的矿工会获得代币奖励作为回报。
          </Text>

          <Divider my={4} />

          <Stack spacing={4}>
            <Text fontWeight="bold">挖矿过程包括：</Text>
            <Text>1. 收集未确认的交易</Text>
            <Text>2. 验证交易的有效性</Text>
            <Text>3. 尝试不同的随机数（nonce）来找到满足难度要求的区块哈希</Text>
            <Text>4. 成功后，将新区块广播到网络并获得奖励</Text>
          </Stack>

          <Alert status="info" mt={4} borderRadius="md">
            <AlertIcon />
            <AlertDescription>
              挖矿的难度会自动调整，以保持区块生成的稳定速度。难度越高，找到有效区块的概率越低，需要更多的计算尝试。
            </AlertDescription>
          </Alert>
        </Box>
      </Stack>
    </Container>
  );
};

export default Mining; 