import React, { useState, useContext } from 'react';
import axios from 'axios';
import { Container, Form, Button, Card, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const CreateSetlistPage = () => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const { authTokens } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axios.post('/api/v1/setlists/', { name, description }, {
        headers: {
          'Authorization': `Bearer ${authTokens.access}`
        }
      });
      navigate('/setlists');
    } catch (err) {
      setError('Không thể tạo setlist. Vui lòng thử lại.');
    }
  };

  return (
    <Container className="my-4">
      <h1 className="mb-4">Tạo Setlist mới</h1>
      <Card>
        <Card.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="formBasicName">
              <Form.Label>Tên Setlist</Form.Label>
              <Form.Control type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            </Form.Group>
            <Form.Group className="mb-3" controlId="formBasicDescription">
              <Form.Label>Mô tả</Form.Label>
              <Form.Control as="textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Form.Group>
            <Button variant="primary" type="submit">
              Tạo Setlist
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default CreateSetlistPage;