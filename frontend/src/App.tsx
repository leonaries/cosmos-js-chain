import React from 'react';
import { ChakraProvider, Box, CSSReset } from '@chakra-ui/react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// 导入页面组件
import Home from './pages/Home';
import BlockExplorer from './pages/BlockExplorer';
import AccountDetails from './pages/AccountDetails';
import BlockDetails from './pages/BlockDetails';
import TransactionDetails from './pages/TransactionDetails';
import CreateAccount from './pages/CreateAccount';
import CreateTransaction from './pages/CreateTransaction';
import Mining from './pages/Mining';

// 导入通用组件
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// 导入数据上下文
import { BlockchainProvider } from './context/BlockchainContext';

const App: React.FC = () => {
  return (
    <ChakraProvider>
      <CSSReset />
      <BlockchainProvider>
        <Router>
          <Box minHeight="100vh" display="flex" flexDirection="column">
            <Navbar />
            <Box flex="1" p={4}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/explorer" element={<BlockExplorer />} />
                <Route path="/blocks/:height" element={<BlockDetails />} />
                <Route path="/transactions/:id" element={<TransactionDetails />} />
                <Route path="/accounts/:address" element={<AccountDetails />} />
                <Route path="/create-account" element={<CreateAccount />} />
                <Route path="/create-transaction" element={<CreateTransaction />} />
                <Route path="/mining" element={<Mining />} />
              </Routes>
            </Box>
            <Footer />
          </Box>
        </Router>
      </BlockchainProvider>
    </ChakraProvider>
  );
};

export default App; 