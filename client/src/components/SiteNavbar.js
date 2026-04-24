import Identicon from 'identicon.js';
import { Container, Nav, Navbar } from "react-bootstrap";
import { Link, useNavigate } from 'react-router-dom';

const SiteNavbar = ({token, account, setAccount, setToken}) => {
    const navigate = useNavigate()
    
    const logout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('account')
        setToken('')
        setAccount('');
        navigate('/login');
    }
    return (
        <Navbar collapseOnSelect expand="md" fixed="top" className="site-navbar">
            <Container>
                <Navbar.Brand as={Link} to="/" className="d-flex align-items-center" style={{ textDecoration: 'none' }}>
                    <span style={{ fontSize: '1.6rem', marginRight: '6px' }}>🏥</span>
                    <span style={{ fontWeight: 700, fontSize: '1.4rem', letterSpacing: '0.5px', color: '#1a1a2e' }}>
                        Medi<span style={{ color: '#0d6efd' }}>Chain</span>
                    </span>
                </Navbar.Brand>
                <Nav justify>
                    { token!=='' && account!=="" ? 
                        <>
                            <Nav.Link className='img'>
                                <img
                                    className='ml-2'
                                    width='40'
                                    height='40'
                                    src={`data:image/png;base64,${new Identicon(account, 40).toString()}`}
                                    alt="profile"
                                />
                            </Nav.Link>
                            <Nav.Link>
                                <small className='text-nav'>
                                    {account.slice(0, 5)+ '...' + account.slice(-4)}
                                </small>
                            </Nav.Link>
                            <Nav.Link onClick={logout}>
                                <small className='text-nav'>
                                    Log&nbsp;Out
                                </small>
                            </Nav.Link>
                        </>
                        : 
                        <>
                            <Nav.Link as={Link} to="/login" >
                                <small className='text-nav'>
                                    Login
                                </small>
                            </Nav.Link>
                            <Nav.Link  as={Link} to="/register" >
                                <small className='text-nav'>
                                    Register
                                </small>
                            </Nav.Link>
                        </>
                    }
                </Nav>
            </Container>
        </Navbar>
    )
}


export default SiteNavbar
