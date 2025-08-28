import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const SheetsPage = () => {
    const [sheets, setSheets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSheets = async () => {
            try {
                const response = await axios.get('/api/v1/sheets/');
                setSheets(response.data.results || response.data);
            } catch (err) {
                setError('Không thể tải danh sách sheet nhạc.');
            } finally {
                setLoading(false);
            }
        };
        fetchSheets();
    }, []);

    if (loading) return <Container>Đang tải...</Container>;
    if (error) return <Container className="text-danger">{error}</Container>;

    return (
        <Container className="my-4">
            <h1 className="mb-4">Thư viện Sheet Nhạc</h1>
            <Row xs={1} md={2} lg={3} className="g-4">
                {sheets.map((sheet) => (
                    <Col key={sheet.id}>
                        <Card>
                            <Card.Body>
                                <Card.Title>{sheet.title}</Card.Title>
                                <Card.Text>
                                    Soạn nhạc: {sheet.composer}
                                </Card.Text>
                                <Link to={`/sheets/${sheet.id}`} className="btn btn-primary">
                                    Xem chi tiết
                                </Link>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>
        </Container>
    );
};

export default SheetsPage;