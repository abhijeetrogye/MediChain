import React, { useEffect, useState, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.css';
import { Form, Button, Modal, Table, Dropdown, DropdownButton, Container, Row, Col } from 'react-bootstrap';
import Web3 from 'web3';
import { fetchRecord } from '../App'

const Insurer = ({mediChain, account, ethValue}) => {
    const [insurer, setInsurer] = useState(null);
    const [patList, setPatList] = useState([]);
    const [policyList, setPolicyList] = useState([]);
    const [polName, setPolName] = useState('');
    const [polCoverValue, setPolCoverValue] = useState('');
    const [polDuration, setPolDuration] = useState('');
    const [polPremium, setPolPremium] = useState('');
    const [claimsList, setClaimsList] = useState([]);
    const [showRecordModal, setShowRecordModal] = useState(false);
    const [patientRecord, setPatientRecord] = useState(null);
    const [loaded, setLoaded] = useState(false);
  
    const loadAllData = useCallback(async () => {
        if(!mediChain || !account || loaded) return;
        try {
            const ins = await mediChain.methods.insurerInfo(account).call();
            setInsurer(ins);

            const pol = await mediChain.methods.getInsurerPolicyList(account).call();
            setPolicyList(pol);

            const pat = await mediChain.methods.getInsurerPatientList(account).call();
            let pt = [];
            for(let i=0; i<pat.length; i++){
                let patient = await mediChain.methods.patientInfo(pat[i]).call();
                pt.push(patient);
            }
            setPatList(pt);

            const claimsIdList = await mediChain.methods.getInsurerClaims(account).call();
            let cl = [];
            for(let i=claimsIdList.length-1; i>=0; i--){
                let claim = await mediChain.methods.claims(claimsIdList[i]).call();
                let patient = await mediChain.methods.patientInfo(claim.patient).call();
                let doctor = await mediChain.methods.doctorInfo(claim.doctor).call();
                claim = {...claim, id: claimsIdList[i], patientEmail: patient.email, doctorEmail: doctor.email, policyName: claim.policyName};
                cl.push(claim);
            }
            setClaimsList(cl);
            setLoaded(true);
        } catch(err) {
            console.error('Error loading insurer data:', err);
        }
    }, [mediChain, account, loaded]);

    const createPolicy = (e) => {
        e.preventDefault()
        mediChain.methods.createPolicy(polName, polCoverValue, polDuration, polPremium).send({from: account, gas: 3000000}).on('transactionHash', (hash) => {
            return window.location.href = '/login'
        })
    }
    const handleCloseRecordModal = () => setShowRecordModal(false);
    const handleShowRecordModal = async (e, patient) => {
        var record = await fetchRecord(patient.record);
        if(!record) {
            record = { name: patient.name, email: patient.email, age: patient.age, address: '', treatments: [] };
        }
        setPatientRecord(record);
        setShowRecordModal(true);
    }
    const approveClaim = async (e, claim) => {
        let value = claim.valueClaimed/ethValue;
        mediChain.methods.approveClaimsByInsurer(claim.id).send({from: account, gas: 3000000, value: Web3.utils.toWei(value.toString(), 'Ether')}).on('transactionHash', (hash) => {
            return window.location.href = '/login'
        })
    }
    const rejectClaim = async (e, claim) => {
        mediChain.methods.rejectClaimsByInsurer(claim.id).send({from: account, gas: 3000000}).on('transactionHash', (hash) => {
            return window.location.href = '/login'
        })
    }

    useEffect(() => {
        if(account === "") return window.location.href = '/login'
        loadAllData();
    }, [loadAllData])

    return (
        <Container fluid className="px-4">
        { insurer ?
            <>
            <Row className="mt-4">
                <Col lg={4} className="mb-4">
                    <div className='box mb-4'>
                        <h4>Insurer's Profile</h4>
                        <div className="mt-4">
                            <p><strong>Name:</strong> {insurer.name}</p>
                            <p><strong>Email:</strong> {insurer.email}</p>
                            <p><strong>Address:</strong> <span className="text-break">{account}</span></p>
                        </div>
                    </div>
                    <div className='box mb-4'>
                        <h4>Create New Policy</h4>
                        <Form className="mt-4">
                            <Form.Group className='mb-3'>
                                <Form.Label className="text-muted small mb-1">Policy Name:</Form.Label>
                                <Form.Control required type="text" value={polName} onChange={(e) => setPolName(e.target.value)} placeholder='Enter policy name'></Form.Control>
                            </Form.Group>
                            <Form.Group className='mb-3'>
                                <Form.Label className="text-muted small mb-1">Cover Value (INR):</Form.Label>
                                <Form.Control required type="number" value={polCoverValue} onChange={(e) => setPolCoverValue(e.target.value)} placeholder='Cover value in INR'></Form.Control>
                            </Form.Group>
                            <Form.Group className='mb-3'>
                                <Form.Label className="text-muted small mb-1">Yearly Premium (INR):</Form.Label>
                                <Form.Control required type="number" value={polPremium} onChange={(e) => setPolPremium(e.target.value)} placeholder='Annual premium in INR'></Form.Control>
                            </Form.Group>
                            <Form.Group className='mb-3'>
                                <Form.Label className="text-muted small mb-1">Policy Period (years):</Form.Label>
                                <Form.Control required type="number" max={3} min={1} value={polDuration} onChange={(e) => setPolDuration(e.target.value)} placeholder='Duration in years'></Form.Control>
                            </Form.Group>
                            <Button className="w-100 mt-2" type="submit" variant="coolColor" onClick={createPolicy}>
                                Create Policy
                            </Button>
                        </Form>
                    </div>
                </Col>
                <Col lg={8} className="mb-4">
                    <div className='box mb-4'>
                        <h4>Active Policies</h4>
                        <div className="table-responsive mt-4">
                            <Table striped hover className="border">
                                <thead className="bg-light">
                                    <tr>
                                        <th>Sr.&nbsp;No.</th>
                                        <th>Policy&nbsp;Name</th>
                                        <th>Cover</th>
                                        <th>Premium</th>
                                        <th>Duration</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    { policyList.length > 0 ?
                                        policyList.map((pol, idx) => {
                                            return (
                                            <tr key={idx+1}>
                                                <td>{idx+1}</td>
                                                <td>{pol.name}</td>
                                                <td className="text-success fw-bold">₹{pol.coverValue}</td>
                                                <td>₹{pol.premium}/yr</td>
                                                <td>{pol.timePeriod} Yr{pol.timePeriod > 1 ? 's': ''}</td>
                                            </tr>
                                            )
                                        })
                                        : <tr><td colSpan="5" className="text-center text-muted py-3">No policies created yet.</td></tr>
                                    }
                                </tbody>
                            </Table>
                        </div>
                    </div>
                    <div className='box mb-4'>
                        <h4>Customer Base</h4>
                        <div className="table-responsive mt-4">
                            <Table id='records' striped hover className="border">
                                <thead className="bg-light">
                                    <tr>
                                        <th>Sr.&nbsp;No.</th>
                                        <th>Customer&nbsp;Name</th>
                                        <th>Email</th>
                                        <th>Active&nbsp;Policy</th>
                                        <th>Records</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    { patList.length > 0 ?
                                        patList.map((pat, idx) => {
                                            return (
                                                <tr key={idx+1}>
                                                    <td>{idx+1}</td>
                                                    <td>{pat.name}</td>
                                                    <td>{pat.email}</td>
                                                    <td>{pat.policyActive ? <span className="badge bg-primary px-3 rounded-pill">{pat.policy.name}</span> : <span className="text-muted">-</span>}</td>
                                                    <td><Button variant="outline-primary" size="sm" onClick={(e) => handleShowRecordModal(e, pat)} >View</Button></td>
                                                </tr>
                                            )
                                        })
                                        : <tr><td colSpan="5" className="text-center text-muted py-3">No customers found.</td></tr>
                                    }
                                </tbody>
                            </Table>
                        </div>
                    </div>
                    <div className='box'>
                        <h4>Claims Processing</h4>
                        <div className="table-responsive mt-4">
                            <Table striped hover className="border">
                                <thead className="bg-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Patient</th>
                                        <th>Policy</th>
                                        <th>Claim&nbsp;Value</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    { claimsList.length > 0 ?
                                        claimsList.map((claim, idx) => {
                                            return (
                                                <tr key={idx+1}>
                                                    <td>{idx+1}</td>
                                                    <td>{claim.patientEmail}</td>
                                                    <td>{claim.policyName}</td>
                                                    <td className="fw-bold">₹{claim.valueClaimed}</td>
                                                    <td>
                                                        {!claim.approved && !claim.rejected ? <span className='badge bg-warning text-dark px-3 rounded-pill'>Pending</span> 
                                                        : !claim.approved ? <span className='badge bg-danger px-3 rounded-pill'>Rejected</span>  
                                                        : <span className='badge bg-success px-3 rounded-pill'>Accepted</span>  }
                                                    </td>
                                                    <td>
                                                        { !claim.approved && !claim.rejected ?
                                                            <DropdownButton title="Action" variant='coolColor' size="sm">
                                                                <Dropdown.Item onClick={(e) => approveClaim(e, claim)} className="text-success fw-bold">Approve Claim</Dropdown.Item>
                                                                <Dropdown.Item onClick={(e) => rejectClaim(e, claim)} className="text-danger fw-bold">Reject Claim</Dropdown.Item>
                                                            </DropdownButton>
                                                        :   <DropdownButton title="Resolved" disabled variant='outline-secondary' size="sm">
                                                            </DropdownButton>
                                                        }
                                                    </td>
                                                </tr>
                                            )
                                        })
                                        : <tr><td colSpan="6" className="text-center text-muted py-3">No claims pending or processed.</td></tr>
                                    }
                                </tbody>
                            </Table>
                        </div>
                    </div>
                </Col>
            </Row>
                    { patientRecord && 
                        <Modal id="modal" size="lg" centered show={showRecordModal} onHide={handleCloseRecordModal}>
                        <Modal.Header closeButton>
                            <Modal.Title id="modalTitle">Medical Record</Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <Row className="mb-4">
                                <Col md={6}>
                                    <p className="text-muted mb-1">Patient Name</p>
                                    <p className="fw-bold">{patientRecord.name}</p>
                                    <p className="text-muted mb-1 mt-3">Patient Age</p>
                                    <p className="fw-bold">{patientRecord.age}</p>
                                </Col>
                                <Col md={6}>
                                    <p className="text-muted mb-1">Patient Email</p>
                                    <p className="fw-bold">{patientRecord.email}</p>
                                    <p className="text-muted mb-1 mt-3">Address</p>
                                    <p className="fw-bold text-break">{patientRecord.address}</p>
                                </Col>
                            </Row>
                            <div className="table-responsive">
                            <Table id='recordsTable' striped hover className="border">
                                <thead className="bg-light">
                                    <tr>
                                        <th>Sr.&nbsp;No.</th>
                                        <th>Doctor&nbsp;Email</th>
                                        <th>Date</th>
                                        <th>Disease</th>
                                        <th>Treatment</th>
                                        <th>Prescription</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    { patientRecord.treatments && patientRecord.treatments.length > 0 ?
                                        patientRecord.treatments.map((treatment, idx) => {
                                            return (
                                            <tr key={idx+1}>
                                                <td>{idx+1}</td>
                                                <td>{treatment.doctorEmail}</td>
                                                <td>{treatment.date}</td>
                                                <td>{treatment.disease}</td>
                                                <td>{treatment.treatment}</td>
                                                <td>
                                                    { treatment.prescription ? 
                                                        <span className="badge bg-secondary">Stored: {treatment.prescription.substring(0,10)}...</span>
                                                        : <span className="text-muted">No document</span>
                                                    }
                                                </td>
                                            </tr>
                                            )
                                        })
                                        : <tr><td colSpan="6" className="text-center text-muted py-4">No treatments recorded yet.</td></tr>
                                    }
                                </tbody>
                            </Table>
                            </div>
                        </Modal.Body>
                        <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseRecordModal}>
                            Close
                        </Button>
                        </Modal.Footer>
                    </Modal>
                    }
            </>
            : <div className="text-center mt-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading...</span></div></div>
        }
        </Container>
    )
}


export default Insurer
