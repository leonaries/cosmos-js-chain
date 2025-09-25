import React, { useState } from 'react';
import {
  Box,
  Button,
  Container,
  FormControl,
  FormLabel,
  FormHelperText,
  Input,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
  Select,
  Heading,
  Text,
  useToast,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Stack,
  InputGroup,
  InputRightAddon,
  Divider,
} from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useBlockchain } from '../context/BlockchainContext';

const CreateTransaction: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { createTransaction, state } = useBlockchain();
  
  // 获取URL参数
  const locationState: any = location.state;
  
  const [formData, setFormData] = useState({
    fromAddress: locationState?.fromAddress || '',
    toAddress: '',
    amount: 0,
    fee: 0,
    privateKey: '',
    type: 'REGULAR',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNumberChange = (name: string, value: number) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.fromAddress) {
      setError('请输入发送方地址');
      return false;
    }
    
    if (!formData.toAddress) {
      setError('请输入接收方地址');
      return false;
    }
    
    if (formData.amount <= 0) {
      setError('金额必须大于0');
      return false;
    }
    
    if (formData.fee < 0) {
      setError('手续费不能为负数');
      return false;
    }
    
    if (!formData.privateKey) {
      setError('请输入私钥以签署交易');
      return false;
    }
    
    setError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await createTransaction(
        formData.fromAddress,
        formData.toAddress,
        formData.amount,
        formData.fee,
        formData.privateKey,
        formData.type
      );
      
      if (result) {
        setSuccess(`交易已成功创建！交易ID: ${result.id.substring(0, 10)}...`);
        toast({
          title: '交易已创建',
          description: `交易已被提交到网络，等待矿工确认。`,
          status: 'success',
          duration: 5000,
          isClosable: true,
        });
        
        // 重置表单
        setFormData({
          fromAddress: formData.fromAddress,
          toAddress: '',
          amount: 0,
          fee: 0,
          privateKey: '',
          type: 'REGULAR',
        });
      } else {
        setError('创建交易失败，请检查您的输入。');
      }
    } catch (err) {
      setError(`交易失败: ${(err as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 检查发送方账户余额
  const senderAccount = state.accounts.find(
    (account) => account.address === formData.fromAddress
  );
  
  return (
    <Container maxW="container.md" py={10}>
      <Heading as="h1" size="xl" mb={2}>
        创建交易
      </Heading>
      <Text mb={8} color="gray.600">
        创建一个新的交易，将代币从一个账户发送到另一个账户
      </Text>

      {error && (
        <Alert status="error" mb={4} borderRadius="md">
          <AlertIcon />
          <AlertTitle mr={2}>错误:</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert status="success" mb={4} borderRadius="md">
          <AlertIcon />
          <AlertTitle mr={2}>成功:</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={6}>
          <FormControl isRequired>
            <FormLabel>发送方地址</FormLabel>
            <Input
              name="fromAddress"
              value={formData.fromAddress}
              onChange={handleChange}
            />
            {senderAccount && (
              <FormHelperText>
                账户余额: {senderAccount.balance} 代币
              </FormHelperText>
            )}
          </FormControl>

          <FormControl isRequired>
            <FormLabel>接收方地址</FormLabel>
            <Input
              name="toAddress"
              value={formData.toAddress}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl isRequired>
            <FormLabel>金额</FormLabel>
            <NumberInput
              min={0}
              value={formData.amount}
              onChange={(_, value) => handleNumberChange('amount', value)}
            >
              <NumberInputField />
              <NumberInputStepper>
                <NumberIncrementStepper />
                <NumberDecrementStepper />
              </NumberInputStepper>
            </NumberInput>
            <FormHelperText>要发送的代币数量</FormHelperText>
          </FormControl>

          <FormControl>
            <FormLabel>手续费</FormLabel>
            <NumberInput
              min={0}
              value={formData.fee}
              onChange={(_, value) => handleNumberChange('fee', value)}
            >
              <NumberInputField />
              <NumberInputStepper>
                <NumberIncrementStepper />
                <NumberDecrementStepper />
              </NumberInputStepper>
            </NumberInput>
            <FormHelperText>
              给予矿工的奖励，更高的手续费可能会使交易更快被处理
            </FormHelperText>
          </FormControl>

          <FormControl>
            <FormLabel>交易类型</FormLabel>
            <Select
              name="type"
              value={formData.type}
              onChange={handleChange}
            >
              <option value="REGULAR">常规转账</option>
              <option value="CREATE_ACCOUNT">创建账户</option>
            </Select>
          </FormControl>

          <FormControl isRequired>
            <FormLabel>私钥</FormLabel>
            <Input
              name="privateKey"
              type="password"
              value={formData.privateKey}
              onChange={handleChange}
              placeholder="用于签署交易的私钥"
            />
            <FormHelperText>
              私钥用于签署交易，不会发送到服务器
            </FormHelperText>
          </FormControl>

          <Divider my={2} />

          {formData.amount > 0 && formData.fromAddress && senderAccount && (
            <Box p={4} bg="gray.50" borderRadius="md">
              <Text fontWeight="bold" mb={2}>
                交易总结
              </Text>
              <Stack spacing={1}>
                <Text fontSize="sm">
                  发送: {formData.amount} 代币
                </Text>
                <Text fontSize="sm">
                  手续费: {formData.fee} 代币
                </Text>
                <Text fontSize="sm" fontWeight="bold">
                  总计: {formData.amount + formData.fee} 代币
                </Text>
                {senderAccount.balance < formData.amount + formData.fee && (
                  <Alert status="error" size="sm" mt={2}>
                    <AlertIcon />
                    余额不足
                  </Alert>
                )}
              </Stack>
            </Box>
          )}

          <Button
            mt={4}
            colorScheme="teal"
            isLoading={isLoading}
            type="submit"
            disabled={
              senderAccount && 
              senderAccount.balance < formData.amount + formData.fee
            }
          >
            创建交易
          </Button>
        </Stack>
      </form>
    </Container>
  );
};

export default CreateTransaction; 