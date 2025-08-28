import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Container, Card, Alert } from 'react-bootstrap';

const RegisterPage = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [password2, setPassword2] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (password !== password2) {
            setError('Mật khẩu và xác nhận mật khẩu không khớp.');
            return;
        }

        try {
            await axios.post('/api/v1/register/', {
                username,
                password,
                password2
            });
            navigate('/login');
        } catch (err) {
            if (err.response && err.response.data) {
                setError(Object.values(err.response.data)[0][0]);
            } else {
                setError('Đã có lỗi xảy ra. Vui lòng thử lại.');
            }
        }
    };

    return (
        <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
            <div className="w-100" style={{ maxWidth: '400px' }}>
                <Card>
                    <Card.Body>
                        <h2 className="text-center mb-4">Đăng Ký</h2>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group id="username" className="mb-3">
                                <Form.Label>Tên đăng nhập</Form.Label>
                                <Form.Control type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
                            </Form.Group>
                            <Form.Group id="password" className="mb-3">
                                <Form.Label>Mật khẩu</Form.Label>
                                <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                            </Form.Group>
                            <Form.Group id="password2" className="mb-3">
                                <Form.Label>Xác nhận mật khẩu</Form.Label>
                                <Form.Control type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} required />
                            </Form.Group>
                            <Button type="submit" className="w-100">Đăng ký</Button>
                        </Form>
                    </Card.Body>
                </Card>
            </div>
        </Container>
    );
};

export default RegisterPage;