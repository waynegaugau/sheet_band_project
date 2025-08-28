import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const SetlistsPage = () => {
    const [setlists, setSetlists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { authTokens } = useContext(AuthContext);

    // DEFINE THE FUNCTION OUTSIDE of useEffect
    const fetchSetlists = async () => {
        try {
            if (authTokens) {
                const response = await axios.get('/api/v1/setlists/', {
                    headers: {
                        'Authorization': `Bearer ${authTokens.access}`
                    }
                });
                setSetlists(response.data.results);
            } else {
                // Get setlists from localStorage if not logged in
                const localSetlists = JSON.parse(localStorage.getItem('localSetlists')) || [];
                setSetlists(localSetlists);
            }
        } catch (err) {
            setError('Không thể tải danh sách setlist. Vui lòng đăng nhập lại.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (authTokens) {
            fetchSetlists();
        } else {
            setLoading(false);
            setError('Vui lòng đăng nhập để xem setlist.');
        }
    }, [authTokens]);

    const handleCreateLocalSetlist = () => {
        const newSetlist = {
            id: Date.now(),
            name: `Setlist mới (${new Date().toLocaleDateString()})`,
            description: 'Setlist được tạo cục bộ',
            items: [],
        };
        const localSetlists = JSON.parse(localStorage.getItem('localSetlists')) || [];
        localSetlists.push(newSetlist);
        localStorage.setItem('localSetlists', JSON.stringify(localSetlists));
        fetchSetlists(); // This will now work
    };

    if (loading) return <Container>Đang tải...</Container>;
    if (error) return <Container><Alert variant="danger">{error}</Alert></Container>;

    return (
        <Container className="my-4">
            <h1 className="mb-4">Setlists Của Tôi</h1>
            <Button onClick={authTokens ? () => {} : handleCreateLocalSetlist} as={authTokens ? Link : 'button'} to={authTokens ? "/setlists/create" : null} className="mb-3">
                {authTokens ? 'Tạo Setlist mới' : 'Tạo Setlist cục bộ'}
            </Button>
            <Row xs={1} md={2} lg={3} className="g-4">
                {setlists.length > 0 ? setlists.map((setlist) => (
                    <Col key={setlist.id}>
                        <Card>
                            <Card.Body>
                                <Card.Title>{setlist.name}</Card.Title>
                                <Card.Text>{setlist.description}</Card.Text>
                                <Link to={`/setlists/${setlist.id}`} className="btn btn-primary">
                                    Xem chi tiết
                                </Link>
                            </Card.Body>
                        </Card>
                    </Col>
                )) : <p>Bạn chưa có setlist nào.</p>}
            </Row>
        </Container>
    );
};

export default SetlistsPage;