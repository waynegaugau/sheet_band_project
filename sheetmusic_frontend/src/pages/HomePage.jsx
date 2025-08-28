import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Card, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const HomePage = () => {
    const [collections, setCollections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchCollections = async () => {
            try {
                // Thay đổi ở đây: Thêm tham số page và lấy dữ liệu từ trường `results`
                const response = await axios.get('/api/v1/collections/?page=1');
                setCollections(response.data.results);
            } catch (err) {
                setError('Không thể tải danh sách bộ sưu tập.');
            } finally {
                setLoading(false);
            }
        };
        fetchCollections();
    }, []);

    if (loading) return <Container>Đang tải...</Container>;
    if (error) return <Container className="text-danger">{error}</Container>;

    return (
        <Container className="my-4">
            <h1 className="mb-4">Bộ sưu tập Sheet Nhạc</h1>
            <Row xs={1} md={2} lg={3} className="g-4">
                {collections.map((collection) => (
                    <Col key={collection.id}>
                        <Card>
                            <Card.Body>
                                <Card.Title>{collection.name}</Card.Title>
                                <Link to={`/collection/${collection.id}`} className="btn btn-primary">
                                    Xem các bài hát
                                </Link>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>
        </Container>
    );
};

export default HomePage;