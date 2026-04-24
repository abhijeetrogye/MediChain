import React, { useEffect, useState, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.css';
import { Form, Button, Table, Modal, Container, Row, Col } from 'react-bootstrap';
import Web3 from 'web3'
import { fetchRecord } from '../App'


const Patient = ({mediChain, account, ethValue}) => {
  const [patient, setPatient] = useState(null);
  const [docEmail, setDocEmail] = useState("");
  const [docList, setDocList] = useState([]);
  const [insurer, setInsurer] = useState(null);
  const [insurerList, setInsurerList] = useState([]);
  const [buyFromInsurer, setBuyFromInsurer] = useState(null);
  const [policyList, setPolicyList] = useState([]);
  const [buyPolicyIndex, setBuyPolicyIndex] = useState(null);
  const [transactionsList, setTransactionsList] = useState([]);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [patientRecord, setPatientRecord] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const loadAllData = useCallback(async () => {
    if(!mediChain || !account || loaded) return;
    try {
      const pat = await mediChain.methods.patientInfo(account).call();
      setPatient(pat);

      // Get doctor access list
      const docAddrs = await mediChain.methods.getPatientDoctorList(account).call();
      let dt = [];
      for(let i=0; i<docAddrs.length; i++){
        let doctor = await mediChain.methods.doctorInfo(docAddrs[i]).call();
        dt.push(doctor);
      }
      setDocList(dt);

      // Get insurer list
      const ins = await mediChain.methods.getAllInsurersAddress().call();
      let it = [];
      for(let i=0; i<ins.length; i++){
        let insurerData = await mediChain.methods.insurerInfo(ins[i]).call();
        insurerData = {...insurerData, account: ins[i]};
        it.push(insurerData);
      }
      setInsurerList(it);

      // Get insurer if policy active
      if(pat.policyActive) {
        const insurerData = await mediChain.methods.insurerInfo(pat.policy.insurer).call();
        setInsurer(insurerData);
      }

      // Get transactions
      const transactionsIdList = await mediChain.methods.getPatientTransactions(account).call();
      let tr = [];
      for(let i=transactionsIdList.length-1; i>=0; i--){
        let transaction = await mediChain.methods.transactions(transactionsIdList[i]).call();
        let doctor = await mediChain.methods.doctorInfo(transaction.receiver).call();
        transaction = {...transaction, id: transactionsIdList[i], doctorEmail: doctor.email};
        tr.push(transaction);
      }
      setTransactionsList(tr);
      setLoaded(true);
    } catch(err) {
      console.error('Error loading patient data:', err);
    }
  }, [mediChain, account, loaded]);

  const giveAccess = (e) => {
    e.preventDefault();
    mediChain.methods.permitAccess(docEmail).send({from: account, gas: 3000000}).on('transactionHash', (hash) => {
      return window.location.href = '/login'
    })
  }
  const revokeAccess = async (email) => {
    var addr = await mediChain.methods.emailToAddress(email).call();
    mediChain.methods.revokeAccess(addr).send({from: account, gas: 3000000}).on('transactionHash', (hash) => {
      return window.location.href = '/login';
    });
  }

  const getPolicyList = async (insurerAddr) => {
    var policies = await mediChain.methods.getInsurerPolicyList(insurerAddr).call()
    setPolicyList(policies);
  }
  const purchasePolicy = async (e) => {
    e.preventDefault();
    var value = policyList[buyPolicyIndex].premium/ethValue;
    mediChain.methods.buyPolicy(parseInt(policyList[buyPolicyIndex].id)).send({from: account, gas: 3000000, value: Web3.utils.toWei(value.toString(), 'Ether')}).on('transactionHash', (hash) => {
      return window.location.href = '/login'
    })
  }
  const settlePayment = async (e, transaction) => {
    let value = transaction.value/ethValue;
      mediChain.methods.settleTransactionsByPatient(transaction.id).send({from: account, gas: 3000000, value: Web3.utils.toWei(value.toString(), 'Ether')}).on('transactionHash', (hash) => {
        return window.location.href = '/login'
    })
  }

  const handleCloseRecordModal = () => setShowRecordModal(false);
  const handleShowRecordModal = async () => {
    var record = await fetchRecord(patient.record);
    if(!record) {
      record = { name: patient.name, email: patient.email, age: patient.age, address: account, treatments: [] };
    }
    setPatientRecord(record);
    setShowRecordModal(true);
  }

  useEffect(() => {
    if(account === "") return window.location.href = '/login'
    loadAllData();
  }, [loadAllData])

  return (
    <Container fluid className="px-4">
      { patient ?
        <Row className="mt-4">
          <Col lg={4} className="mb-4">
            <div className='box h-100'>
              <h4>Patient's Profile</h4>
              <div className="mt-4">
                <p><strong>Name:</strong> {patient.name}</p>
                <p><strong>Email:</strong> {patient.email}</p>
                <p><strong>Age:</strong> {patient.age}</p>
                <p><strong>Address:</strong> <span className="text-break">{account}</span></p>
              </div>
              <div className="mt-4 pt-3 border-top">
                <span className="d-block mb-3 text-muted">Your records are stored securely on the ledger.</span>
                <Button variant="coolColor" className="w-100" onClick={handleShowRecordModal}>View Records</Button>
              </div>
            </div>
          </Col>
          <Col lg={8} className="mb-4">
            <div className='box mb-4'>
            <h2>Share Your Medical Record with Doctor</h2>
            <Form onSubmit={giveAccess}>
              <Form.Group className="mb-3">
                <Form.Label>Email:</Form.Label>
                <Form.Control required type="email" value={docEmail} onChange={(e) => setDocEmail(e.target.value)} placeholder="Enter doctor's email"></Form.Control>
              </Form.Group>
              <Button variant="coolColor" type="submit">
                  Submit
              </Button>
            </Form>
            <br />
            <h4>List of Doctor's you have given access to your medical records</h4>
            <Table striped bordered hover size="sm">
              <thead>
                <tr>
                  <th>Sr.&nbsp;No.</th>
                  <th>Doctor&nbsp;Name</th>
                  <th>Doctor&nbsp;Email</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                { docList.length > 0 ? 
                  docList.map((doc, idx) => {
                    return (
                      <tr key={idx}>
                        <td>{idx+1}</td>
                        <td>Dr. {doc.name}</td>
                        <td>{doc.email}</td>
                        <td><Button className='btn-danger' onClick={() => revokeAccess(doc.email)}>Revoke</Button></td>
                      </tr>
                    )
                  })
                  : <></>
                }
              </tbody>
            </Table>
          </div>

          <div className='box mb-4'>
            { patient.policyActive && insurer
              ?
              <>
                <h4>Insurance Policy Details</h4>
                <Row className="mt-4">
                  <Col md={6}>
                    <p className="text-muted mb-1">Provider Name</p>
                    <p className="fw-bold">{insurer.name}</p>
                    <p className="text-muted mb-1 mt-3">Email Address</p>
                    <p className="fw-bold">{insurer.email}</p>
                    <p className="text-muted mb-1 mt-3">Policy Name</p>
                    <p className="fw-bold">{patient.policy.name}</p>
                  </Col>
                  <Col md={6}>
                    <p className="text-muted mb-1">Duration</p>
                    <p className="fw-bold">{patient.policy.timePeriod} Year{patient.policy.timePeriod > 1 ? 's' : ''}</p>
                    <p className="text-muted mb-1 mt-3">Remaining Cover</p>
                    <p className="fw-bold text-success">INR {patient.policy.coverValue}</p>
                    <p className="text-muted mb-1 mt-3">Premium</p>
                    <p className="fw-bold">INR {patient.policy.premium}/year</p>
                  </Col>
                </Row>
              </>
              :
              <>
                <h4>Buy Insurance Policy</h4>
                <Form onSubmit={purchasePolicy} className="mt-4">
                  <Row>
                    <Col md={6}>
                      <Form.Group className='mb-3'>
                        <Form.Label>Select Insurance Provider:</Form.Label>
                        <Form.Select onChange={(e) => {
                          setBuyFromInsurer(e.target.value)
                          getPolicyList(e.target.value)
                        }}>
                          <option>Choose</option>
                          {
                            insurerList.length > 0
                            ? insurerList.map((ins, idx) => {
                              return <option key={idx} value={ins.account}>{ins.name}</option>
                            })
                            : <></>
                          }
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group className='mb-3'>
                        <Form.Label>Select Insurance Policy:</Form.Label>
                        <Form.Select onChange={(e) => setBuyPolicyIndex(e.target.value)}>
                          <option>Choose</option>
                          {
                            policyList.length > 0
                            ? policyList.map((pol, idx) => {
                              return <option key={idx} value={idx}>{pol.name}</option>
                            })
                            : <></>
                          }
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  { policyList[buyPolicyIndex] && 
                    <div className="bg-light p-3 rounded mb-4 mt-2 border">
                        <p className="mb-1"><strong>Policy Name:</strong> {policyList[buyPolicyIndex].name}</p>
                        <p className="mb-1"><strong>Duration:</strong> {policyList[buyPolicyIndex].timePeriod} Year{policyList[buyPolicyIndex].timePeriod > 1 ? 's' : ''}</p>
                        <p className="mb-1"><strong>Cover Value:</strong> INR {policyList[buyPolicyIndex].coverValue}</p>
                        <p className="mb-0"><strong>Premium:</strong> INR {policyList[buyPolicyIndex].premium}/year</p>
                    </div>
                  }
                  <Button variant="coolColor" type="submit">Buy Policy</Button>
                </Form>
              </>
            }
          </div>

          <div className='box'>
            <h2>List of Transactions</h2>
              <Table striped bordered hover size="sm">
                <thead>
                    <tr>
                      <th>Sr.No.</th>
                      <th>Doctor&nbsp;Email</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                  { transactionsList.length > 0 ? 
                    transactionsList.map((transaction, idx) => {
                      return (
                        <tr key={idx+1}>
                          <td>{idx+1}</td>
                          <td>{transaction.doctorEmail}</td>
                          <td>{transaction.value}</td>
                          <td>{transaction.settled ? <span className='badge rounded-pill bg-success'>Settled</span> : <span className='badge rounded-pill bg-warning'>Pending</span>}</td>
                          <td>
                            { !transaction.settled ?
                              <Button className='btn-coolColor' onClick={(e) => settlePayment(e, transaction)}>Pay</Button>
                              : <Button className='btn-coolColor' disabled>Pay</Button>
                            }
                          </td>
                        </tr>
                      )
                    })
                    : <></>
                  }
                </tbody>
              </Table>
          </div>
          </Col>
        </Row>
        : <div className="text-center mt-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading...</span></div></div>
      }
      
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
                  <Table id='records' striped hover className="border">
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
    </Container>
  )
}


export default Patient
