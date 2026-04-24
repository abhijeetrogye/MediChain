import { useEffect, useState } from 'react';
import Web3 from 'web3';
import MediChain from './contracts/MediChain.json';
import Dashboard from './components/Dashboard.js';
import Home from './components/Home.js';
import Login from './components/Login.js';
import Register from './components/Register.js';
import Footer from './components/Footer';
import SiteNavbar from './components/SiteNavbar';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Local record store (replaces IPFS since Infura IPFS keys are not configured)
// Records are stored in-memory and in localStorage for persistence across reloads
const localRecordStore = {
  _getStore() {
    try {
      return JSON.parse(localStorage.getItem('medichain_records') || '{}');
    } catch {
      return {};
    }
  },
  _saveStore(store) {
    localStorage.setItem('medichain_records', JSON.stringify(store));
  },
  async add(buffer) {
    const data = buffer.toString ? buffer.toString() : new TextDecoder().decode(buffer);
    // Create a simple hash from the content
    const hash = 'Qm' + btoa(Date.now().toString() + Math.random().toString()).replace(/[^a-zA-Z0-9]/g, '').substring(0, 44);
    const store = this._getStore();
    store[hash] = data;
    this._saveStore(store);
    return { path: hash };
  },
  async get(hash) {
    const store = this._getStore();
    return store[hash] || null;
  }
};

// Helper to fetch a record from local store
export const fetchRecord = async (hash) => {
  const store = localRecordStore._getStore();
  const data = store[hash];
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return null;
};

function App() {
  const [account, setAccount] = useState(localStorage.getItem('account') || '');
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [mediChain, setMediChain] = useState(null);
  const [ganacheAccounts, setGanacheAccounts] = useState([]);
  const [web3Instance, setWeb3Instance] = useState(null);

  const connectWallet = async () => {
    if (window.ethereum) {
      // MetaMask is available - use it
      window.ethereum.request({ method: 'eth_requestAccounts'})
        .then(result => {
          setAccount(result[0]);
        })
        .catch(error => {
          console.log(error)
        });
      window.ethereum.on('chainChanged', () => window.location.reload());
    } else if (web3Instance) {
      // No MetaMask - use Ganache accounts directly
      const accounts = await web3Instance.eth.getAccounts();
      setGanacheAccounts(accounts);
      if (accounts.length > 0) {
        setAccount(accounts[0]);
      }
    } else {
      alert('Cannot connect: No Web3 provider available. Make sure Ganache is running on port 8545.');
    }
  }

  const selectAccount = (addr) => {
    setAccount(addr);
  }

  const getContractInstance = async () => {
    const web3 = new Web3(window.ethereum || Web3.givenProvider || 'http://localhost:8545')
    setWeb3Instance(web3);
    
    // Pre-fetch Ganache accounts so they're available for the account picker
    try {
      const accounts = await web3.eth.getAccounts();
      setGanacheAccounts(accounts);
    } catch(e) {
      console.log('Could not fetch accounts from Ganache:', e);
    }

    const networkId = await web3.eth.net.getId()
    const networkData = MediChain.networks[networkId]
    if(networkData){
      const mediChain = new web3.eth.Contract(MediChain.abi, networkData.address)
      setMediChain(mediChain)
      console.log(await mediChain.methods.name().call())
    }else{
      alert('Smart contract not deployed on this network')
    }
  }

  useEffect(() => {
    getContractInstance()
  }, [])

  return (
    <Router>
      <SiteNavbar token={token} account={account} setAccount={setAccount} setToken={setToken}/>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/login' element={<Login mediChain={mediChain} token={token} setToken={setToken} setAccount={setAccount} connectWallet={connectWallet} account={account} ganacheAccounts={ganacheAccounts} selectAccount={selectAccount}/>} />
        <Route path='/dashboard' element={<Dashboard mediChain={mediChain} token={token} account={account} ipfs={localRecordStore}/>} />
        <Route path='/register' element={<Register mediChain={mediChain} ipfs={localRecordStore} token={token} setToken={setToken} setAccount={setAccount} connectWallet={connectWallet} account={account} ganacheAccounts={ganacheAccounts} selectAccount={selectAccount} />} />
      </Routes>
      <Footer/>
    </Router>
  );
}

export default App;
