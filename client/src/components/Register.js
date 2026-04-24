import { useEffect, useState } from 'react';
import { Button, Form, Alert } from 'react-bootstrap';
import { Buffer } from 'buffer';

const Register = ({mediChain, ipfs, connectWallet, token, account, setToken, setAccount, ganacheAccounts, selectAccount}) => {
    const [designation, setDesignation] = useState("1");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [age, setAge] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        if(account === "") {
            setError('Please connect a wallet first');
            return;
        }
        if(!mediChain) {
            setError('Contract is still loading. Please wait a moment.');
            return;
        }

        setLoading(true);
        
        try {
            if(designation==="1"){
                if(!age || parseInt(age) <= 0) {
                    setError('Please enter a valid age');
                    setLoading(false);
                    return;
                }
                // Create the patient record and store it locally (replacing IPFS)
                var record = Buffer(JSON.stringify({
                    name: name,
                    email: email,
                    address: account,
                    age: age,
                    treatments: []
                }));
                const result = await ipfs.add(record);
                console.log('Record stored with hash:', result.path);
                await mediChain.methods.register(name, age, parseInt(designation), email, result.path).send({from: account, gas: 3000000});
                alert('Registration successful! Redirecting to login...');
                window.location.href = '/login';
            } else {
                // Doctor or Insurer - no record needed
                await mediChain.methods.register(name, 0, parseInt(designation), email, "none").send({from: account, gas: 3000000});
                alert('Registration successful! Redirecting to login...');
                window.location.href = '/login';
            }
        } catch(err) {
            console.error('Registration error:', err);
            if(err.message && err.message.includes('revert')) {
                setError('Transaction reverted. This account or email may already be registered.');
            } else {
                setError('Registration failed: ' + (err.message || 'Unknown error'));
            }
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        var t = localStorage.getItem('token')
        var a = localStorage.getItem('account')
        t = t ? t : ""
        a = a ? a : ""
        if(t!=="" && a!=="") {
            // Already logged in, redirect to login which will auto-redirect to dashboard
            window.location.href = '/login';
        }
    }, [])

    return (
        <div className='register'>
            <div className='box'>
                <h2>Register</h2>
                <br />
                {error && <Alert variant="danger">{error}</Alert>}
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3" controlId="formWallet">
                        <Form.Label>Connect Wallet</Form.Label>
                        { account === "" ?
                            <>
                                { ganacheAccounts && ganacheAccounts.length > 0 ? (
                                    <Form.Select onChange={(e) => selectAccount(e.target.value)} defaultValue="">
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
                    <Form.Group className="mb-3" controlId="formDesignation">
                        <Form.Label>Designation</Form.Label>
                        <Form.Select onChange={(e) => setDesignation(e.target.value)} value={designation}>
                            <option value="1">Patient</option>
                            <option value="2">Doctor</option>
                            <option value="3">Insurance Provider</option>
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3" controlId="formName">
                        <Form.Label>Name</Form.Label>
                        <Form.Control required type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" />
                    </Form.Group>
                    <Form.Group className="mb-3" controlId="formEmail">
                        <Form.Label>Email</Form.Label>
                        <Form.Control required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
                    </Form.Group>
                    { designation==="1" ?
                    <Form.Group className="mb-3" controlId="formAge">
                        <Form.Label>Age</Form.Label>
                        <Form.Control required type="number" value={age} min={1} onChange={(e) => setAge(e.target.value)} placeholder="Enter your age" />
                    </Form.Group>
                    : <></>
                    }
                    <Button variant="coolColor" type="submit" disabled={loading} className="w-100 mt-4">
                        {loading ? 'Submitting...' : 'Submit'}
                    </Button>
                </Form>
            </div>
        </div>
    )
}


export default Register