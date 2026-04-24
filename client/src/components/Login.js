import { useEffect, useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

const Login = ({mediChain, connectWallet, token, account, setToken, setAccount, ganacheAccounts, selectAccount}) => {
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if(account==="") {
            setError('Please connect a wallet first');
            return;
        }
        if(!mediChain) {
            setError('Contract is still loading. Please wait a moment and try again.');
            return;
        }
        try {
            var res = await mediChain.methods.patientInfo(account).call()
            if(res.exists){
                setToken('1');
                localStorage.setItem('token', '1');
                localStorage.setItem('account', account);
                return navigate('/dashboard')
            }
            res = await mediChain.methods.doctorInfo(account).call()
            if(res.exists){
                setToken('2');
                localStorage.setItem('token', '2');
                localStorage.setItem('account', account);
                return navigate('/dashboard')
            }
            res = await mediChain.methods.insurerInfo(account).call()
            if(res.exists){
                setToken('3');
                localStorage.setItem('token', '3');
                localStorage.setItem('account', account);
                return navigate('/dashboard')
            }
            setError('This account is not registered. Please register first.');
            localStorage.removeItem('token')
            localStorage.removeItem('account')
            setToken('');
            setAccount('');
        } catch(err) {
            console.error('Login error:', err);
            setError('Error during login. Check console for details.');
        }
    }

    useEffect(() => {
        if(mediChain){   
            var t = localStorage.getItem('token')
            var a = localStorage.getItem('account')
            t = t ? t : ""
            a = a ? a : ""
            if((t!=="" || a!=="") && (a===account || account==='')){
                if(t==="1"){
                    mediChain.methods.patientInfo(a).call().then((res) => {
                        if(res.exists){
                            setToken(t);
                            setAccount(a);            
                            return navigate('/dashboard')
                        }else{
                            localStorage.removeItem('token')
                            localStorage.removeItem('account')
                            setToken('');
                            setAccount('');
                        }
                    })
                }else if(t==="2"){
                    mediChain.methods.doctorInfo(a).call().then((res) => {
                        if(res.exists){
                            setToken(t);
                            setAccount(a);
                            return navigate('/dashboard')
                        }else{
                            localStorage.removeItem('token')
                            localStorage.removeItem('account')
                            setToken('');
                            setAccount('');
                        }
                    })
                }else if(t==="3"){
                    mediChain.methods.insurerInfo(a).call().then((res) => {
                        if(res.exists){
                            setToken(t);
                            setAccount(a);
                            return navigate('/dashboard')
                        }else{
                            localStorage.removeItem('token')
                            localStorage.removeItem('account')
                            setToken('');
                            setAccount('');
                        }
                    })
                }
            }
        }
    }, [mediChain])

    return (
        <div className='login'>
            <div className='box'>
                <h2>Login</h2>
                <br />
                {error && <Alert variant="danger">{error}</Alert>}
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3" controlId="formWallet">
                        <Form.Label>Connect Wallet</Form.Label>
                        { account === "" ?
                            <>
                                { ganacheAccounts && ganacheAccounts.length > 0 ? (
                                    <Form.Select onChange={(e) => {
                                        setError('');
                                        selectAccount(e.target.value);
                                    }} defaultValue="">
                                        <option value="" disabled>Select a Ganache Account</option>
                                        {ganacheAccounts.map((acc, idx) => (
                                            <option key={idx} value={acc}>Account {idx+1}: {acc.substring(0,10)}...{acc.substring(38)}</option>
                                        ))}
                                    </Form.Select>
                                ) : (
                                    <Form.Control type="button" value="Connect to Wallet" onClick={connectWallet}/>
                                )}
                            </>
                        : <Form.Control type="button" disabled value={`Connected: ${account.substring(0,10)}...${account.substring(38)}`}/>
                        }
                    </Form.Group>
                    <Button variant="coolColor" type="submit" className="w-100 mt-4">
                        Submit
                    </Button>
                </Form>
            </div>
        </div>
    )
}


export default Login