import { Container, Row, Col, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import HomePng from '../assets/home.png'

const Home = () => {
    const navigate = useNavigate();
    return (
        <div className="home" style={{ marginTop: '15vh' }}>
            <Container>
                <Row className="align-items-center">
                    <Col md={6} style={{ paddingRight: '3rem' }}>
                        <h1 style={{ fontWeight: '700', fontSize: '3.5rem', color: 'var(--text-main)', lineHeight: '1.2', marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
                            Your Medical Records, <span style={{ color: 'var(--primary)' }}>Secured.</span>
                        </h1>
                        <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: '2.5rem', lineHeight: '1.6' }}>
                            Empowering patients, doctors, and insurers with an immutable, transparent, and private healthcare ecosystem powered by blockchain.
                        </p>
                        <Button 
                            variant="coolColor" 
                            size="lg" 
                            style={{ padding: '0.8rem 2rem', fontSize: '1.2rem' }}
                            onClick={() => navigate('/register')}
                        >
                            Get Started
                        </Button>
                    </Col>
                    <Col md={6}>
                        <img src={HomePng} width="100%" alt="MediChain Hero" style={{ filter: 'drop-shadow(0 20px 25px rgba(0,0,0,0.1))' }} />
                    </Col>
                </Row>
            </Container>
        </div>
    )
}

export default Home