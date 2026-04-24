import React, { useEffect, useState, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.css';
import { Form, Button, Table, Modal, Container, Row, Col } from 'react-bootstrap';
import { Buffer } from 'buffer';
import { fetchRecord } from '../App'


const Doctor = ({ipfs, mediChain, account}) => {
  const [doctor, setDoctor] = useState(null);
  const [patient, setPatient] = useState(null);
  const [patientRecord, setPatientRecord] = useState(null);
  const [disease, setDisease] = useState('');
  const [treatment, setTreatment] = useState('');
  const [charges, setCharges] = useState('');
  const [fileBuffer, setFileBuffer] = useState(null);
  const [patList, setPatList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [transactionsList, setTransactionsList] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const loadAllData = useCallback(async () => {
    if(!mediChain || !account || loaded) return;
    try {
      const doc = await mediChain.methods.doctorInfo(account).call();
      setDoctor(doc);

      const pat = await mediChain.methods.getDoctorPatientList(account).call();
      let pt = [];
      for(let i=0; i<pat.length; i++){
        let p = await mediChain.methods.patientInfo(pat[i]).call();
        p = { ...p, account: pat[i] };
        pt.push(p);
      }
      setPatList(pt);

      const transactionsIdList = await mediChain.methods.getDoctorTransactions(account).call();
      let tr = [];
      for(let i=transactionsIdList.length-1; i>=0; i--){
        let transaction = await mediChain.methods.transactions(transactionsIdList[i]).call();
        let sender = await mediChain.methods.patientInfo(transaction.sender).call();
        if(!sender.exists) sender = await mediChain.methods.insurerInfo(transaction.sender).call();
        transaction = {...transaction, id: transactionsIdList[i], senderEmail: sender.email};
        tr.push(transaction);
      }
      setTransactionsList(tr);
      setLoaded(true);
    } catch(err) {
      console.error('Error loading doctor data:', err);
    }
  }, [mediChain, account, loaded]);

  const captureFile = async (e) => {
    e.preventDefault()
    const file = e.target.files[0];
    const reader = new window.FileReader()
    reader.readAsArrayBuffer(file)
    reader.onloadend = () => {
      setFileBuffer(Buffer(reader.result))
    }
  }

  const handleCloseModal = () => setShowModal(false);
  const handleCloseRecordModal = () => setShowRecordModal(false);
  const handleShowModal = async (patient) => {
    setPatient(patient);
    setShowModal(true);
  }
  const handleShowRecordModal = async (patient) => {
    var record = await fetchRecord(patient.record);
    if(!record) {
      record = { name: patient.name, email: patient.email, age: patient.age, address: patient.account, treatments: [] };
    }
    setPatientRecord(record);
    setShowRecordModal(true);
  }
  const submitDiagnosis = async (e) => {
    e.preventDefault()
    let file = "";
    if(fileBuffer) {
      const res = await ipfs.add(fileBuffer);
      file = res.path;
    }
    var record = await fetchRecord(patient.record);
    if(!record) {
      record = { name: patient.name, email: patient.email, age: patient.age, address: patient.account, treatments: [] };
    }
    const date = new Date();
    const formattedDate = date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
    record.treatments = [ {disease, treatment, charges, prescription: file, date: formattedDate, doctorEmail: doctor.email}, ...record.treatments ]
    record = Buffer(JSON.stringify(record))
    const result = await ipfs.add(record);
    mediChain.methods.insuranceClaimRequest(patient.account, result.path, charges).send({from: account, gas: 3000000}).on('transactionHash', (hash) => {
      return window.location.href = '/login'
    })
  }

  useEffect(() => {
    if(account === "") return window.location.href = '/login'
    loadAllData();
  }, [loadAllData])

  return (
    <Container fluid className="px-4">
      { doctor ?
        <>
        <Row className="mt-4">
          <Col lg={4} className="mb-4">
            <div className='box h-100'>
              <h4>Doctor's Profile</h4>
              <div className="mt-4">
                <p><strong>Name:</strong> Dr. {doctor.name}</p>
                <p><strong>Email:</strong> {doctor.email}</p>
                <p><strong>Address:</strong> <span className="text-break">{account}</span></p>
              </div>
            </div>
          </Col>
          <Col lg={8} className="mb-4">
            <div className='box mb-4'>
              <h4>Patient Medical Records</h4>
              <div className="table-responsive mt-4">
                <Table id='records' striped hover className="border">
                  <thead className="bg-light">
                    <tr>
                      <th>Sr.&nbsp;No.</th>
                      <th>Patient&nbsp;Name</th>
                      <th>Patient&nbsp;Email</th>
                      <th>Action</th>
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
                            <td><Button variant='coolColor' size="sm" onClick={(e) => handleShowModal(pat)} >Diagnose</Button></td>
                            <td><Button variant="outline-secondary" size="sm" onClick={(e) => handleShowRecordModal(pat)} >View</Button></td>
                          </tr>
                        )
                      })
                      : <tr><td colSpan="5" className="text-center text-muted py-3">No patients assigned yet.</td></tr>
                    }
                  </tbody>
                </Table>
              </div>
            </div>
            <div className='box'>
              <h4>Transactions History</h4>
              <div className="table-responsive mt-4">
                <Table striped hover className="border">
                  <thead className="bg-light">
                      <tr>
                        <th>Sr.&nbsp;No.</th>
                        <th>Sender&nbsp;Email</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                  </thead>
                  <tbody>
                    { transactionsList.length > 0 ? 
                      transactionsList.map((transaction, idx) => {
                        return (
                          <tr key={idx+1}>
                            <td>{idx+1}</td>
                            <td>{transaction.senderEmail}</td>
                            <td>{transaction.value}</td>
                            <td>{transaction.settled ? <span className='badge bg-success'>Settled</span> : <span className='badge bg-warning'>Pending</span>}</td>
                          </tr>
                        )
                      })
                      : <tr><td colSpan="4" className="text-center text-muted py-3">No transactions found.</td></tr>
                    }
                  </tbody>
                </Table>
              </div>
            </div>
          </Col>
        </Row>
          { patient ? <Modal id="modal" size="lg" centered show={showModal} onHide={handleCloseModal}>
            <Modal.Header closeButton>
              <Modal.Title id="modalTitle">Enter diagnosis for: {patient.name}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form>
                  <Form.Group className='mb-3'>
                    <Form.Label>Disease: </Form.Label>
                    <Form.Control required type="text" value={disease} onChange={(e) => setDisease(e.target.value)} placeholder='Enter disease'></Form.Control>
                  </Form.Group>
                  <Form.Group className='mb-3'>
                    <Form.Label>Treatment: </Form.Label>
                    <Form.Control required as="textarea" value={treatment} onChange={(e) => setTreatment(e.target.value)} placeholder='Enter the treatment in details'></Form.Control>
                  </Form.Group>
                  <Form.Group className='mb-3'>
                    <Form.Label>Medical Charges: </Form.Label>
                    <Form.Control required type="number" value={charges} onChange={(e) => setCharges(e.target.value)} placeholder='Enter medical charges incurred'></Form.Control>
                  </Form.Group>
                  <Form.Group className='mb-3'>
                    <Form.Label>Upload Prescription</Form.Label>
                    <Form.Control onChange={captureFile} accept=".jpg, .jpeg, .png, .pdf" type="file" />
                  </Form.Group>
                </Form>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleCloseModal}>
                Close
              </Button>
              <Button type="submit" variant="coolColor" onClick={submitDiagnosis}>
                Submit Diagnosis
              </Button>
            </Modal.Footer>
          </Modal> : <></>
          }
          { patientRecord && 
            <Modal id="recordModal" size="lg" centered show={showRecordModal} onHide={handleCloseRecordModal}>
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


export default Doctor
