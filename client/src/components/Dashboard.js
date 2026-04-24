import Doctor from "./Doctor.js"
import Patient from "./Patient.js"
import Insurer from "./Insurer.js"
import { useEffect, useState } from "react"

const Dashboard = ({mediChain, token, account, ipfs}) => {
    const [ethValue, setEthValue] = useState(1); // Default to 1 to avoid division by zero

    useEffect(() => {
        // Redirect to login if no token
        if(token==="" || !token) {
            window.location.href = '/login';
            return;
        }
        // Fetch ETH exchange rate with error handling
        fetch('https://api.coinbase.com/v2/exchange-rates?currency=ETH')
            .then(res => res.json())
            .then(res => {
                if(res?.data?.rates?.INR) {
                    setEthValue(res.data.rates.INR);
                }
            })
            .catch(err => {
                console.warn('Could not fetch ETH exchange rate:', err);
                // Keep default value of 1
            });
    }, [])

    // Wait for contract to be ready
    if(!mediChain) {
        return <div className="dash"><div className="box"><h2>Loading contract...</h2></div></div>;
    }

    if(!token || token === "") {
        return null;
    }

    return (
        <div className="dash">
            {token==="1" ? <Patient ipfs={ipfs} ethValue={ethValue} mediChain={mediChain} account={account} /> : token==="2" ? <Doctor ipfs={ipfs} mediChain={mediChain} account={account} /> : token==="3" ? <Insurer ipfs={ipfs} ethValue={ethValue} mediChain={mediChain} account={account} /> : <></>}
        </div>
    )
}


export default Dashboard